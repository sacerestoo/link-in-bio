import { describe, expect, it } from "vite-plus/test";
import {
  matchingHistoryLength,
  productionConnection,
  stagingConnection,
} from "./migrate-database.ts";

const stage =
  "postgresql://foundly_staging_ddl:test@ep-quiet-heart-aoul2zq0.c-2.ap-southeast-1.aws.neon.tech/neondb";

describe("staging migration guard", () => {
  it("accepts only the direct staging host and scoped role with verified TLS", () => {
    expect(stagingConnection(stage + "?sslmode=disable")).toBe(
      stage + "?sslmode=verify-full",
    );
    expect(() =>
      stagingConnection(stage.replace("ep-quiet-heart-aoul2zq0", "production")),
    ).toThrow();
    expect(() =>
      stagingConnection(stage.replace("foundly_staging_ddl", "neondb_owner")),
    ).toThrow();
  });

  it("only accepts a matching prefix and rejects a modified or abandoned history", () => {
    const first = { created_at: "100", hash: "first" };
    const second = { created_at: "200", hash: "second" };
    expect(matchingHistoryLength([first, second], [first])).toBe(1);
    expect(() => matchingHistoryLength([first], [first, second])).toThrow(
      "history diverges",
    );
    expect(() =>
      matchingHistoryLength([first], [{ ...first, hash: "modified" }]),
    ).toThrow("history diverges");
  });
});

describe("production migration target", () => {
  it("rejects staging, the application role, and pooled hosts", () => {
    const production =
      "postgresql://foundly_production_ddl:test@ep-blue-mountain-aocqh4wr.c-2.ap-southeast-1.aws.neon.tech/neondb";
    expect(productionConnection(production)).toBe(
      production + "?sslmode=verify-full",
    );
    expect(() => productionConnection(stage)).toThrow();
    expect(() =>
      productionConnection(
        production.replace("foundly_production_ddl", "app_runtime"),
      ),
    ).toThrow();
    expect(() =>
      productionConnection(production.replace("aocqh4wr.", "aocqh4wr-pooler.")),
    ).toThrow();
  });
});

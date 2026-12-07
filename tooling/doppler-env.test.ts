import { describe, expect, it } from "vite-plus/test";
import { appSettings, asDotenv, localWorkerVars } from "./doppler-env.ts";
import { readDotenvEntries } from "./dotenv.ts";

describe("Doppler env", () => {
  it("selects exactly one app and strips its prefix", () => {
    expect(
      appSettings(
        { WEB__SITE: "web", SERVER__SITE: "server", DOPPLER_TOKEN: "token" },
        "WEB",
      ),
    ).toEqual({ SITE: "web" });
  });

  it("provides only the scoped keys to local Worker bindings", () => {
    const env = {
      FOUNDLY_DOPPLER_WORKER_KEYS: "BETTER_AUTH_URL,SAMPLE_SECRET,UNSET",
      BETTER_AUTH_URL: "http://localhost:3000",
      SAMPLE_SECRET: "${literal}",
      DOPPLER_TOKEN: "not-for-this-worker",
      PATH: "/bin",
    };
    expect(localWorkerVars(env, "serve", "development")).toEqual({
      BETTER_AUTH_URL: "http://localhost:3000",
      SAMPLE_SECRET: "${literal}",
    });
    expect(localWorkerVars(env, "build", "development")).toBeUndefined();
    expect(localWorkerVars(env, "serve", "production")).toBeUndefined();
    expect(localWorkerVars({}, "serve", "development")).toBeUndefined();
  });

  it("keeps literal hash characters, quotes, and outer spaces", () => {
    const values = {
      FIRST: " https://example.test/#a ",
      SECOND: 'quote " here',
    };
    const result = Object.fromEntries(
      [...readDotenvEntries(asDotenv(values), "test")].map(([key, entry]) => [
        key,
        entry.value,
      ]),
    );
    expect(result).toEqual(values);
  });

  it("rejects unrepresentable secrets without including their value", () => {
    expect(() => asDotenv({ KEY: "first\nsecond" })).toThrow(
      "Cannot encode setting KEY as deploy dotenv.",
    );
  });
});

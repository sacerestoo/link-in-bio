import { describe, expect, it } from "vite-plus/test";
import { readWebEnv } from "../src/lib/env.ts";

describe("readWebEnv", (): void => {
  it("treats blank optional settings as unset", (): void => {
    const settings = readWebEnv({
      DOMAIN: "",
      SENTRY_AUTH_TOKEN: "",
    });

    expect(settings.SENTRY_AUTH_TOKEN).toBeUndefined();
  });
});

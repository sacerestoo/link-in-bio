import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import {
  getProductionKeyErrors,
  productionSecretKeys,
  splitServerSettings,
} from "./check-prod-keys.ts";
import { readDotenvEntries } from "./dotenv.ts";

function settingsFromExample(path: string): Record<string, string> {
  const entries = readDotenvEntries(readFileSync(path, "utf8"), path);
  return Object.fromEntries(
    [...entries.keys()].map((key) => [
      key,
      key === "BETTER_AUTH_URL"
        ? "https://foundly.cc"
        : key === "SCRAPPER_API_URL"
          ? "http://localhost:3002/api/metadata"
          : key === "BETTER_AUTH_SECRET"
            ? "test-secret-that-is-at-least-32-characters"
            : key === "CREEM_TEST_MODE" ||
                key === "CRON_DRY_RUN" ||
                key === "BETTER_AUTH_ENCRYPT_OAUTH_TOKENS"
              ? "false"
              : "configured-test-value",
    ]),
  );
}

function dotenv(settings: Record<string, string>): string {
  return Object.entries(settings)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
}

function serverProductionSettings(): Record<string, string> {
  return {
    ...settingsFromExample("apps/server/.env.example"),
    ...settingsFromExample("apps/token-manager/.env.example"),
  };
}

const validBindings = {
  CLOUDFLARE_API_TOKEN: "test-token",
  CLOUDFLARE_ACCOUNT_ID: "0123456789abcdef0123456789abcdef",
  WEB_ENV_PRODUCTION: dotenv(settingsFromExample("apps/web/.env.example")),
  SERVER_ENV_PRODUCTION: dotenv(serverProductionSettings()),
  CRON_ENV_PRODUCTION: dotenv(settingsFromExample("apps/cron/.env.example")),
};

describe("getProductionKeyErrors accepts", (): void => {
  it("complete settings matching all Worker examples", (): void => {
    expect(getProductionKeyErrors(validBindings)).toEqual([]);
  });

  it("allows production to omit the custom-domain credentials", (): void => {
    const settings = serverProductionSettings();
    delete settings.CUSTOM_DOMAIN_CLOUDFLARE_ZONE_ID;
    delete settings.CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN;
    expect(
      getProductionKeyErrors({
        ...validBindings,
        SERVER_ENV_PRODUCTION: dotenv(settings),
      }),
    ).toEqual([]);
  });

  it("allows the production server OAuth encryption option to be omitted", () => {
    const settings = serverProductionSettings();
    delete settings.BETTER_AUTH_ENCRYPT_OAUTH_TOKENS;
    expect(
      getProductionKeyErrors({
        ...validBindings,
        SERVER_ENV_PRODUCTION: dotenv(settings),
      }),
    ).toEqual([]);
  });

  it("keeps explicit OAuth encryption on the production server, not token manager", () => {
    const settings = {
      ...serverProductionSettings(),
      BETTER_AUTH_ENCRYPT_OAUTH_TOKENS: "true",
    };
    expect(
      getProductionKeyErrors({
        ...validBindings,
        SERVER_ENV_PRODUCTION: dotenv(settings),
      }),
    ).toEqual([]);
    const split = splitServerSettings(settings);
    expect(split.server.BETTER_AUTH_ENCRYPT_OAUTH_TOKENS).toBe("true");
    expect(split.tokenManager.BETTER_AUTH_ENCRYPT_OAUTH_TOKENS).toBeUndefined();
  });

  it("treats a custom-domain API token as a secret when configured", (): void => {
    expect(
      productionSecretKeys.server.has("CUSTOM_DOMAIN_CLOUDFLARE_API_TOKEN"),
    ).toBe(true);
  });
});

describe("getProductionKeyErrors reports", (): void => {
  it("missing settings without exposing values", (): void => {
    const serverSettings = serverProductionSettings();
    delete serverSettings.BETTER_AUTH_SECRET;
    const errors = getProductionKeyErrors({
      ...validBindings,
      CLOUDFLARE_API_TOKEN: "",
      SERVER_ENV_PRODUCTION: dotenv(serverSettings),
    });

    expect(errors).toContain(
      "Missing production setting: CLOUDFLARE_API_TOKEN",
    );
    expect(errors).toContain(
      "SERVER_ENV_PRODUCTION is missing setting: BETTER_AUTH_SECRET",
    );
    expect(errors.join(" ")).not.toContain(
      "test-secret-that-is-at-least-32-characters",
    );
  });
});

describe("getProductionKeyErrors rejects", (): void => {
  it("rejects an invalid explicit production server OAuth encryption option", () => {
    expect(
      getProductionKeyErrors({
        ...validBindings,
        SERVER_ENV_PRODUCTION: dotenv({
          ...serverProductionSettings(),
          BETTER_AUTH_ENCRYPT_OAUTH_TOKENS: "invalid",
        }),
      }),
    ).toContain(
      "SERVER_ENV_PRODUCTION has an invalid setting: BETTER_AUTH_ENCRYPT_OAUTH_TOKENS (picklist)",
    );
  });

  it("undeclared, blank, and invalidly formatted settings", (): void => {
    const serverSettings = {
      ...serverProductionSettings(),
      BETTER_AUTH_URL: "not a URL",
      EXTRA_SETTING: "not declared",
      SENTRY_DSN: " ",
    };
    const errors = getProductionKeyErrors({
      ...validBindings,
      SERVER_ENV_PRODUCTION: dotenv(serverSettings),
    });

    expect(errors).toContain(
      "SERVER_ENV_PRODUCTION has an undeclared setting: EXTRA_SETTING",
    );
    expect(errors).toContain(
      "SERVER_ENV_PRODUCTION has an empty or non-text value for: SENTRY_DSN",
    );
    expect(
      errors.some((error) => error.includes("BETTER_AUTH_URL (url)")),
    ).toBe(true);
  });

  it("malformed dotenv settings", (): void => {
    expect(
      getProductionKeyErrors({ ...validBindings, CRON_ENV_PRODUCTION: "{" }),
    ).toContain(
      "CRON_ENV_PRODUCTION is invalid dotenv: CRON_ENV_PRODUCTION has an invalid entry on line 1.",
    );
  });
});

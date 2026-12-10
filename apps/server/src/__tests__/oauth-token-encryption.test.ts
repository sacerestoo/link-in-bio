import { createDatabase } from "@foundly/db";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { genericOAuth } from "better-auth/plugins/generic-oauth";
import * as v from "valibot";
import { expect, it } from "vite-plus/test";
import { serverEnvSchema } from "../env";
import { createAuthOptions } from "../options";

const baseURL = "http://localhost:3001";
const basePath = "/v1/auth";
const fixtureSecret = "foundly-test-only-secret-never-used-in-production";

const buildFixture = () => {
  const accounts: {
    id: string;
    userId: string;
    providerId: string;
    accessToken?: string;
    refreshToken?: string;
    idToken?: string;
  }[] = [];
  const rows = {
    account: accounts,
    user: [],
    session: [],
    verification: [],
  };
  const database = memoryAdapter(rows);

  const auth = (encrypt?: "true" | "false") => {
    const settings = v.parse(serverEnvSchema, {
      BETTER_AUTH_URL: baseURL,
      BETTER_AUTH_SECRET: fixtureSecret,
      BETTER_AUTH_ENCRYPT_OAUTH_TOKENS: encrypt,
    });
    const options = createAuthOptions(
      settings,
      createDatabase(
        "postgresql://fixture:fixture@database.example.invalid/fixture",
      ),
    );
    return betterAuth({
      baseURL,
      basePath,
      secret: fixtureSecret,
      account: options.account,
      database,
      plugins: [
        genericOAuth({
          config: [
            {
              providerId: "fixture",
              clientId: "fixture-client",
              clientSecret: "fixture-secret",
              authorizationUrl: "https://provider.example.invalid/authorize",
              getToken: ({ code }) =>
                Promise.resolve({
                  accessToken: `${code}-access`,
                  refreshToken: `${code}-refresh`,
                  idToken: "test.identity.token",
                  accessTokenExpiresAt: new Date(Date.now() + 600_000),
                }),
              getUserInfo: () =>
                Promise.resolve({
                  id: "fixture-account",
                  name: "Fixture",
                  email: "fixture@example.invalid",
                  emailVerified: true,
                }),
            },
          ],
        }),
      ],
    });
  };

  return { auth, rows };
};

type FixtureAuth = ReturnType<ReturnType<typeof buildFixture>["auth"]>;

async function signIn(auth: FixtureAuth, code: string) {
  const start = await auth.handler(
    new Request(`${baseURL}${basePath}/sign-in/social`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: baseURL },
      body: JSON.stringify({ provider: "fixture", callbackURL: baseURL }),
    }),
  );
  expect(start.status).toBe(200);
  const { url } = v.parse(v.object({ url: v.string() }), await start.json());
  const state = new URL(url).searchParams.get("state");
  expect(state).toBeTruthy();
  const cookie = start.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const callback = new URL(`${baseURL}${basePath}/callback/fixture`);
  callback.searchParams.set("state", state ?? "");
  callback.searchParams.set("code", code);
  const response = await auth.handler(
    new Request(callback, { headers: { cookie } }),
  );
  expect(response.headers.get("location")).toBe(baseURL);
  expect(
    response.headers
      .getSetCookie()
      .some((value) => value.includes("session_token")),
  ).toBe(true);
}

it("keeps new OAuth writes opt-in and reads plaintext and encrypted access tokens when enabled", async () => {
  const { auth, rows } = buildFixture();
  const current = auth();
  const enabled = auth("true");

  await signIn(current, "legacy");
  const legacy = rows.account.at(0);
  if (legacy === undefined) throw new Error("Fixture account was not created");
  expect(legacy.accessToken).toBe("legacy-access");
  expect(legacy.refreshToken).toBe("legacy-refresh");
  const body = { userId: legacy.userId, accountId: legacy.id };

  expect((await enabled.api.getAccessToken({ body })).accessToken).toBe(
    "legacy-access",
  );
  await signIn(enabled, "renewed");
  const renewed = rows.account.at(0);
  expect(renewed?.id).toBe(legacy.id);
  expect(renewed?.accessToken).not.toBe("renewed-access");
  expect(renewed?.refreshToken).not.toBe("renewed-refresh");
  expect(renewed?.idToken).toBe("test.identity.token");
  expect((await enabled.api.getAccessToken({ body })).accessToken).toBe(
    "renewed-access",
  );

  // Switching off the option is not a data rollback. A new sign-in is
  // required to rewrite these values before the old reader can use them.
  expect((await current.api.getAccessToken({ body })).accessToken).toBe(
    renewed?.accessToken,
  );
  await signIn(current, "rollback");
  expect((await current.api.getAccessToken({ body })).accessToken).toBe(
    "rollback-access",
  );
});

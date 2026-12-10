import { expect, it } from "vite-plus/test";
import {
  readStagingServerSettings,
  readStagingSettings,
} from "./staging-settings";

const sandbox = {
  SERVER__CREEM_API_KEY: "creem_test_fake",
  SERVER__CREEM_TEST_MODE: "true",
  SERVER__CREEM_WEBHOOK_SECRET: "sandbox-test",
};

it("passes only configured test-mode Creem settings to the staging API worker", () => {
  expect(readStagingSettings("SERVER", [], sandbox)).toEqual({
    CREEM_API_KEY: "creem_test_fake",
    CREEM_TEST_MODE: "true",
    CREEM_WEBHOOK_SECRET: "sandbox-test",
  });
  expect(readStagingSettings("WEB", [], sandbox)).toEqual({});
  expect(
    readStagingSettings("SERVER", [], {
      ...sandbox,
      SERVER__CREEM_API_KEY: "creem_live_fake",
    }),
  ).toEqual({});
  expect(
    readStagingSettings("SERVER", [], {
      ...sandbox,
      SERVER__CREEM_TEST_MODE: "false",
    }),
  ).toEqual({});
  expect(
    readStagingSettings("SERVER", [], {
      ...sandbox,
      SERVER__CREEM_WEBHOOK_SECRET: "",
    }),
  ).toEqual({});
});

it("passes the optional OAuth encryption setting from Doppler to the staging API Worker", () => {
  expect(
    readStagingServerSettings({
      SERVER__BETTER_AUTH_ENCRYPT_OAUTH_TOKENS: "true",
      ROOT__BETTER_AUTH_ENCRYPT_OAUTH_TOKENS: "false",
    }),
  ).toEqual({ BETTER_AUTH_ENCRYPT_OAUTH_TOKENS: "true" });
  expect(readStagingServerSettings({})).toEqual({});
});

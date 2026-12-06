import type { Hyperdrive } from "@cloudflare/workers-types";
import type { TokenManager } from "@foundly/token-manager/token-manager";
import * as v from "valibot";
import { serverEnvSchema } from "./env-schema";

export type ServerEnv = v.InferOutput<typeof serverEnvSchema>;

export type ServerBindings = {
  HYPERDRIVE: Hyperdrive;
  SENTRY_ENVIRONMENT?: string;
  SENTRY_RELEASE?: string;
  SENTRY_PROBE_TOKEN?: string;
  SENTRY_PROBE_EXPIRES_AT?: string;
  CRON_MONITORING?: Fetcher;
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  LINE_CLIENT_ID?: string;
  LINE_CLIENT_SECRET?: string;
  TWITTER_CLIENT_ID?: string;
  TWITTER_CLIENT_SECRET?: string;
  TOKEN_MANAGER: DurableObjectNamespace<TokenManager>;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  SENTRY_DSN?: string;
  CREEM_API_KEY?: string;
  CREEM_WEBHOOK_SECRET?: string;
  CREEM_PRO_MONTHLY_PRODUCT_ID?: string;
  CREEM_PRO_YEARLY_PRODUCT_ID?: string;
  R2_ACCOUNT_ID?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  R2_BUCKET_NAME?: string;
  SCRAPPER_API_URL?: string;
  SCRAPPER_API_TOKEN?: string;
  CREEM_TEST_MODE?: string;
};

export const readServerEnv = (bindings: Readonly<object>): ServerEnv =>
  v.parse(serverEnvSchema, bindings);

export const isServerDevelopment = (): boolean => import.meta.env.DEV;

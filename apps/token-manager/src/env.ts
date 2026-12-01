import * as v from "valibot";
import { twitchEnvSchema } from "./providers/twitch/env";

const optionalSetting = v.optional(
  v.pipe(
    v.string(),
    v.transform((value) => (value.trim() === "" ? undefined : value)),
  ),
);

export const tokenManagerEnvSchema = v.object({
  ...twitchEnvSchema.entries,
  TOKEN_ENCRYPTION_KEY: optionalSetting,
});

export type TokenManagerEnv = v.InferOutput<typeof tokenManagerEnvSchema>;

export type TokenManagerBindings = {
  TOKEN_ENCRYPTION_KEY?: string;
  [binding: string]: unknown;
};

export const readTokenManagerEnv = (
  bindings: Readonly<object>,
): TokenManagerEnv => v.parse(tokenManagerEnvSchema, bindings);

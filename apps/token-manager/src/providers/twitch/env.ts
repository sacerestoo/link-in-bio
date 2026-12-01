import * as v from "valibot";

const optionalSetting = v.optional(
  v.pipe(
    v.string(),
    v.transform((value) => (value.trim() === "" ? undefined : value)),
  ),
);

export const twitchEnvSchema = v.object({
  TWITCH_CLIENT_ID: optionalSetting,
  TWITCH_CLIENT_SECRET: optionalSetting,
});

export type TwitchEnv = v.InferOutput<typeof twitchEnvSchema>;

export const readTwitchEnv = (bindings: Readonly<object>): TwitchEnv =>
  v.parse(twitchEnvSchema, bindings);

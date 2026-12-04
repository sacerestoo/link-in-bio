import { readWebEnv, type WebEnv } from "./env";

export const getWebEnv = async (): Promise<WebEnv> =>
  readWebEnv((await import("cloudflare:workers")).env);

export const getServerBinding = async () =>
  (await import("cloudflare:workers")).env.SERVER;

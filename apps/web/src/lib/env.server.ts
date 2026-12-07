import { readWebEnv, type WebEnv } from "./env";
import { createWorkerApiFetch } from "./preview-api.server";

export const getWebEnv = async (): Promise<WebEnv> =>
  readWebEnv((await import("cloudflare:workers")).env);

export const getServerBinding = async () =>
  createWorkerApiFetch((await import("cloudflare:workers")).env);

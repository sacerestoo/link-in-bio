import type { RateLimit } from "@cloudflare/workers-types";
import { HTTPException } from "hono/http-exception";

export async function enforceRateLimit(
  limiter: RateLimit,
  key: string | undefined,
): Promise<void> {
  // Fail closed when the trusted key or binding is unavailable.
  if (key === undefined)
    throw new HTTPException(503, { message: "Rate limiting is unavailable." });

  let allowed: boolean;
  try {
    allowed = (await limiter.limit({ key })).success;
  } catch (cause) {
    throw new HTTPException(503, {
      message: "Rate limiting is unavailable.",
      cause,
    });
  }

  if (!allowed)
    throw new HTTPException(429, {
      message: "Too many requests. Try again later.",
    });
}

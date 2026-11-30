import type { ProviderTokenStatus } from "./types";

export type ProviderTokenFailureStatus = Exclude<ProviderTokenStatus, "active">;

export class ProviderTokenError extends Error {
  constructor(
    readonly status: ProviderTokenFailureStatus,
    message: string,
  ) {
    super(message);
    this.name = "ProviderTokenError";
  }
}

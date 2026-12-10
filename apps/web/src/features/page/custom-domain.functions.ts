import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { loadCustomDomainProfile } from "./page-loaders.server";

export const getCustomDomainProfile = createServerFn({ method: "GET" }).handler(
  () => loadCustomDomainProfile(new URL(getRequest().url).hostname),
);

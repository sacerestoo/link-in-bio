import { getWebEnv } from "@/lib/env";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";

export const getBentoMapAccessToken = createServerFn({ method: "GET" }).handler(
  async () => {
    setResponseHeader("Cache-Control", "private, no-store");
    return (await getWebEnv()).MAPBOX_ACCESS_TOKEN;
  },
);

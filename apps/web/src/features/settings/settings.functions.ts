import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { loadBillingPlans, loadSettingsUser } from "./functions.server";

export const getSettingsUser = createServerFn({ method: "GET" }).handler(() => {
  setResponseHeader("Cache-Control", "private, no-store");
  return loadSettingsUser(getRequest().headers);
});

export const getBillingPlans = createServerFn({
  method: "GET",
}).handler(() => {
  setResponseHeader("Cache-Control", "private, no-store");
  return loadBillingPlans();
});

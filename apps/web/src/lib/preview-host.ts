export const isPreviewHostname = (hostname: string): boolean =>
  /^pr-[1-9][0-9]*\.preview\.foundly\.cc$/u.test(hostname);

export const isCustomDomainHost = (hostname: string): boolean => {
  const name = hostname.toLowerCase().replace(/\.$/u, "");
  return (
    name !== "foundly.cc" &&
    !name.endsWith(".foundly.cc") &&
    name !== "localhost" &&
    name !== "127.0.0.1" &&
    name !== "[::1]"
  );
};

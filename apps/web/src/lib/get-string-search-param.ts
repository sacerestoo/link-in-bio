export const getStringSearchParam = (
  search: Record<string, unknown> | undefined,
  key: string,
): string | undefined => {
  const value = search?.[key];
  return typeof value === "string" ? value : undefined;
};

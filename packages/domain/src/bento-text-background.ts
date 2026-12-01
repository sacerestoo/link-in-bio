export const getTextBackgroundStyle = (
  backgroundColor: string | undefined,
): Readonly<{ backgroundColor: string }> | undefined => {
  if (backgroundColor === undefined) return undefined;
  if (backgroundColor.startsWith("#")) return { backgroundColor };

  const match = /^bg-([^/]+)(?:\/(\d{1,3}))?$/u.exec(backgroundColor);
  const token = match?.[1];
  if (token === undefined) return undefined;

  const color =
    token === "transparent" ||
    token === "current" ||
    token === "inherit" ||
    token === "black" ||
    token === "white"
      ? token === "current"
        ? "currentColor"
        : token
      : `var(--color-${token})`;
  const opacity = match?.[2];

  return {
    backgroundColor:
      opacity === undefined
        ? color
        : `color-mix(in srgb, ${color} ${opacity}%, transparent)`,
  };
};

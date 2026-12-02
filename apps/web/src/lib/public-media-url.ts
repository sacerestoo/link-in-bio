export const getPublicMediaUrl = (
  mediaKey: string | null,
): string | undefined => {
  if (mediaKey === null || mediaKey === "") return undefined;
  if (/^https?:\/\//u.test(mediaKey)) return mediaKey;

  const mediaBaseUrl = import.meta.env.VITE_R2_PUBLIC_URL;
  if (mediaBaseUrl === undefined || mediaBaseUrl.length === 0) return undefined;

  const encodedKey = mediaKey
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${mediaBaseUrl.replace(/\/$/u, "")}/${encodedKey}`;
};

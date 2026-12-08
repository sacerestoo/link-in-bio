import type { CSSProperties } from "react";

type LinkCardStyle = CSSProperties & { "--link-card-bg"?: string };

// Cards without a provider color fall back to the bg-background class.
export const linkCardStyle = (card: string | undefined): LinkCardStyle => ({
  backgroundColor: card,
  "--link-card-bg": card ?? "var(--background)",
});

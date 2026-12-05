import type { ReactNode } from "react";

export type LogoProps = Readonly<{
  className?: string;
}>;

export function Logo({ className }: LogoProps): ReactNode {
  return (
    <svg
      aria-label="Foundly"
      className={className}
      color="#000000"
      fill="currentColor"
      height={64}
      role="img"
      viewBox="0 0 256 256"
      width={64}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M37 31h80q6 0 6 6a92 92 0 0 1 -86 86q-6 0-6-6V37q0-6 6-6z" />
      <path
        d="M37 31h80q6 0 6 6a92 92 0 0 1 -86 86q-6 0-6-6V37q0-6 6-6z"
        transform="translate(0 256) scale(1 -1)"
      />
      <path d="M139 31h80q6 0 6 6v182q0 6-6 6h-80q-6 0-6-6V37q0-6 6-6z" />
    </svg>
  );
}

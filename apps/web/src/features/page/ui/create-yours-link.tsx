import type { ComponentProps, ReactElement } from "react";
import AuthDialogLink from "@/lib/auth-dialog-link";
import { Button } from "@foundly/ui/components/button";
import { cn } from "@foundly/ui/lib/utils";

type CreateYoursLinkProps = Pick<
  ComponentProps<typeof Button>,
  "size" | "variant"
> & {
  className?: string;
  href?: string;
};

export default function CreateYoursLink({
  className,
  href,
  size = "lg",
  variant = "outline",
}: CreateYoursLinkProps): ReactElement {
  return (
    <Button
      nativeButton={false}
      variant={variant}
      size={size}
      className={cn("rounded-full px-4", className)}
      render={href === undefined ? <AuthDialogLink /> : <a href={href} />}
    >
      Create yours
    </Button>
  );
}

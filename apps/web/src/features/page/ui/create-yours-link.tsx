import type { ComponentProps, ReactElement } from "react";
import AuthDialogLink from "@/lib/auth-dialog-link";
import { Button } from "@grabbin/ui/components/button";
import { cn } from "@grabbin/ui/lib/utils";

type CreateYoursLinkProps = Pick<
  ComponentProps<typeof Button>,
  "size" | "variant"
> & {
  className?: string;
};

export default function CreateYoursLink({
  className,
  size = "lg",
  variant = "outline",
}: CreateYoursLinkProps): ReactElement {
  return (
    <Button
      nativeButton={false}
      variant={variant}
      size={size}
      className={cn("rounded-full px-4", className)}
      render={<AuthDialogLink />}
    >
      Create yours
    </Button>
  );
}

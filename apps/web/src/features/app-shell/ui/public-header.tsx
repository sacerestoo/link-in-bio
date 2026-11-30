import { Logo } from "@/features/app-shell/ui/logo";
import AuthDialogLink from "@/lib/auth-dialog-link";
import { Button } from "@grabbin/ui/components/button";
import { Link } from "@tanstack/react-router";

export function PublicHeader() {
  return (
    <header className="-mx-1 flex flex-row items-center justify-between">
      <Link to="/">
        <Logo className="size-9" />
      </Link>

      <Button
        nativeButton={false}
        variant="outline"
        className="rounded-full px-3.5"
        size="default"
        render={<AuthDialogLink />}
      >
        Sign in
      </Button>
    </header>
  );
}

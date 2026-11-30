import { Logo } from "@/features/app-shell/ui/logo";
import AuthDialogLink from "@/lib/auth-dialog-link";
import { Button } from "@grabbin/ui/components/button";

export function PublicHeader() {
  return (
    <header className="-mx-1 flex flex-row items-center justify-between">
      <Logo className="size-9" />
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

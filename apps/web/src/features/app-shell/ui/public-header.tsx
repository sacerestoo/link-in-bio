import { Logo } from "@/features/app-shell/ui/logo";
import { Button } from "@grabbin/ui/components/button";
import { Link } from "@tanstack/react-router";

export function PublicHeader() {
  return (
    <header className="-mx-1 flex flex-row items-center justify-between">
      <Logo className="size-9" />
      <Button
        nativeButton={false}
        variant="outline"
        className="rounded-full px-3.5"
        size="default"
        render={
          <Link
            to="/sign-in"
            search={{ redirectTo: undefined }}
          />
        }
      >
        Sign in
      </Button>
    </header>
  );
}

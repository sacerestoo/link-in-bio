import { Logo } from "@/features/app-shell/ui/logo";
import { Button } from "@grabbin/ui/components/button";
import { Link } from "@tanstack/react-router";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 py-16">
      <div className="flex max-w-2xs flex-col items-center gap-1 text-center">
        <Logo className="mb-2 size-12" />
        <h1 className="text-base font-medium">We've looked everywhere</h1>
        <p className="text-[13px] text-muted-foreground">
          But couldn&apos;t find what you&apos;re looking for. It may have moved
          or been removed.
        </p>
      </div>
      <Button
        nativeButton={false}
        variant={"outline"}
        size={"sm"}
        className={"rounded-full"}
        render={<Link to="/" />}
      >
        Home
      </Button>
    </main>
  );
}

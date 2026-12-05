import type { ReactNode } from "react";
import { useSettingsUser } from "@/features/settings/queries";
import { AccountManagement } from "@/features/settings/ui/account-management";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/settings/")({
  head: () => ({ meta: [{ title: "Settings | Foundly" }] }),
  component: AccountSettingsPage,
});

function AccountSettingsPage(): ReactNode {
  const { data: user } = useSettingsUser();
  if (user === null) return null;

  return (
    <>
      <header>
        <h1 className="text-base font-medium tracking-tight">Account</h1>
        <p className="text-sm text-muted-foreground">Manage your profile</p>
      </header>
      <AccountManagement user={user} />
    </>
  );
}

"use client";

import type { ReactElement } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@grabbin/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@grabbin/ui/components/dropdown-menu";
import { toast } from "@grabbin/ui/components/toast";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useRouter } from "@tanstack/react-router";
import Settings2 from "lucide-react/icons/settings-2";
import { overlay } from "overlay-kit";
import { ChangeHandleDialog } from "./change-handle-dialog";

async function handleSignOut(
  queryClient: QueryClient,
  onRefresh: () => Promise<void>,
): Promise<void> {
  try {
    const result = await authClient.signOut();
    if (result.error) throw new Error("Sign out failed");
    queryClient.clear();
    await onRefresh();
  } catch {
    toast.add({
      title: "Log out failed",
      description: "Please try again.",
      type: "error",
    });
  }
}

export function ProfileMenu(): ReactElement {
  const router = useRouter();
  const queryClient = useQueryClient();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            className="rounded-full text-muted-foreground"
          />
        }
      >
        <Settings2 aria-hidden="true" />
      </DropdownMenuTrigger>
      <ProfileMenuItems
        onChangeHandle={() => {
          overlay.open((props) => (
            <ChangeHandleDialog
              isOpen={props.isOpen}
              onClose={props.close}
              onUnmount={props.unmount}
            />
          ));
        }}
        onSignOut={() => {
          void handleSignOut(queryClient, () => {
            return router.invalidate();
          });
        }}
      />
    </DropdownMenu>
  );
}

function ProfileMenuItems({
  onChangeHandle,
  onSignOut,
}: Readonly<{
  onChangeHandle: () => void;
  onSignOut: () => void;
}>): ReactElement {
  const { handle } = useParams({ from: "/$handle" });

  return (
    <DropdownMenuContent
      side="top"
      align="start"
      sideOffset={8}
    >
      <DropdownMenuItem
        className="flex h-14 flex-col items-start justify-center gap-0 px-3 font-normal"
        onClick={onChangeHandle}
      >
        <span>Change handle</span>
        <span className="text-muted-foreground">/{handle}</span>
      </DropdownMenuItem>
      <DropdownMenuItem
        className="h-12 px-3 font-normal"
        render={<Link to="/settings" />}
      >
        Account
      </DropdownMenuItem>
      <DropdownMenuItem
        className="h-12 px-3 font-normal"
        onClick={onSignOut}
      >
        Log out
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}

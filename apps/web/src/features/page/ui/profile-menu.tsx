"use client";

import type { ReactElement } from "react";
import { useSignOut } from "@/lib/use-sign-out";
import { Button } from "@foundly/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@foundly/ui/components/dropdown-menu";
import { Link, useParams } from "@tanstack/react-router";
import Settings2 from "lucide-react/icons/settings-2";
import { overlay } from "overlay-kit";
import { ChangeHandleDialog } from "./change-handle-dialog";
export function ProfileMenu(): ReactElement {
  const onSignOut = useSignOut();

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
        onSignOut={onSignOut}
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

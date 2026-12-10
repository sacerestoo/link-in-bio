import { Button } from "@foundly/ui/components/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@foundly/ui/components/drawer";
import { Input } from "@foundly/ui/components/input";
import { PermissionGate } from "@foundly/ui/components/permission-gate";
import { Skeleton } from "@foundly/ui/components/skeleton";
import { useMutation, useQuery } from "@tanstack/react-query";
import Globe from "lucide-react/icons/globe";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { customDomainMutations, type CustomDomainAction } from "../mutations";
import { customDomainQueries, type CustomDomainData } from "../queries";
import { DomainInstructions } from "./custom-domain-instructions";

export function CustomDomainDrawer({ handle }: Readonly<{ handle: string }>) {
  const [open, setOpen] = useState(false);
  const trigger = (
    <Button
      size="icon-lg"
      variant="ghost"
      className="rotate-z-45 rounded-full text-muted-foreground"
      aria-label="Custom domain"
    />
  );
  const content = (
    <PermissionGate
      allowed={open}
      whenAllowed={<CustomDomainPanel handle={handle} />}
    />
  );
  return (
    <Drawer
      open={open}
      onOpenChange={setOpen}
    >
      <DrawerTrigger render={trigger}>
        <Globe />
      </DrawerTrigger>
      <DrawerContent className="min-h-[min(24rem,65dvh)] rounded-t-5xl!">
        <DrawerHeader>
          <DrawerTitle className={"text-lg"}>Connect your domain</DrawerTitle>
          <DrawerDescription className={"sr-only"}>
            Connect a subdomain to this profile.
          </DrawerDescription>
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 pt-2">{content}</div>
      </DrawerContent>
    </Drawer>
  );
}

function useCustomDomainAction(
  handle: string,
  settings: CustomDomainData | undefined,
) {
  const action = useMutation(customDomainMutations.update(handle));

  const domain = settings?.domain ?? null;
  const readyHostname =
    settings?.hasAccessGranted === true &&
    domain?.status === "pending" &&
    domain.recovery === null &&
    domain.dnsReady === true &&
    domain.cloudflareReady === true
      ? domain.hostname
      : undefined;
  const attemptedHostname = useRef<string | undefined>(undefined);
  const { mutate, isPending } = action;
  useEffect(() => {
    if (
      readyHostname === undefined ||
      attemptedHostname.current === readyHostname ||
      isPending
    )
      return;

    attemptedHostname.current = readyHostname;
    mutate("check");
  }, [readyHostname, isPending, mutate]);

  const onAction = (input: CustomDomainAction) => {
    if (typeof input === "object") attemptedHostname.current = undefined;
    if (input === "check" && readyHostname !== undefined)
      attemptedHostname.current = readyHostname;
    mutate(input);
  };
  return { action, onAction };
}

function CustomDomainPanel({ handle }: Readonly<{ handle: string }>) {
  const query = useQuery(customDomainQueries.detail(handle));
  const settings = query.data;
  const { action, onAction } = useCustomDomainAction(handle, settings);

  if (!settings) {
    if (query.isPending)
      return (
        <Skeleton
          role="status"
          className="h-24"
        />
      );
    return (
      <div className="flex h-40 flex-col items-center justify-center gap-3">
        <Globe className="size-8 rotate-z-45 text-muted-foreground" />
        <p
          role="alert"
          className="text-sm text-muted-foreground"
        >
          Couldn’t load your domain.
        </p>
        <Button
          variant="outline"
          onClick={() => void query.refetch()}
        >
          Try again
        </Button>
      </div>
    );
  }

  const { domain, cnameTarget, hasAccessGranted } = settings;
  return (
    <div className="mt-8 space-y-4 text-sm">
      <PermissionGate
        allowed={action.isSuccess && action.variables === "disconnect"}
        whenAllowed={
          <p
            role="status"
            className="rounded-md bg-secondary p-2 text-muted-foreground"
          >
            Disconnected. Remove the CNAME record from your DNS settings.
          </p>
        }
      />
      {domain === null ? (
        <PermissionGate
          allowed={hasAccessGranted}
          whenDenied={<p>Connecting a custom domain requires Pro.</p>}
          whenAllowed={
            <ConnectDomainForm
              pending={action.isPending}
              onAction={onAction}
            />
          }
        />
      ) : (
        <DomainConnection
          domain={domain}
          cnameTarget={cnameTarget}
          canManage={hasAccessGranted}
          pending={action.isPending}
          onAction={onAction}
        />
      )}
      <PermissionGate
        allowed={action.error !== null}
        whenAllowed={
          <p
            role="alert"
            className="text-xs text-destructive"
          >
            {action.error?.message}
          </p>
        }
      />
    </div>
  );
}

function ConnectDomainForm({
  pending,
  onAction,
}: Readonly<{
  pending: boolean;
  onAction: (input: CustomDomainAction) => void;
}>) {
  const inputId = useId();
  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        const hostname = new FormData(event.currentTarget).get("hostname");
        if (typeof hostname === "string" && hostname.trim() !== "" && !pending)
          onAction({ hostname });
      }}
    >
      <label
        htmlFor={inputId}
        className="sr-only"
      >
        Subdomain
      </label>
      <Input
        id={inputId}
        name="hostname"
        size={"xl"}
        placeholder="me.example.com"
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        required
      />
      <div className="flex justify-end">
        <Button
          type="submit"
          variant={"ghost"}
          className="border border-brand-green bg-brand-green text-base text-white shadow-sm hover:bg-brand-green/90! hover:text-white focus-visible:bg-brand-green/90! active:bg-brand-green/80!"
          size={"xl"}
          disabled={pending}
          pending={pending}
        >
          Connect
        </Button>
      </div>
    </form>
  );
}

type Domain = NonNullable<CustomDomainData["domain"]>;

function DomainConnection({
  domain,
  cnameTarget,
  canManage,
  pending,
  onAction,
}: Readonly<{
  domain: Domain;
  cnameTarget: string;
  canManage: boolean;
  pending: boolean;
  onAction: (input: CustomDomainAction) => void;
}>) {
  const { recovery, status } = domain;
  const checkLabel =
    recovery === null
      ? "Check now"
      : recovery.type === "verify"
        ? "Verify and reconnect"
        : "Retry connection";
  return (
    <Fragment>
      <DomainInstructions
        domain={domain}
        cnameTarget={cnameTarget}
      />
      <div className="flex flex-col items-end gap-2">
        <PermissionGate
          allowed={canManage && status !== "disconnecting"}
          whenAllowed={
            <Button
              variant="ghost"
              size={"xl"}
              className="border border-brand-green bg-brand-green text-base text-white shadow-sm hover:bg-brand-green/90 hover:text-white focus-visible:bg-brand-green/90 active:bg-brand-green/90"
              disabled={pending}
              pending={pending}
              onClick={() => {
                onAction("check");
              }}
            >
              {checkLabel}
            </Button>
          }
        />
        <PermissionGate
          allowed={recovery === null}
          whenAllowed={
            <Button
              variant="ghost"
              size={"xl"}
              className={"text-base text-muted-foreground"}
              disabled={pending}
              onClick={() => {
                onAction("disconnect");
              }}
            >
              {status === "disconnecting" ? "Retry disconnect" : "Disconnect"}
            </Button>
          }
        />
      </div>
    </Fragment>
  );
}

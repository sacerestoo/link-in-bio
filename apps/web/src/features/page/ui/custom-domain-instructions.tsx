import type { CustomDomainData } from "../queries";

type Domain = NonNullable<CustomDomainData["domain"]>;

export function DomainInstructions({
  domain,
  cnameTarget,
}: Readonly<{ domain: Domain; cnameTarget: string }>) {
  return (
    <div className="rounded-md bg-secondary p-2 text-muted-foreground">
      {renderInstructions(domain, cnameTarget)}
    </div>
  );
}

function renderInstructions(domain: Domain, cnameTarget: string) {
  const { recovery, status } = domain;
  if (recovery?.type === "verify")
    return (
      <div className="space-y-2">
        <p>
          Add this TXT record with your DNS provider to confirm you control the
          subdomain.
        </p>
        <dl className="space-y-1 wrap-anywhere">
          <dt>Name</dt>
          <dd>
            <code className="text-black">{recovery.name}</code>
          </dd>
          <dt>Value</dt>
          <dd>
            <code className="text-black">{recovery.value}</code>
          </dd>
        </dl>
      </div>
    );
  if (recovery?.type === "retry")
    return (
      <p>
        We couldn’t confirm the registration. Retry to continue without starting
        over.
      </p>
    );
  if (status === "active") return <p>Connected</p>;
  if (status === "disconnecting") return <p>Disconnecting</p>;
  if (domain.cloudflareReady === true)
    return <p>DNS and HTTPS are ready. Check now to finish connecting.</p>;
  if (domain.dnsReady === true)
    return <p>DNS is connected. Waiting for Cloudflare to activate HTTPS.</p>;
  if (domain.dnsReady === false)
    return (
      <p>
        Waiting for DNS to confirm that{" "}
        <span className="text-black">{domain.hostname}</span> points to{" "}
        <span className="text-black">{cnameTarget}</span>. If you already added
        the CNAME, wait a bit and check again.
      </p>
    );
  return (
    <p>
      Add a DNS-only CNAME for{" "}
      <span className="text-black">{domain.hostname}</span> pointing to{" "}
      <span className="text-black">{cnameTarget}</span>, then check again.
    </p>
  );
}

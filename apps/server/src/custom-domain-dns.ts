import * as v from "valibot";

export const customDomainCnameTarget = "domains.foundly.cc";

const dnsAnswer = v.object({
  Status: v.number(),
  TC: v.optional(v.boolean(), false),
  Answer: v.optional(
    v.array(
      v.object({
        name: v.string(),
        type: v.number(),
        data: v.string(),
      }),
    ),
    [],
  ),
});

const normalizeDnsName = (name: string) =>
  name.toLowerCase().replace(/\.$/u, "");

export const hasFoundlyCname = async (hostname: string): Promise<boolean> => {
  const url = new URL("https://cloudflare-dns.com/dns-query");
  url.searchParams.set("name", hostname);
  url.searchParams.set("type", "CNAME");
  const response = await fetch(url.toString(), {
    headers: { Accept: "application/dns-json" },
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error("DNS lookup failed.");

  const parsed = v.safeParse(dnsAnswer, await response.json());
  if (!parsed.success || parsed.output.TC)
    throw new Error("Invalid DNS response.");
  const { Status, Answer } = parsed.output;
  // NXDOMAIN means the CNAME is absent, not that the resolver failed.
  if (Status === 3) return false;
  if (Status !== 0) throw new Error("DNS resolver could not answer.");

  return Answer.some(
    (answer) =>
      answer.type === 5 &&
      normalizeDnsName(answer.name) === hostname &&
      normalizeDnsName(answer.data) === customDomainCnameTarget,
  );
};

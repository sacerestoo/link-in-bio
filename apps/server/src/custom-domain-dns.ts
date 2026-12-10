import * as v from "valibot";

export const customDomainCnameTarget = "domains.foundly.cc";
const cloudflareDns = "https://cloudflare-dns.com/dns-query";
const googleDns = "https://dns.google/resolve";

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

const readDns = async (
  name: string,
  type: "CNAME" | "TXT",
  resolver = cloudflareDns,
) => {
  const url = new URL(resolver);
  url.searchParams.set("name", name);
  url.searchParams.set("type", type);
  const response = await fetch(url.toString(), {
    headers: { Accept: "application/dns-json" },
    redirect: "manual",
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error("DNS lookup failed.");

  const parsed = v.safeParse(dnsAnswer, await response.json());
  if (!parsed.success || parsed.output.TC)
    throw new Error("Invalid DNS response.");
  const { Status, Answer } = parsed.output;
  if (Status === 3) return [];
  if (Status !== 0) throw new Error("DNS resolver could not answer.");
  return Answer;
};

const readCnameTarget = async (hostname: string, resolver: string) => {
  const record = (await readDns(hostname, "CNAME", resolver)).find(
    (answer) => answer.type === 5 && normalizeDnsName(answer.name) === hostname,
  );
  return record === undefined ? undefined : normalizeDnsName(record.data);
};

export const hasFoundlyCname = async (hostname: string) => {
  // A resolver may still cache a missing record. Don't override a different target.
  const target =
    (await readCnameTarget(hostname, cloudflareDns)) ??
    (await readCnameTarget(hostname, googleDns));
  return target === customDomainCnameTarget;
};

export const registrationProof = (hostname: string, reservationId: string) => ({
  // A UUID is short enough to use as a single DNS TXT value.
  name: `_foundly.${hostname}`,
  value: `foundly=${reservationId}`,
});

export const hasRegistrationProof = async ({
  name,
  value,
}: ReturnType<typeof registrationProof>) =>
  (await readDns(name, "TXT")).some(
    (answer) =>
      answer.type === 16 &&
      normalizeDnsName(answer.name) === name &&
      answer.data === `"${value}"`,
  );

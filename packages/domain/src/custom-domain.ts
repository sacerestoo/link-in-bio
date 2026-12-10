import { parse } from "tldts";
import * as v from "valibot";

const hostnameInput = /^[\p{L}\p{M}\p{N}.-]+$/u;
const dnsLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u;
const invalidHostname = "Enter a hostname, such as me.example.com.";
const subdomainRequired = "Enter a subdomain.";

const toDnsHostname = (input: string): string | undefined => {
  if (input.length > 254 || !hostnameInput.test(input)) return undefined;
  try {
    const hostname = new URL("https://" + input).hostname.replace(/\.$/u, "");
    if (
      hostname.length <= 253 &&
      hostname.split(".").every((label) => dnsLabel.test(label))
    ) {
      return hostname;
    }
  } catch {
    return undefined;
  }
  return undefined;
};

export const customDomainSchema = v.pipe(
  v.string(invalidHostname),
  v.trim(),
  v.rawTransform(({ dataset, addIssue, NEVER }) => {
    const hostname = toDnsHostname(dataset.value);
    if (hostname === undefined) {
      addIssue({ message: invalidHostname });
      return NEVER;
    }

    const { isIp, isIcann, isPrivate, subdomain } = parse(hostname, {
      extractHostname: false,
      allowPrivateDomains: true,
    });
    if (isIp === true || (isIcann !== true && isPrivate !== true)) {
      addIssue({ message: invalidHostname });
      return NEVER;
    }
    if ((subdomain ?? "") === "") {
      addIssue({ message: subdomainRequired });
      return NEVER;
    }
    if (hostname.endsWith(".foundly.cc")) {
      addIssue({ message: "You can't connect a Foundly domain." });
      return NEVER;
    }

    return hostname;
  }),
);

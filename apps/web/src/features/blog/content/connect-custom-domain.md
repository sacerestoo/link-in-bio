## Check the platform before changing DNS

A custom domain is an address you own, such as `links.example.com`, that points
to a page hosted by another service. The service must support custom domains and
provide the exact DNS records for your account. DNS values are
provider-specific; never copy a record from another person's setup.

Foundly pages currently use a public `foundly.cc` address with your handle. The
page editor does not currently offer a custom-domain connection. If a custom
domain is essential, choose a page platform that documents domain support before
you buy a plan or change DNS.

## What to confirm with a provider

Before connecting a domain, verify:

- Whether it supports a subdomain, a root domain, or both.
- Which plan includes the feature and what happens if that plan ends.
- The exact record type, host name, and target shown in your account.
- Whether the provider verifies domain ownership and provisions HTTPS.
- How to disconnect the domain without losing your original page address.

A subdomain such as `links.example.com` is often connected with a CNAME record.
Root domains may require different records. Follow the values and instructions
from the service you chose; DNS providers vary in how they expect the host name
to be entered.

## Add records carefully

Open DNS settings with the company that manages your domain's DNS. Add only the
records requested by your page provider. Keep unrelated records, especially
email records, unchanged. If a subdomain already points somewhere, find out what
uses it before replacing that record.

DNS changes can take time to appear everywhere. Return to the service's domain
settings to check verification and HTTPS status, then open the address in a
private browser window. Do not bypass a browser security warning.

## Keep an address you can change

Before replacing a link in your profiles, confirm that the new address loads the
correct public page and that its links work on a phone. Keep the original page
URL and copies of your media. If you later disconnect the custom domain, update
links and QR codes you control.

Foundly's [visual page guide](/blog/build-visual-link-in-bio) explains how to
prepare and test a page at its current public address.

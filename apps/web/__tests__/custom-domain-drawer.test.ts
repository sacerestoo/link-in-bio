import { CustomDomainDrawer } from "@/features/page/ui/custom-domain-drawer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";

vi.mock("@/features/page/page.functions", () => ({
  getCurrentUserPageForQuery: vi.fn(),
  getPublicPageForQuery: vi.fn(),
}));

const fetchFixture = vi.fn<typeof globalThis.fetch>();
const hostname = "me.example.com";
const pending = {
  hostname,
  status: "pending",
  dnsReady: null,
  cloudflareReady: null,
};
const reply = (domain: object | null, status = 200, hasAccessGranted = true) =>
  Response.json(
    { domain, cnameTarget: "domains.foundly.cc", hasAccessGranted },
    { status },
  );

const open = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(CustomDomainDrawer, { handle: "wooky" }),
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "Custom domain" }));
  const drawer = screen.getByRole("dialog", { name: "Connect your domain" });
  expect(drawer.dataset.slot).toBe("drawer-popup");
  expect(drawer.classList.contains("min-h-[min(24rem,65dvh)]")).toBe(true);
};

beforeEach(() => {
  fetchFixture.mockReset();
  vi.stubGlobal("fetch", fetchFixture);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("lets the owner retry from the drawer without re-entering the domain", async () => {
  fetchFixture
    .mockResolvedValueOnce(reply(null))
    .mockResolvedValueOnce(
      reply({ ...pending, recovery: { type: "retry" } }, 202),
    )
    .mockResolvedValueOnce(reply({ ...pending, recovery: null }));
  open();
  fireEvent.change(await screen.findByLabelText("Subdomain"), {
    target: { value: hostname },
  });
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));
  fireEvent.click(
    await screen.findByRole("button", { name: "Retry connection" }),
  );
  expect(await screen.findByText("domains.foundly.cc")).toBeDefined();
  expect(fetchFixture.mock.calls[2]?.[0]).toContain("/custom-domain/check");
  expect(screen.queryByRole("button", { name: "Retry connection" })).toBeNull();
});

it("shows the TXT challenge in the drawer, then continues setup after verification", async () => {
  fetchFixture
    .mockResolvedValueOnce(reply({ ...pending, recovery: { type: "retry" } }))
    .mockResolvedValueOnce(
      reply({
        ...pending,
        recovery: {
          type: "verify",
          name: "_foundly.me.example.com",
          value: "foundly=test-record",
        },
      }),
    )
    .mockResolvedValueOnce(
      reply({
        ...pending,
        recovery: {
          type: "verify",
          name: "_foundly.me.example.com",
          value: "foundly=test-record",
        },
      }),
    )
    .mockResolvedValueOnce(reply({ ...pending, recovery: null }));
  open();
  fireEvent.click(
    await screen.findByRole("button", { name: "Retry connection" }),
  );
  expect(await screen.findByText("_foundly.me.example.com")).toBeDefined();
  expect(screen.getByText("foundly=test-record")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Verify and reconnect" }));
  await waitFor(() => {
    expect(
      screen
        .getByRole("button", { name: "Verify and reconnect" })
        .hasAttribute("disabled"),
    ).toBe(false);
  });
  fireEvent.click(screen.getByRole("button", { name: "Verify and reconnect" }));
  expect(await screen.findByText("domains.foundly.cc")).toBeDefined();
});

it("keeps a retry available when a recovery check is throttled", async () => {
  fetchFixture
    .mockResolvedValueOnce(reply({ ...pending, recovery: { type: "retry" } }))
    .mockResolvedValueOnce(
      Response.json(
        { title: "Wait 30 seconds before checking again." },
        { status: 429 },
      ),
    );
  open();
  fireEvent.click(
    await screen.findByRole("button", { name: "Retry connection" }),
  );
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Wait 30 seconds before checking again.",
  );
  expect(
    screen.getByRole("button", { name: "Retry connection" }),
  ).toBeDefined();
});

it("does not show a connect form to a free plan", async () => {
  fetchFixture.mockResolvedValueOnce(reply(null, 200, false));
  open();
  expect(
    await screen.findByText("Connecting a custom domain requires Pro."),
  ).toBeDefined();
  expect(screen.queryByLabelText("Subdomain")).toBeNull();
});

it("shows DNS confirmation as pending after a DNS lookup has not matched", async () => {
  fetchFixture.mockResolvedValueOnce(
    reply({
      ...pending,
      dnsReady: false,
      recovery: null,
    }),
  );
  open();
  expect(await screen.findByText(/Waiting for DNS/u)).toBeDefined();
  expect(screen.queryByText(/Add a DNS-only CNAME/u)).toBeNull();
  expect(screen.getByRole("button", { name: "Check now" })).toBeDefined();
});

it("automatically confirms ready DNS and HTTPS once with POST", async () => {
  const ready = {
    ...pending,
    dnsReady: true,
    cloudflareReady: true,
    recovery: null,
  };
  fetchFixture
    .mockResolvedValueOnce(reply(ready))
    .mockResolvedValueOnce(reply({ ...ready, status: "active" }));

  open();

  expect(await screen.findByText("Connected")).toBeDefined();
  expect(fetchFixture).toHaveBeenCalledTimes(2);
  expect(fetchFixture.mock.calls[1]?.[0]).toContain("/custom-domain/check");
  expect(fetchFixture.mock.calls[1]?.[1]?.method).toBe("POST");
});

it("keeps the manual check available without repeatedly posting after a failed automatic confirmation", async () => {
  fetchFixture
    .mockResolvedValueOnce(
      reply({
        ...pending,
        dnsReady: true,
        cloudflareReady: true,
        recovery: null,
      }),
    )
    .mockResolvedValueOnce(
      Response.json(
        { title: "Wait 30 seconds before checking again." },
        { status: 429 },
      ),
    );

  open();

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Wait 30 seconds before checking again.",
  );
  expect(fetchFixture).toHaveBeenCalledTimes(2);
  expect(screen.getByRole("button", { name: "Check now" })).toBeDefined();
});

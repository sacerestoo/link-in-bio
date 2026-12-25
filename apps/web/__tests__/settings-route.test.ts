import { Route } from "@/routes/settings/route";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createElement } from "react";
import { it, expect, vi, afterEach } from "vite-plus/test";

const { signOut, invalidate, location } = vi.hoisted(() => ({
  signOut: vi.fn(),
  invalidate: vi.fn(),
  location: { pathname: "/settings" },
}));
vi.mock("@/lib/auth-client", () => ({ authClient: { signOut } }));
vi.mock("@/features/settings/queries", () => ({ settingsQueries: {} }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useRouter: () => ({ invalidate }),
  useLocation: () => location.pathname,
  Link: "a",
  Outlet: () => null,
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it.each(["/settings", "/settings/billing"])(
  "logs out and clears local data from %s",
  async (path) => {
    location.pathname = path;
    signOut.mockResolvedValue({ error: null });
    const client = new QueryClient();
    const clear = vi.spyOn(client, "clear");
    const Layout = Route.options.component;
    if (!Layout) throw new Error("Missing settings layout");
    render(
      createElement(QueryClientProvider, { client }, createElement(Layout)),
    );
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledOnce();
    });
    expect(signOut).toHaveBeenCalledOnce();
    expect(clear).toHaveBeenCalledOnce();
  },
);

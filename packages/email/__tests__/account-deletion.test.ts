import { it, expect, vi } from "vite-plus/test";
import { sendAccountDeletionEmail } from "../src/account-deletion";
const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));
it("sends a confirmation code without a navigable deletion link", async () => {
  send.mockResolvedValue({ error: null });
  await sendAccountDeletionEmail({
    apiKey: "fixture",
    from: "from@example.invalid",
    email: "user@example.invalid",
    token: "fixture-code",
  });
  expect(send).toHaveBeenCalledOnce();
  expect(JSON.stringify(send.mock.calls)).toContain("fixture-code");
  expect(JSON.stringify(send.mock.calls)).not.toContain("://");
});

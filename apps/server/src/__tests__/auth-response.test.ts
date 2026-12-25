import { it, expect } from "vite-plus/test";
import { browserAuthResponse } from "../auth-response";

it("keeps HttpOnly cookies but excludes session and provider secrets in every JSON shape", async () => {
  const headers = new Headers();
  headers.append("Set-Cookie", "session=fixture; HttpOnly; Secure");
  headers.append("Set-Cookie", "state=fixture; HttpOnly; Secure");
  const response = await browserAuthResponse(
    Response.json(
      {
        token: "test",
        session: { id: 1, token: "test" },
        accounts: [
          { accessToken: "test", refresh_token: "test", idToken: "test" },
        ],
      },
      { headers },
    ),
  );
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.getSetCookie()).toHaveLength(2);
  expect(await response.json()).toEqual({ session: { id: 1 }, accounts: [{}] });
});

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

vi.mock("cloudflare:workers", () => ({
  DurableObject: class {
    constructor(
      readonly ctx: unknown,
      readonly env: unknown,
    ) {}
  },
}));

const { TokenManager, cooldownMs, refreshAlarmAt } =
  await import("../token-manager");

const minute = 60_000;
const start = Date.UTC(2026, 11, 1);
const env = {
  TWITCH_CLIENT_ID: "client-id",
  TWITCH_CLIENT_SECRET: "client-secret",
  TOKEN_ENCRYPTION_KEY: "test-token-encryption-key-at-least-32-chars",
};

function createStorage() {
  const data = new Map<string, unknown>();
  const storage = {
    data,
    alarm: undefined as number | undefined,
    get: (key: string) => Promise.resolve(structuredClone(data.get(key))),
    put: (key: string, value: unknown) => {
      data.set(key, structuredClone(value));
      return Promise.resolve();
    },
    delete: (keys: string | string[]) => {
      for (const key of [keys].flat()) data.delete(key);
      return Promise.resolve();
    },
    setAlarm: (time: number) => {
      storage.alarm = time;
      return Promise.resolve();
    },
  };
  return storage;
}

type FakeStorage = ReturnType<typeof createStorage>;

async function openManager(
  storage: FakeStorage = createStorage(),
  bindings: Record<string, string> = env,
) {
  let ready: Promise<unknown> = Promise.resolve();
  const ctx = {
    storage,
    blockConcurrencyWhile: (onLoad: () => Promise<unknown>) => {
      ready = onLoad();
      return ready;
    },
  };
  // @ts-expect-error The fake implements only the state the manager uses.
  const manager = new TokenManager(ctx, bindings);
  await ready;
  return { manager, storage };
}

let issued = 0;
let twitch: () => Promise<Response>;
const twitchToken = (expiresInSeconds = 3600) =>
  new Response(
    JSON.stringify({
      access_token: `token-${++issued}`,
      expires_in: expiresInSeconds,
    }),
    { headers: { "Content-Type": "application/json" } },
  );
const twitchError = (status: number) =>
  Promise.resolve(new Response("{}", { status }));

const fetchMock = vi.fn(() => twitch());
const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
const reauthAlerts = () =>
  errorLog.mock.calls.filter(([message]) =>
    String(message).includes("requires reauthentication"),
  ).length;

beforeEach(() => {
  issued = 0;
  twitch = () => Promise.resolve(twitchToken());
  fetchMock.mockClear();
  errorLog.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(start);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("TokenManager token reuse", () => {
  it("issues one token for concurrent requests", async () => {
    const { manager } = await openManager();
    const pending = Promise.withResolvers<Response>();
    twitch = () => pending.promise;

    const requests = Array.from({ length: 5 }, () =>
      manager.getAccessToken("twitch"),
    );
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    pending.resolve(twitchToken());

    const tokens = await Promise.all(requests);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(tokens).toEqual(
      Array.from({ length: 5 }, () => ({
        accessToken: "token-1",
        clientId: "client-id",
      })),
    );
  });

  it("reuses the stored token after the object restarts", async () => {
    const { manager, storage } = await openManager();
    await manager.getAccessToken("twitch");

    const restarted = await openManager(storage);
    await expect(restarted.manager.getAccessToken("twitch")).resolves.toEqual({
      accessToken: "token-1",
      clientId: "client-id",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.stringify([...storage.data])).not.toContain("token-1");
  });

  it("refreshes when a request finds the token expired", async () => {
    const { manager } = await openManager();
    await manager.getAccessToken("twitch");
    vi.setSystemTime(start + 61 * minute);

    await expect(manager.getAccessToken("twitch")).resolves.toMatchObject({
      accessToken: "token-2",
    });
  });

  it("invalidates only the token that matches the current one", async () => {
    const { manager } = await openManager();
    await manager.getAccessToken("twitch");

    await manager.invalidateAccessToken("twitch", "some-older-token");
    await expect(manager.getAccessToken("twitch")).resolves.toMatchObject({
      accessToken: "token-1",
    });

    await manager.invalidateAccessToken("twitch", "token-1");
    await expect(manager.getAccessToken("twitch")).resolves.toMatchObject({
      accessToken: "token-2",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("TokenManager reauthentication", () => {
  it("stops calling Twitch and alerts once a retried token is rejected", async () => {
    const { manager, storage } = await openManager();
    await manager.getAccessToken("twitch");

    await manager.markReauthenticationRequired("twitch", "some-older-token");
    expect(reauthAlerts()).toBe(0);

    await manager.markReauthenticationRequired("twitch", "token-1");
    expect(reauthAlerts()).toBe(1);
    await expect(manager.getAccessToken("twitch")).rejects.toMatchObject({
      status: "reauth_required",
    });
    const restarted = await openManager(storage);
    await expect(
      restarted.manager.getAccessToken("twitch"),
    ).rejects.toMatchObject({ status: "reauth_required" });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const updated = await openManager(storage, {
      ...env,
      TWITCH_CLIENT_SECRET: "rotated-secret",
    });
    await expect(
      updated.manager.getAccessToken("twitch"),
    ).resolves.toMatchObject({ accessToken: "token-2" });
  });

  // Twitch answers a wrong client secret with 403 (seen on the deployed e2e run).
  it.each([400, 401, 403])(
    "treats Twitch credential rejection %i as reauth_required",
    async (status) => {
      const { manager } = await openManager();
      twitch = () => twitchError(status);

      await expect(manager.getAccessToken("twitch")).rejects.toMatchObject({
        status: "reauth_required",
      });
      vi.setSystemTime(start + 60 * minute);
      await expect(manager.getAccessToken("twitch")).rejects.toMatchObject({
        status: "reauth_required",
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(reauthAlerts()).toBe(1);
    },
  );
});

describe("TokenManager backoff", () => {
  it("backs off after failed refreshes and resets after a success", async () => {
    const { manager } = await openManager();
    twitch = () => twitchError(500);
    const expectFailure = () =>
      expect(manager.getAccessToken("twitch")).rejects.toMatchObject({
        status: "refresh_failed",
      });

    await expectFailure();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    vi.setSystemTime(start + minute - 1);
    await expectFailure();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.setSystemTime(start + minute);
    await expectFailure();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    vi.setSystemTime(start + 3 * minute - 1);
    await expectFailure();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    vi.setSystemTime(start + 3 * minute);
    twitch = () => Promise.resolve(twitchToken(60));
    await manager.getAccessToken("twitch");
    expect(fetchMock).toHaveBeenCalledTimes(3);

    vi.setSystemTime(start + 5 * minute);
    twitch = () => twitchError(500);
    await expectFailure();
    vi.setSystemTime(start + 6 * minute);
    await expectFailure();
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it("caps the backoff at 30 minutes", () => {
    expect([1, 2, 3, 6, 20].map((failures) => cooldownMs(failures))).toEqual([
      minute,
      2 * minute,
      4 * minute,
      30 * minute,
      30 * minute,
    ]);
  });
});

describe("TokenManager refresh alarm", () => {
  it.each([
    [3600, 50 * minute],
    [601, 601_000 - 10 * minute],
    [600, 5 * minute],
    [60, 30_000],
  ])("schedules the alarm for a %is token", async (lifetime, delayMs) => {
    const { manager, storage } = await openManager();
    twitch = () => Promise.resolve(twitchToken(lifetime));
    await manager.getAccessToken("twitch");
    expect(storage.alarm).toBe(start + delayMs);
  });

  it("never schedules the alarm in the past", () => {
    const token = { issuedAt: start, expiresAt: start + 2 * minute };
    expect(refreshAlarmAt(token, start + 5 * minute)).toBe(
      start + 5 * minute + 1_000,
    );
  });

  it("shares the alarm refresh with concurrent requests", async () => {
    const { manager } = await openManager();
    await manager.getAccessToken("twitch");
    vi.setSystemTime(start + 61 * minute);

    await Promise.all([manager.alarm(), manager.getAccessToken("twitch")]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

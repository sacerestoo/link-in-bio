/* eslint-disable max-classes-per-file -- WebSocket test doubles need several constructors. */
import { describe, expect, it, vi } from "vite-plus/test";

vi.mock("cloudflare:workers", () => ({
  DurableObject: class {
    constructor(
      readonly ctx: unknown,
      readonly env: unknown,
    ) {}
  },
}));

Object.defineProperty(globalThis, "WebSocketRequestResponsePair", {
  configurable: true,
  writable: true,
  value: class {
    constructor(
      readonly request: string,
      readonly response: string,
    ) {}
  },
});

const { LiveVisitors, default: worker } = await import("../index");

class FakeSocket {
  sent: string[] = [];
  readyState = 1;
  attachment: unknown = null;
  send(data: string): void {
    this.sent.push(data);
  }
  close(): void {
    this.readyState = 3;
  }
  serializeAttachment(value: unknown): void {
    this.attachment = value;
  }
  deserializeAttachment(): unknown {
    return this.attachment;
  }
}

class FakeWebSocketPair {
  0: FakeSocket;
  1: FakeSocket;
  constructor() {
    this[0] = new FakeSocket();
    this[1] = new FakeSocket();
    this[1].send = (data: string): void => {
      this[0].sent.push(data);
    };
  }
}

Object.defineProperty(globalThis, "WebSocketPair", {
  configurable: true,
  writable: true,
  value: FakeWebSocketPair,
});

const OriginalResponse = globalThis.Response;

class UpgradeResponse extends OriginalResponse {
  webSocket: WebSocket | null = null;

  constructor(
    body?: BodyInit | null,
    init?: ResponseInit & { webSocket?: FakeSocket },
  ) {
    const status = init?.status === 101 ? 200 : init?.status;
    super(body, init === undefined ? undefined : { ...init, status });
    this.webSocket = init?.webSocket ?? null;
    if (init?.status === 101) {
      Object.defineProperty(this, "status", { value: 101 });
    }
  }
}

Object.defineProperty(globalThis, "Response", {
  configurable: true,
  writable: true,
  value: UpgradeResponse,
});

type FakeContext = {
  sockets: FakeSocket[];
  autoResponse: unknown;
  autoResponseAt: Map<FakeSocket, Date>;
  acceptWebSocket: (socket: FakeSocket) => void;
  getWebSockets: () => FakeSocket[];
  setWebSocketAutoResponse: (pair?: unknown) => void;
  getWebSocketAutoResponseTimestamp: (socket: FakeSocket) => Date | null;
};

function createObject() {
  const ctx: FakeContext = {
    sockets: [],
    autoResponse: undefined,
    autoResponseAt: new Map(),
    acceptWebSocket(socket) {
      ctx.sockets.push(socket);
    },
    getWebSockets() {
      return [...ctx.sockets];
    },
    setWebSocketAutoResponse(pair) {
      ctx.autoResponse = pair;
    },
    getWebSocketAutoResponseTimestamp(socket) {
      return ctx.autoResponseAt.get(socket) ?? null;
    },
  };
  // @ts-expect-error The fake implements only the state the object uses.
  const visitors = new LiveVisitors(ctx, {});
  return { ctx, visitors };
}

function join(
  visitors: {
    fetch: (request: Request) => Response;
    webSocketMessage: (socket: WebSocket, message: string) => void;
  },
  ctx: FakeContext,
  session: string,
): FakeSocket {
  const response = visitors.fetch(
    new Request("https://foundly.cc", {
      headers: { Origin: "https://foundly.cc" },
    }),
  );
  const client = "webSocket" in response ? response.webSocket : null;
  if (!(client instanceof FakeSocket)) {
    throw new TypeError("Expected a WebSocket upgrade response.");
  }
  const server = ctx.sockets.at(-1);
  if (server === undefined) throw new Error("Expected an accepted socket.");
  visitors.webSocketMessage(
    // @ts-expect-error Test doubles implement the socket methods the object uses.
    server,
    JSON.stringify({ type: "hello", session }),
  );
  return client;
}

describe("LiveVisitors", (): void => {
  it("broadcasts the current count after a client identifies itself", (): void => {
    const { visitors, ctx } = createObject();
    const first = join(visitors, ctx, "tab-a");
    const second = join(visitors, ctx, "tab-b");

    expect(ctx.sockets).toHaveLength(2);
    expect(ctx.autoResponse).toEqual({ request: "ping", response: "pong" });
    expect(first.sent).toEqual([
      JSON.stringify({ count: 1 }),
      JSON.stringify({ count: 2 }),
    ]);
    expect(second.sent).toEqual([JSON.stringify({ count: 2 })]);
  });

  it("replaces a previous socket from the same tab session on reload", (): void => {
    const { visitors, ctx } = createObject();
    const first = join(visitors, ctx, "tab-a");
    const firstServer = ctx.sockets[0];
    if (firstServer === undefined) throw new Error("Expected a first socket.");
    const firstSent = first.sent.length;

    const second = join(visitors, ctx, "tab-a");

    expect(firstServer.readyState).toBe(3);
    expect(first.sent).toHaveLength(firstSent);
    expect(second.sent).toEqual([JSON.stringify({ count: 1 })]);
  });

  it("does not count a socket until it identifies, so an abandoned upgrade is ignored", (): void => {
    const { visitors, ctx } = createObject();
    visitors.fetch(
      new Request("https://foundly.cc", {
        headers: { Origin: "https://foundly.cc" },
      }),
    );
    expect(ctx.sockets).toHaveLength(1);

    const identified = join(visitors, ctx, "tab-a");

    expect(identified.sent).toEqual([JSON.stringify({ count: 1 })]);
  });
});

describe("LiveVisitors close handling", (): void => {
  it("broadcasts the reduced count when a client closes", (): void => {
    const { visitors, ctx } = createObject();
    const first = join(visitors, ctx, "tab-a");
    const second = join(visitors, ctx, "tab-b");
    const closing = ctx.sockets[1];
    if (closing === undefined) throw new Error("Expected a second socket.");

    // @ts-expect-error Test doubles implement the socket methods the object uses.
    visitors.webSocketClose(closing, 1000, "done");

    expect(first.sent.at(-1)).toBe(JSON.stringify({ count: 1 }));
    expect(
      second.sent.filter((message) => message === JSON.stringify({ count: 1 })),
    ).toEqual([]);
  });

  it("does not count sockets that remain in getWebSockets after close", (): void => {
    const { visitors, ctx } = createObject();
    const first = join(visitors, ctx, "tab-a");
    join(visitors, ctx, "tab-b");
    const closing = ctx.sockets[1];
    if (closing === undefined) throw new Error("Expected a second socket.");

    // @ts-expect-error Test doubles implement the socket methods the object uses.
    visitors.webSocketClose(closing, 1000, "done");
    closing.readyState = 2;
    expect(ctx.getWebSockets()).toHaveLength(2);

    const third = join(visitors, ctx, "tab-c");

    expect(first.sent.at(-1)).toBe(JSON.stringify({ count: 2 }));
    expect(third.sent).toEqual([JSON.stringify({ count: 2 })]);
  });

  it("closes a socket that errors and does not count it later", (): void => {
    const { visitors, ctx } = createObject();
    const first = join(visitors, ctx, "tab-a");
    join(visitors, ctx, "tab-b");
    const failing = ctx.sockets[1];
    if (failing === undefined) throw new Error("Expected a second socket.");

    // @ts-expect-error Test doubles implement the socket methods the object uses.
    visitors.webSocketError(failing);
    expect(failing.readyState).toBe(3);

    const third = join(visitors, ctx, "tab-c");

    expect(first.sent.at(-1)).toBe(JSON.stringify({ count: 2 }));
    expect(third.sent).toEqual([JSON.stringify({ count: 2 })]);
  });

  it("drops sockets that never completed a close and never pinged", (): void => {
    const { visitors, ctx } = createObject();
    const first = join(visitors, ctx, "tab-a");
    const stale = join(visitors, ctx, "tab-b");
    const staleServer = ctx.sockets[1];
    if (staleServer === undefined) throw new Error("Expected a second socket.");

    staleServer.attachment = null;
    const staleSent = stale.sent.length;

    const third = join(visitors, ctx, "tab-c");

    expect(staleServer.readyState).toBe(3);
    expect(stale.sent).toHaveLength(staleSent);
    expect(first.sent.at(-1)).toBe(JSON.stringify({ count: 2 }));
    expect(third.sent).toEqual([JSON.stringify({ count: 2 })]);
  });
});

describe("live-visitors worker", (): void => {
  it("does not expose a public fetch route", (): void => {
    const response = worker.fetch();
    expect(response).toBeInstanceOf(Response);
    expect(response.status).toBe(404);
  });
});

it("rejects missing and foreign origins before accepting a socket", () => {
  const { visitors, ctx } = createObject();
  for (const origin of ["", "https://other.example"]) {
    const headers = new Headers();
    if (origin) headers.set("origin", origin);
    expect(
      visitors.fetch(new Request("https://foundly.cc", { headers })).status,
    ).toBe(403);
  }
  expect(ctx.sockets).toHaveLength(0);
});

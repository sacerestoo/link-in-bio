import {
  liveVisitorsSessionId,
  liveVisitorsSocketUrl,
  parseLiveVisitorCount,
  useLiveVisitorCount,
} from "@/features/live-visitors/hooks/use-live-visitor-count";
import { LIVE_VISITORS_WS_PATH } from "@/features/live-visitors/ws-path";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

type Listener = (event?: Event | MessageEvent) => void;

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  readonly url: string;
  readonly listeners = new Map<string, Listener[]>();
  readyState = FakeWebSocket.CONNECTING;
  closed = false;
  sent: string[] = [];

  constructor(url: string) {
    this.url = url;
    FakeWebSocket.instances.push(this);
  }

  addEventListener(type: string, onListener: Listener): void {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(onListener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, onListener: Listener): void {
    const listeners = this.listeners.get(type);
    if (listeners === undefined) return;
    this.listeners.set(
      type,
      listeners.filter((candidate) => candidate !== onListener),
    );
  }

  close(): void {
    this.closed = true;
    this.readyState = FakeWebSocket.CLOSED;
  }

  send(data: string): void {
    this.sent.push(data);
  }

  emit(type: string, event?: Event | MessageEvent): void {
    for (const listener of this.listeners.get(type) ?? []) listener(event);
  }
}

describe("parseLiveVisitorCount", (): void => {
  it("reads a non-negative integer count from a JSON message", (): void => {
    expect(parseLiveVisitorCount(JSON.stringify({ count: 2 }))).toBe(2);
    expect(parseLiveVisitorCount(JSON.stringify({ count: 0 }))).toBe(0);
  });

  it("ignores malformed or negative payloads", (): void => {
    expect(parseLiveVisitorCount("nope")).toBeUndefined();
    expect(
      parseLiveVisitorCount(JSON.stringify({ count: -1 })),
    ).toBeUndefined();
    expect(
      parseLiveVisitorCount(JSON.stringify({ count: 1.5 })),
    ).toBeUndefined();
  });
});

describe("liveVisitorsSocketUrl", (): void => {
  it("builds a same-origin WebSocket URL for the live-visitors route", (): void => {
    expect(liveVisitorsSocketUrl()).toBe(
      `ws://${window.location.host}${LIVE_VISITORS_WS_PATH}`,
    );
  });
});

describe("useLiveVisitorCount", (): void => {
  const originalWebSocket = globalThis.WebSocket;

  beforeEach((): void => {
    FakeWebSocket.instances = [];
    Object.defineProperty(globalThis, "WebSocket", {
      configurable: true,
      writable: true,
      value: FakeWebSocket,
    });
  });

  afterEach((): void => {
    cleanup();
    Object.defineProperty(globalThis, "WebSocket", {
      configurable: true,
      writable: true,
      value: originalWebSocket,
    });
  });

  it("stays unset until the first count arrives, then updates", async (): Promise<void> => {
    const { result } = renderHook(() => useLiveVisitorCount());
    expect(result.current).toBeUndefined();
    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(FakeWebSocket.instances[0]?.url).toBe(liveVisitorsSocketUrl());

    FakeWebSocket.instances[0]?.emit(
      "message",
      new MessageEvent("message", { data: JSON.stringify({ count: 2 }) }),
    );
    await waitFor(() => {
      expect(result.current).toBe(2);
    });
  });

  it("clears the count on a connection error and closes the socket", async (): Promise<void> => {
    const { result } = renderHook(() => useLiveVisitorCount());
    FakeWebSocket.instances[0]?.emit(
      "message",
      new MessageEvent("message", { data: JSON.stringify({ count: 2 }) }),
    );
    await waitFor(() => {
      expect(result.current).toBe(2);
    });

    FakeWebSocket.instances[0]?.emit("error", new Event("error"));
    await waitFor(() => {
      expect(result.current).toBeUndefined();
    });
    expect(FakeWebSocket.instances[0]?.closed).toBe(true);
  });

  it("closes the socket when the hook unmounts", (): void => {
    const { unmount } = renderHook(() => useLiveVisitorCount());
    unmount();
    expect(FakeWebSocket.instances[0]?.closed).toBe(true);
  });

  it("closes the socket on pagehide so a tab close completes the handshake", (): void => {
    renderHook(() => useLiveVisitorCount());
    expect(FakeWebSocket.instances[0]?.closed).toBe(false);
    window.dispatchEvent(new Event("pagehide"));
    expect(FakeWebSocket.instances[0]?.closed).toBe(true);
  });

  it("closes the socket on beforeunload", (): void => {
    renderHook(() => useLiveVisitorCount());
    window.dispatchEvent(new Event("beforeunload"));
    expect(FakeWebSocket.instances[0]?.closed).toBe(true);
  });

  it("sends a session hello and a ping once the socket opens", (): void => {
    const session = liveVisitorsSessionId();
    renderHook(() => useLiveVisitorCount());
    const socket = FakeWebSocket.instances[0];
    if (socket === undefined) throw new Error("Expected a socket.");
    socket.readyState = FakeWebSocket.OPEN;
    socket.emit("open");
    expect(socket.sent).toEqual([
      JSON.stringify({ type: "hello", session }),
      "ping",
    ]);
  });
});

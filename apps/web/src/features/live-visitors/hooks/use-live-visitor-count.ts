import { LIVE_VISITORS_WS_PATH } from "@/features/live-visitors/ws-path";
import { useEffect, useState } from "react";

const pingIntervalMs = 10_000;
const sessionStorageKey = "grabbin.live-visitors.session";

export const parseLiveVisitorCount = (data: unknown): number | undefined => {
  if (typeof data !== "string") return undefined;

  try {
    const parsed: unknown = JSON.parse(data);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "count" in parsed &&
      typeof parsed.count === "number" &&
      Number.isInteger(parsed.count) &&
      parsed.count >= 0
    ) {
      return parsed.count;
    }
  } catch {
    return undefined;
  }

  return undefined;
};

export const liveVisitorsSocketUrl = (): string => {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}${LIVE_VISITORS_WS_PATH}`;
};

export const liveVisitorsSessionId = (): string => {
  const existing = sessionStorage.getItem(sessionStorageKey);
  if (existing !== null && existing !== "") return existing;
  const id = crypto.randomUUID();
  sessionStorage.setItem(sessionStorageKey, id);
  return id;
};

export const useLiveVisitorCount = (): number | undefined => {
  const [count, setCount] = useState<number | undefined>();

  useEffect(() => {
    const socket = new WebSocket(liveVisitorsSocketUrl());
    let pingTimer: number | undefined;

    const closeSocket = (): void => {
      if (pingTimer !== undefined) {
        window.clearInterval(pingTimer);
        pingTimer = undefined;
      }
      if (socket.readyState === WebSocket.CONNECTING) {
        socket.addEventListener("open", () => {
          socket.close(1000);
        });
      }
      if (
        socket.readyState === WebSocket.CONNECTING ||
        socket.readyState === WebSocket.OPEN
      ) {
        socket.close(1000);
      }
    };

    const startPinging = (): void => {
      if (socket.readyState !== WebSocket.OPEN) return;
      socket.send(
        JSON.stringify({ type: "hello", session: liveVisitorsSessionId() }),
      );
      socket.send("ping");
      pingTimer = window.setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) socket.send("ping");
      }, pingIntervalMs);
    };

    const onMessage = (event: MessageEvent): void => {
      const next = parseLiveVisitorCount(event.data);
      if (next !== undefined) setCount(next);
    };
    const onError = (): void => {
      setCount(undefined);
      closeSocket();
    };

    socket.addEventListener("open", startPinging);
    socket.addEventListener("message", onMessage);
    socket.addEventListener("error", onError);
    window.addEventListener("pagehide", closeSocket);
    window.addEventListener("beforeunload", closeSocket);
    return () => {
      socket.removeEventListener("open", startPinging);
      socket.removeEventListener("message", onMessage);
      socket.removeEventListener("error", onError);
      window.removeEventListener("pagehide", closeSocket);
      window.removeEventListener("beforeunload", closeSocket);
      closeSocket();
    };
  }, []);

  return count;
};

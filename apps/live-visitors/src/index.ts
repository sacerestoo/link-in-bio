import { DurableObject } from "cloudflare:workers";

export const LIVE_VISITORS_PING = "ping";
export const LIVE_VISITORS_PONG = "pong";

const closableCodes = new Set([1004, 1005, 1006, 1015]);
const staleAfterMs = 30_000;

function closeSocket(socket: WebSocket, code: number, reason: string): void {
  if (code >= 1000 && code < 5000 && !closableCodes.has(code)) {
    socket.close(code, reason);
    return;
  }
  socket.close();
}

type SocketAttachment = { connectedAt?: number; session?: string };

function readHelloSession(data: unknown): string | undefined {
  if (typeof data !== "string" || data === LIVE_VISITORS_PING) return undefined;

  try {
    const parsed: unknown = JSON.parse(data);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "type" in parsed &&
      parsed.type === "hello" &&
      "session" in parsed &&
      typeof parsed.session === "string" &&
      parsed.session.trim() !== ""
    ) {
      return parsed.session;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function isSocketAttachment(value: unknown): value is SocketAttachment {
  if (value === null || typeof value !== "object") return false;
  if (!("connectedAt" in value) && !("session" in value)) {
    return true;
  }
  if (
    "connectedAt" in value &&
    value.connectedAt !== undefined &&
    typeof value.connectedAt !== "number"
  ) {
    return false;
  }
  if (
    "session" in value &&
    value.session !== undefined &&
    typeof value.session !== "string"
  ) {
    return false;
  }
  return true;
}

function attachmentOf(socket: WebSocket): SocketAttachment | null {
  const value: unknown = socket.deserializeAttachment();
  return isSocketAttachment(value) ? value : null;
}

function lastSeenAt(
  ctx: DurableObjectState,
  socket: WebSocket,
): number | undefined {
  const autoResponseAt = ctx.getWebSocketAutoResponseTimestamp(socket);
  if (autoResponseAt !== null) return autoResponseAt.getTime();
  return attachmentOf(socket)?.connectedAt;
}

export class LiveVisitors extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair(LIVE_VISITORS_PING, LIVE_VISITORS_PONG),
    );
  }

  fetch(request: Request): Response {
    if (request.headers.get("Origin") !== new URL(request.url).origin)
      return new Response(null, { status: 403 });
    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ connectedAt: Date.now() });
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): void {
    const text =
      typeof message === "string" ? message : new TextDecoder().decode(message);
    const session = readHelloSession(text);
    if (session === undefined) return;

    for (const other of this.ctx.getWebSockets()) {
      if (other !== socket && attachmentOf(other)?.session === session) {
        closeSocket(other, 1000, "replaced");
      }
    }
    socket.serializeAttachment({
      connectedAt: attachmentOf(socket)?.connectedAt ?? Date.now(),
      session,
    });
    this.broadcast();
  }

  webSocketClose(socket: WebSocket, code: number, reason: string): void {
    closeSocket(socket, code, reason);
    this.broadcast(socket);
  }

  webSocketError(socket: WebSocket): void {
    closeSocket(socket, 1006, "");
    this.broadcast(socket);
  }

  private liveSockets(except?: WebSocket): WebSocket[] {
    const now = Date.now();
    const live: WebSocket[] = [];
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === except) continue;
      if (socket.readyState !== WebSocket.OPEN) {
        closeSocket(socket, 1000, "");
        continue;
      }
      const lastSeen = lastSeenAt(this.ctx, socket);
      const session = attachmentOf(socket)?.session;
      if (
        session === undefined ||
        lastSeen === undefined ||
        now - lastSeen > staleAfterMs
      ) {
        if (lastSeen === undefined || now - lastSeen > staleAfterMs) {
          closeSocket(socket, 1000, "stale");
        }
        continue;
      }
      live.push(socket);
    }
    return live;
  }

  private broadcast(except?: WebSocket): void {
    const sockets = this.liveSockets(except);
    const message = JSON.stringify({ count: sockets.length });
    for (const socket of sockets) {
      try {
        socket.send(message);
      } catch {
        closeSocket(socket, 1011, "");
      }
    }
  }
}

export default {
  fetch(): Response {
    return new Response("Not found", { status: 404 });
  },
};

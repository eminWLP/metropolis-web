import type { Server } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import { MAX_NETWORK_PACKET_BYTES } from "./protocol";

export interface WebSocketTransportOptions {
  readonly allowedOrigins: ReadonlySet<string>;
  readonly allowSameOrigin?: boolean;
  readonly maxConnections: number;
  readonly onConnection: (socket: WebSocket) => void;
}

/** Upgrade isteklerini küçük, açık allowlist ve bağlantı sınırında tutar. */
export function attachWebSocketTransport(server: Server, options: WebSocketTransportOptions): WebSocketServer {
  const webSocketServer = new WebSocketServer({ noServer: true, maxPayload: MAX_NETWORK_PACKET_BYTES, perMessageDeflate: false, clientTracking: true });
  server.on("upgrade", (request, socket, head) => {
    const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
    const origin = request.headers.origin;
    if (pathname !== "/multiplayer" || typeof origin !== "string" || !isOriginAllowed(origin, request.headers.host, options) || webSocketServer.clients.size >= options.maxConnections) {
      socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }
    webSocketServer.handleUpgrade(request, socket, head, (client) => webSocketServer.emit("connection", client, request));
  });
  webSocketServer.on("connection", options.onConnection);
  return webSocketServer;
}

function isOriginAllowed(origin: string, host: string | undefined, options: WebSocketTransportOptions): boolean {
  if (options.allowedOrigins.has(origin)) return true;
  if (!options.allowSameOrigin || host === undefined) return false;
  try {
    const parsed = new URL(origin);
    return parsed.origin === origin && parsed.host.toLowerCase() === host.toLowerCase() &&
      (parsed.protocol === "http:" || parsed.protocol === "https:");
  } catch { return false; }
}

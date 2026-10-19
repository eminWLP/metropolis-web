import { createServer, type Server } from "node:http";
import { TICK_MS } from "../sim-api/config";
import { NETWORK_PROTOCOL_VERSION, MAX_NETWORK_PACKET_BYTES, parseClientPacket, type ServerPacket } from "./protocol";
import { RoomManager, type GameSession } from "./roomManager";
import { attachWebSocketTransport } from "./transport";
import { WebSocket } from "ws";
import { serveStaticFile } from "./staticFiles";

const MAX_ACTIVE_CONNECTIONS = 128;
const MAX_MESSAGES_PER_WINDOW = 40;
const MESSAGE_WINDOW_MS = 10_000;

export interface GameServerOptions {
  readonly host?: string;
  readonly port?: number;
  readonly seed?: number;
  readonly allowedOrigins?: readonly string[];
  readonly allowSameOrigin?: boolean;
  readonly staticRoot?: string;
  readonly maxRooms?: number;
  readonly maxConnections?: number;
  readonly autoTick?: boolean;
}

export interface GameServer {
  readonly httpServer: Server;
  readonly rooms: ReadonlyMap<string, unknown>;
  listen(): Promise<number>;
  advanceRoom(roomCode: string, ticks: number): string;
  close(): Promise<void>;
}

/** Transport ile Node host'unu sim/oda yaşam döngüsüne bağlayan composition root. */
export function createGameServer(options: GameServerOptions = {}): GameServer {
  const host = options.host ?? "127.0.0.1";
  if (!isLoopback(host) && process.env.GAME_ALLOW_REMOTE !== "true") throw new Error("Uzak arabirim için GAME_ALLOW_REMOTE=true açıkça ayarlanmalı");
  const port = options.port ?? 8787;
  const allowedOrigins = new Set(options.allowedOrigins ?? ["http://localhost:5173", "http://127.0.0.1:5173"]);
  const httpServer = createServer((request, response) => {
    if (request.method === "GET" && request.url === "/health") {
      response.writeHead(200, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
      response.end(JSON.stringify({ status: "ok", protocolVersion: NETWORK_PROTOCOL_VERSION, rooms: roomManager.rooms.size }));
      return;
    }
    if (options.staticRoot !== undefined) {
      void serveStaticFile(request, response, options.staticRoot).then((served) => {
        if (!served && !response.headersSent) {
          response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
          response.end("Bulunamadı");
        }
      }).catch(() => {
        if (!response.headersSent) response.writeHead(500).end();
      });
      return;
    }
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Bulunamadı");
  });
  const roomManager = new RoomManager({ seed: options.seed, maxRooms: options.maxRooms, send });
  const webSocketServer = attachWebSocketTransport(httpServer, {
    allowedOrigins,
    allowSameOrigin: options.allowSameOrigin,
    maxConnections: options.maxConnections ?? MAX_ACTIVE_CONNECTIONS,
    onConnection: (socket) => {
      const session: GameSession & { messageWindowStarted: number; messageCount: number } = {
        socket, outcomes: new Map(), room: null, member: null,
        messageWindowStarted: Date.now(), messageCount: 0
      };
      socket.on("message", (data, isBinary) => handleMessage(session, data, isBinary));
      socket.on("error", () => undefined);
      socket.on("close", () => roomManager.disconnect(session));
    }
  });
  const timer = options.autoTick === false ? null : setInterval(() => roomManager.tickRooms(), TICK_MS);

  function handleMessage(session: GameSession & { messageWindowStarted: number; messageCount: number }, data: Buffer | ArrayBuffer | Buffer[], isBinary: boolean): void {
    if (isBinary) return closePolicy(session.socket);
    const text = Array.isArray(data) ? Buffer.concat(data).toString("utf8") : Buffer.isBuffer(data) ? data.toString("utf8") : Buffer.from(data).toString("utf8");
    if (Buffer.byteLength(text, "utf8") > MAX_NETWORK_PACKET_BYTES || !consumeMessageBudget(session)) return closePolicy(session.socket);
    const parsed = parseClientPacket(text);
    if (parsed.packet === null) {
      send(session, { type: "protocol.error", requestId: parsed.requestId, code: parsed.error ?? "invalid_packet" });
      return;
    }
    roomManager.handle(session, parsed.packet);
  }

  function consumeMessageBudget(session: GameSession & { messageWindowStarted: number; messageCount: number }): boolean {
    const now = Date.now();
    if (now - session.messageWindowStarted >= MESSAGE_WINDOW_MS) {
      session.messageWindowStarted = now;
      session.messageCount = 0;
    }
    session.messageCount += 1;
    return session.messageCount <= MAX_MESSAGES_PER_WINDOW;
  }

  function send(session: GameSession, packet: ServerPacket): void {
    if (session.socket.readyState === WebSocket.OPEN) session.socket.send(JSON.stringify(packet));
  }

  function closePolicy(socket: WebSocket): void {
    socket.close(1008, "Politika ihlali");
  }

  function listen(): Promise<number> {
    return new Promise((resolve, reject) => {
      httpServer.once("error", reject);
      httpServer.listen(port, host, () => {
        httpServer.off("error", reject);
        const address = httpServer.address();
        if (address === null || typeof address === "string") return reject(new Error("Sunucu adresi okunamadı"));
        resolve(address.port);
      });
    });
  }

  function close(): Promise<void> {
    if (timer !== null) clearInterval(timer);
    for (const socket of webSocketServer.clients) socket.terminate();
    return new Promise((resolve) => webSocketServer.close(() => {
      if (!httpServer.listening) return resolve();
      httpServer.close(() => resolve());
    }));
  }

  return { httpServer, rooms: roomManager.rooms, listen, advanceRoom: (code, ticks) => roomManager.advanceRoom(code, ticks), close };
}

function isLoopback(hostname: string): boolean {
  return hostname === "127.0.0.1" || hostname === "::1" || hostname === "localhost";
}

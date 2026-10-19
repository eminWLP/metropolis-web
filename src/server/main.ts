import { createGameServer } from "./gameServer";
import { resolve } from "node:path";

const host = process.env.GAME_HOST ?? "127.0.0.1";
const port = Number(process.env.GAME_PORT ?? process.env.PORT ?? 8787);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("GAME_PORT 0..65535 aralığında olmalı");
if (!isLoopback(host) && process.env.GAME_ALLOW_REMOTE !== "true") {
  throw new Error("Uzak arabirim için GAME_ALLOW_REMOTE=true açıkça ayarlanmalı");
}
const allowedOrigins = (process.env.GAME_ALLOWED_ORIGINS ?? "http://localhost:5173,http://127.0.0.1:5173")
  .split(",").map((origin) => origin.trim()).filter(Boolean);
const gameServer = createGameServer({
  host, port, allowedOrigins,
  allowSameOrigin: process.env.GAME_SAME_ORIGIN === "true",
  staticRoot: process.env.GAME_STATIC_ROOT === undefined ? undefined : resolve(process.env.GAME_STATIC_ROOT)
});
const actualPort = await gameServer.listen();
process.stdout.write(`Oyun sunucusu ${host}:${actualPort} adresinde hazır\n`);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => { void gameServer.close().then(() => process.exit(0)); });
}

function isLoopback(hostname: string): boolean {
  return hostname === "127.0.0.1" || hostname === "::1" || hostname === "localhost";
}

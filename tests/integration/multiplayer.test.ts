import { afterEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGameServer } from "../../src/server/gameServer";
import type { ServerPacket } from "../../src/server/protocol";
import { MAP_TILES } from "../../src/sim-api/config";

const ORIGIN = "http://localhost:5173";
const hosts: ReturnType<typeof createGameServer>[] = [];
const clients: WebSocket[] = [];

afterEach(async () => {
  await Promise.all(clients.splice(0).map(closeClient));
  await Promise.all(hosts.splice(0).map((host) => host.close()));
});

describe("server-authority multiplayer prototype", () => {
  it("iki ayrı WebSocket istemcisinde aynı oda ve otoriter komut sırasını paylaşır", async () => {
    const host = createGameServer({ port: 0, autoTick: false, seed: 42 });
    hosts.push(host);
    const port = await host.listen();
    const first = await connect(port);
    const second = await connect(port);

    const pong = waitFor(first, "session.pong");
    first.send(JSON.stringify({ type: "session.ping", requestId: "keepalive-1" }));
    expect(await pong).toMatchObject({ requestId: "keepalive-1" });

    const firstJoin = waitFor(first, "room.joined");
    first.send(JSON.stringify({ type: "room.create", requestId: "create-1" }));
    const created = await firstJoin;
    expect(created.protocolVersion).toBe(1);
    expect(JSON.parse(created.state).seed).toBe(42);

    const peerJoined = waitFor(first, "room.peer");
    const secondJoin = waitFor(second, "room.joined");
    second.send(JSON.stringify({ type: "room.join", requestId: "join-1", roomCode: created.roomCode }));
    const joined = await secondJoin;
    expect(await peerJoined).toMatchObject({ state: "joined" });
    expect(joined.hash).toBe(created.hash);

    const firstAccepted = waitFor(first, "command.accepted");
    const secondAccepted = waitFor(second, "command.accepted");
    const result = waitFor(first, "command.result");
    first.send(JSON.stringify({
      type: "command.submit",
      requestId: "build-road-1",
      command: { id: "client-controlled", tick: 900000, type: "BUILD_ROAD", payload: { cells: [0], kind: 1 } }
    }));
    const accepted = await firstAccepted;
    expect(await secondAccepted).toEqual(accepted);
    expect(await result).toMatchObject({ accepted: true, sequence: 1 });
    expect(accepted.command).toMatchObject({ id: "net-1", tick: 0, type: "BUILD_ROAD" });

    const firstClock = waitFor(first, "room.clock");
    const secondClock = waitFor(second, "room.clock");
    const finalHash = host.advanceRoom(created.roomCode, 1);
    expect(await firstClock).toMatchObject({ tick: 1, sequence: 1, hash: finalHash });
    expect(await secondClock).toMatchObject({ tick: 1, sequence: 1, hash: finalHash });

    const peerDisconnected = waitFor(first, "room.peer");
    await closeClient(second);
    expect(await peerDisconnected).toMatchObject({ state: "disconnected" });
  });

  it("kısa süreli kopmadan token ile döner ve güncel snapshot alır", async () => {
    const host = createGameServer({ port: 0, autoTick: false, seed: 17 });
    hosts.push(host);
    const port = await host.listen();
    const original = await connect(port);
    const createPromise = waitFor(original, "room.joined");
    original.send(JSON.stringify({ type: "room.create", requestId: "create" }));
    const created = await createPromise;
    host.advanceRoom(created.roomCode, 3);
    await closeClient(original);

    const resumedSocket = await connect(port);
    const resumePromise = waitFor(resumedSocket, "room.joined");
    resumedSocket.send(JSON.stringify({ type: "room.resume", requestId: "resume", roomCode: created.roomCode, resumeToken: created.resumeToken }));
    const resumed = await resumePromise;
    expect(resumed.peerId).toBe(created.peerId);
    expect(resumed.tick).toBe(3);
    expect(resumed.hash).not.toBe(created.hash);
    expect(JSON.parse(resumed.state).tick).toBe(3);
  });

  it("Origin dışı bağlantıyı reddeder ve sağlık uç noktası sürümü bildirir", async () => {
    const host = createGameServer({ port: 0, autoTick: false });
    hosts.push(host);
    const port = await host.listen();
    const response = await fetch(`http://127.0.0.1:${port}/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "ok", protocolVersion: 1, rooms: 0 });

    const status = await rejectedOrigin(port);
    expect(status).toBe(403);
  });

  it("uzak arabirim açılışını açık opt-in olmadan engeller", () => {
    const previous = process.env.GAME_ALLOW_REMOTE;
    delete process.env.GAME_ALLOW_REMOTE;
    try {
      expect(() => createGameServer({ host: "0.0.0.0", autoTick: false })).toThrow(/GAME_ALLOW_REMOTE=true/);
    } finally {
      if (previous !== undefined) process.env.GAME_ALLOW_REMOTE = previous;
    }
  });

  it("aynı istek kimliğini yinelerse komutu ikinci kez sıraya almaz", async () => {
    const host = createGameServer({ port: 0, autoTick: false, seed: 5 });
    hosts.push(host);
    const port = await host.listen();
    const client = await connect(port);
    const joinedPromise = waitFor(client, "room.joined");
    client.send(JSON.stringify({ type: "room.create", requestId: "create" }));
    await joinedPromise;

    const acceptedOnce = waitFor(client, "command.accepted");
    const resultOnce = waitFor(client, "command.result");
    const command = JSON.stringify({ type: "command.submit", requestId: "same-id", command: { type: "BUILD_ROAD", payload: { cells: [1], kind: 1 } } });
    client.send(command);
    expect((await acceptedOnce).sequence).toBe(1);
    const firstResult = await resultOnce;

    const duplicateResult = waitFor(client, "command.result");
    client.send(command);
    expect(await duplicateResult).toEqual(firstResult);
    const nextAccepted = waitFor(client, "command.accepted");
    client.send(JSON.stringify({ type: "command.submit", requestId: "next-id", command: { type: "BUILD_ROAD", payload: { cells: [2], kind: 1 } } }));
    expect((await nextAccepted).sequence).toBe(2);
  });

  it("üçüncü üyeyi reddeder ve doğrulanmayan komut sıra numarasını tüketmez", async () => {
    const host = createGameServer({ port: 0, autoTick: false, seed: 23 });
    hosts.push(host);
    const port = await host.listen();
    const first = await connect(port);
    const second = await connect(port);
    const third = await connect(port);
    const createdPromise = waitFor(first, "room.joined");
    first.send(JSON.stringify({ type: "room.create", requestId: "create" }));
    const created = await createdPromise;
    const joinedPromise = waitFor(second, "room.joined");
    second.send(JSON.stringify({ type: "room.join", requestId: "join", roomCode: created.roomCode }));
    await joinedPromise;

    const roomError = waitFor(third, "protocol.error");
    third.send(JSON.stringify({ type: "room.join", requestId: "full", roomCode: created.roomCode }));
    expect(await roomError).toMatchObject({ code: "room_full" });

    const rejection = waitFor(first, "command.result");
    // 32×32 haritada 1024 = ilk geçersiz hücre (D-033): 999 artık geçerli sınırdadır.
    first.send(JSON.stringify({ type: "command.submit", requestId: "bad-cell", command: { type: "BUILD_ROAD", payload: { cells: [MAP_TILES * MAP_TILES], kind: 1 } } }));
    expect(await rejection).toMatchObject({ accepted: false });
    const accepted = waitFor(first, "command.accepted");
    first.send(JSON.stringify({ type: "command.submit", requestId: "good-cell", command: { type: "BUILD_ROAD", payload: { cells: [4], kind: 1 } } }));
    expect(await accepted).toMatchObject({ sequence: 1, command: { id: "net-1" } });
  });

  it("hız üçte saat güncellemesi 10 tick eşiğini atlasa da yayınlanır", async () => {
    const host = createGameServer({ port: 0, autoTick: false, seed: 31 });
    hosts.push(host);
    const client = await connect(await host.listen());
    const joinedPromise = waitFor(client, "room.joined");
    client.send(JSON.stringify({ type: "room.create", requestId: "create" }));
    const joined = await joinedPromise;
    host.advanceRoom(joined.roomCode, 9);

    const accepted = waitFor(client, "command.accepted");
    client.send(JSON.stringify({ type: "command.submit", requestId: "speed", command: { type: "SET_SPEED", payload: { speed: 3 } } }));
    await accepted;
    const clock = waitFor(client, "room.clock");
    host.advanceRoom(joined.roomCode, 3);
    expect(await clock).toMatchObject({ tick: 12 });
  });

  it("ücretsiz tek-servis dağıtımında derleme dosyalarını sunar ve gizli yolları reddeder", async () => {
    const root = await mkdtemp(join(tmpdir(), "metropolis-static-"));
    await mkdir(join(root, "assets"));
    await writeFile(join(root, "index.html"), "<title>Metropolis Web</title>");
    await writeFile(join(root, "assets", "game.js"), "export const ready = true;");
    const host = createGameServer({ port: 0, autoTick: false, staticRoot: root, allowSameOrigin: true });
    hosts.push(host);
    try {
      const port = await host.listen();
      const page = await fetch(`http://127.0.0.1:${port}/`);
      expect(page.status).toBe(200);
      expect(page.headers.get("content-type")).toContain("text/html");
      expect(await page.text()).toContain("Metropolis Web");
      const asset = await fetch(`http://127.0.0.1:${port}/assets/game.js`);
      expect(asset.headers.get("cache-control")).toContain("immutable");
      expect(await asset.text()).toContain("ready = true");
      expect((await fetch(`http://127.0.0.1:${port}/.env`)).status).toBe(404);
      const sameOriginClient = new WebSocket(`ws://127.0.0.1:${port}/multiplayer`, { origin: `http://127.0.0.1:${port}` });
      clients.push(sameOriginClient);
      await new Promise<void>((resolve, reject) => {
        sameOriginClient.once("open", resolve);
        sameOriginClient.once("error", reject);
      });
      const joined = waitFor(sameOriginClient, "room.joined");
      sameOriginClient.send(JSON.stringify({ type: "room.create", requestId: "self-origin-create" }));
      expect(await joined).toMatchObject({ protocolVersion: 1 });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

async function connect(port: number): Promise<WebSocket> {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/multiplayer`, { origin: ORIGIN });
  clients.push(socket);
  await new Promise<void>((resolve, reject) => {
    socket.once("open", resolve);
    socket.once("error", reject);
  });
  return socket;
}

function waitFor<T extends ServerPacket["type"]>(socket: WebSocket, type: T): Promise<Extract<ServerPacket, { type: T }>> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Sunucu iletisi zaman aşımına uğradı")), 2000);
    const onMessage = (data: Buffer) => {
      const packet = JSON.parse(data.toString("utf8")) as ServerPacket;
      if (packet.type === type) {
        clearTimeout(timeout);
        socket.off("message", onMessage);
        resolve(packet as Extract<ServerPacket, { type: T }>);
      } else if (packet.type === "protocol.error") {
        clearTimeout(timeout);
        socket.off("message", onMessage);
        reject(new Error(`Sunucu protokol hatası: ${packet.code}`));
      }
    };
    socket.on("message", onMessage);
  });
}

function closeClient(socket: WebSocket): Promise<void> {
  if (socket.readyState === WebSocket.CLOSED) return Promise.resolve();
  return new Promise((resolve) => {
    socket.once("close", () => resolve());
    socket.close();
  });
}

function rejectedOrigin(port: number): Promise<number | undefined> {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/multiplayer`, { origin: "https://outside.example" });
  clients.push(socket);
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Origin ret edilmedi")), 2000);
    socket.once("unexpected-response", (_request, response) => {
      clearTimeout(timeout);
      resolve(response.statusCode);
      response.resume();
    });
    socket.once("error", () => undefined);
  });
}

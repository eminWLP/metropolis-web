import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { MAX_ROAD_CELLS, MAX_ZONE_CELLS, MAP_TILES } from "../sim-api/config";
import { validateCommand } from "../core/rules";
import { canonicalSerialize, hashState } from "../sim/serialize";
import { createSimState, type SimState } from "../sim/state";
import { applyCommands, stepSim } from "../sim/step";
import { NETWORK_PROTOCOL_VERSION, MAX_ROOM_PLAYERS, RESUME_WINDOW_MS, type ClientPacket, type ServerPacket } from "./protocol";
import { WebSocket } from "ws";

const MAX_DEDUPLICATED_REQUESTS = 128;
const MAX_ACTIVE_ROOMS = 64;

export interface RoomMember {
  readonly peerId: string;
  readonly tokenHash: Buffer;
  session: GameSession | null;
  disconnectedAt: number | null;
}

export interface Room {
  readonly code: string;
  readonly state: SimState;
  readonly members: Map<string, RoomMember>;
  sequence: number;
}

export interface GameSession {
  readonly socket: WebSocket;
  readonly outcomes: Map<string, ServerPacket>;
  room: Room | null;
  member: RoomMember | null;
}

export interface RoomManagerOptions {
  readonly seed?: number;
  readonly maxRooms?: number;
  readonly send: (session: GameSession, packet: ServerPacket) => void;
}

/** Sim otoritesini ve oda/üyelik ömrünü transport olaylarından ayırır. */
export class RoomManager {
  readonly rooms = new Map<string, Room>();
  private readonly maxRooms: number;

  constructor(private readonly options: RoomManagerOptions) {
    this.maxRooms = options.maxRooms ?? MAX_ACTIVE_ROOMS;
  }

  handle(session: GameSession, packet: ClientPacket): void {
    switch (packet.type) {
      case "room.create": return this.createRoom(session, packet);
      case "room.join": return this.joinRoom(session, packet);
      case "room.resume": return this.resumeRoom(session, packet);
      case "room.leave": return this.leaveRoom(session, packet);
      case "session.ping": return this.options.send(session, { type: "session.pong", requestId: packet.requestId });
      case "command.submit": return this.submitCommand(session, packet);
    }
  }

  disconnect(session: GameSession): void {
    const { room, member } = session;
    if (room !== null && member !== null && member.session === session) {
      member.session = null;
      member.disconnectedAt = Date.now();
      this.broadcast(room, { type: "room.peer", peerId: member.peerId, state: "disconnected" }, member.peerId);
    }
    session.room = null;
    session.member = null;
  }

  tickRooms(): void {
    this.expireMembers();
    for (const room of this.rooms.values()) {
      if (room.state.speed === 0) continue;
      const previousTick = room.state.tick;
      stepSim(room.state, room.state.speed);
      if (Math.floor(room.state.tick / 10) > Math.floor(previousTick / 10)) this.broadcast(room, {
        type: "room.clock", tick: room.state.tick, sequence: room.sequence, hash: hashState(room.state)
      });
    }
  }

  advanceRoom(roomCode: string, ticks: number): string {
    const room = this.rooms.get(roomCode);
    if (room === undefined) throw new Error("Oda bulunamadı");
    if (!Number.isInteger(ticks) || ticks < 1 || ticks > 120) throw new Error("Adım sayısı 1..120 aralığında olmalı");
    stepSim(room.state, ticks);
    const hash = hashState(room.state);
    this.broadcast(room, { type: "room.clock", tick: room.state.tick, sequence: room.sequence, hash });
    return hash;
  }

  private createRoom(session: GameSession, packet: Extract<ClientPacket, { type: "room.create" }>): void {
    if (session.room !== null) return this.sendError(session, packet.requestId, "already_in_room");
    this.expireMembers();
    if (this.rooms.size >= this.maxRooms) return this.sendError(session, packet.requestId, "room_limit");
    const code = randomBytes(12).toString("base64url");
    const seed = this.options.seed ?? randomBytes(4).readUInt32BE(0);
    const room: Room = { code, state: createSimState(seed, MAP_TILES), members: new Map(), sequence: 0 };
    this.rooms.set(code, room);
    this.attachMember(session, room, packet.requestId);
  }

  private joinRoom(session: GameSession, packet: Extract<ClientPacket, { type: "room.join" }>): void {
    if (session.room !== null) return this.sendError(session, packet.requestId, "already_in_room");
    const room = this.rooms.get(packet.roomCode);
    if (room === undefined) return this.sendError(session, packet.requestId, "room_not_found");
    this.expireRoomMembers(room);
    if (room.members.size >= MAX_ROOM_PLAYERS) return this.sendError(session, packet.requestId, "room_full");
    this.attachMember(session, room, packet.requestId);
  }

  private resumeRoom(session: GameSession, packet: Extract<ClientPacket, { type: "room.resume" }>): void {
    if (session.room !== null) return this.sendError(session, packet.requestId, "already_in_room");
    const room = this.rooms.get(packet.roomCode);
    if (room === undefined) return this.sendError(session, packet.requestId, "room_not_found");
    this.expireRoomMembers(room);
    const tokenHash = hashToken(packet.resumeToken);
    const member = [...room.members.values()].find((candidate) => timingSafeEqual(candidate.tokenHash, tokenHash));
    if (member === undefined || member.session !== null || member.disconnectedAt === null) return this.sendError(session, packet.requestId, "resume_denied");
    if (Date.now() - member.disconnectedAt > RESUME_WINDOW_MS) {
      room.members.delete(member.peerId);
      return this.sendError(session, packet.requestId, "resume_expired");
    }
    this.attachExistingMember(session, room, member, packet.requestId, packet.resumeToken);
  }

  private attachMember(session: GameSession, room: Room, requestId: string): void {
    const resumeToken = randomBytes(32).toString("base64url");
    const member: RoomMember = { peerId: randomBytes(12).toString("base64url"), tokenHash: hashToken(resumeToken), session: null, disconnectedAt: null };
    room.members.set(member.peerId, member);
    this.attachExistingMember(session, room, member, requestId, resumeToken);
  }

  private attachExistingMember(session: GameSession, room: Room, member: RoomMember, requestId: string, resumeToken: string): void {
    member.session = session;
    member.disconnectedAt = null;
    session.room = room;
    session.member = member;
    this.options.send(session, {
      type: "room.joined", requestId, roomCode: room.code, peerId: member.peerId, resumeToken,
      protocolVersion: NETWORK_PROTOCOL_VERSION, tick: room.state.tick, sequence: room.sequence,
      hash: hashState(room.state), state: canonicalSerialize(room.state)
    });
    for (const peer of room.members.values()) {
      if (peer === member) continue;
      this.options.send(session, { type: "room.peer", peerId: peer.peerId, state: peer.session === null ? "disconnected" : "joined" });
      if (peer.session !== null) this.options.send(peer.session, { type: "room.peer", peerId: member.peerId, state: "joined" });
    }
  }

  private submitCommand(session: GameSession, packet: Extract<ClientPacket, { type: "command.submit" }>): void {
    const { room, member } = session;
    if (room === null || member === null || member.session !== session) return this.sendError(session, packet.requestId, "not_in_room");
    const cached = session.outcomes.get(packet.requestId);
    if (cached !== undefined) return this.options.send(session, cached);
    const input = packet.command as Record<string, unknown>;
    const command = { id: `net-${room.sequence + 1}`, tick: room.state.tick, type: input.type, payload: input.payload };
    const validation = validateCommand(command, { cellCount: room.state.tiles * room.state.tiles, maxRoadCells: MAX_ROAD_CELLS, maxZoneCells: MAX_ZONE_CELLS });
    if (!validation.ok) return this.rememberOutcome(session, packet.requestId, {
      type: "command.result", requestId: packet.requestId, accepted: false, code: validation.code, detail: validation.detail
    });
    const result = applyCommands(room.state, [validation.command]);
    const rejection = result.rejections[0];
    if (result.accepted !== 1 || rejection !== undefined) return this.rememberOutcome(session, packet.requestId, {
      type: "command.result", requestId: packet.requestId, accepted: false,
      code: rejection?.code ?? "command_rejected", detail: rejection?.detail ?? "komut kabul edilmedi"
    });
    room.sequence += 1;
    const hash = hashState(room.state);
    this.broadcast(room, { type: "command.accepted", sequence: room.sequence, command: validation.command, hash });
    this.rememberOutcome(session, packet.requestId, { type: "command.result", requestId: packet.requestId, accepted: true, sequence: room.sequence, hash });
  }

  private leaveRoom(session: GameSession, packet: Extract<ClientPacket, { type: "room.leave" }>): void {
    const { room, member } = session;
    if (room !== null && member !== null) {
      this.broadcast(room, { type: "room.peer", peerId: member.peerId, state: "left" }, member.peerId);
      room.members.delete(member.peerId);
      session.room = null;
      session.member = null;
      this.deleteWhenEmpty(room);
    }
    this.options.send(session, { type: "room.left", requestId: packet.requestId });
  }

  private expireRoomMembers(room: Room): void {
    for (const [peerId, member] of room.members) {
      if (member.session === null && member.disconnectedAt !== null && Date.now() - member.disconnectedAt > RESUME_WINDOW_MS) {
        this.broadcast(room, { type: "room.peer", peerId, state: "left" }, peerId);
        room.members.delete(peerId);
      }
    }
    this.deleteWhenEmpty(room);
  }

  private expireMembers(): void {
    for (const room of this.rooms.values()) this.expireRoomMembers(room);
  }

  private deleteWhenEmpty(room: Room): void {
    if (room.members.size === 0) this.rooms.delete(room.code);
  }

  private rememberOutcome(session: GameSession, requestId: string, packet: ServerPacket): void {
    session.outcomes.set(requestId, packet);
    while (session.outcomes.size > MAX_DEDUPLICATED_REQUESTS) session.outcomes.delete(session.outcomes.keys().next().value!);
    this.options.send(session, packet);
  }

  private broadcast(room: Room, packet: ServerPacket, exceptPeerId?: string): void {
    for (const member of room.members.values()) {
      if (member.peerId !== exceptPeerId && member.session !== null) this.options.send(member.session, packet);
    }
  }

  private sendError(session: GameSession, requestId: string, code: string): void {
    this.options.send(session, { type: "protocol.error", requestId, code });
  }
}

function hashToken(token: string): Buffer {
  return createHash("sha256").update(token).digest();
}

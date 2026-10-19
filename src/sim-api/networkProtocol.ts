export const NETWORK_PROTOCOL_VERSION = 1;
export const MAX_NETWORK_PACKET_BYTES = 8192;
export const MAX_ROOM_PLAYERS = 2;
export const RESUME_WINDOW_MS = 60_000;

export interface MultiplayerStatus {
  readonly state: "disconnected" | "connecting" | "connected" | "in-room";
  readonly roomCode: string;
  readonly message: string;
}

export type ClientPacket =
  | { readonly type: "room.create"; readonly requestId: string }
  | { readonly type: "room.join"; readonly requestId: string; readonly roomCode: string }
  | { readonly type: "room.resume"; readonly requestId: string; readonly roomCode: string; readonly resumeToken: string }
  | { readonly type: "room.leave"; readonly requestId: string }
  | { readonly type: "session.ping"; readonly requestId: string }
  | { readonly type: "command.submit"; readonly requestId: string; readonly command: unknown };

export type ServerPacket =
  | { readonly type: "room.joined"; readonly requestId: string; readonly roomCode: string; readonly peerId: string; readonly resumeToken: string; readonly protocolVersion: number; readonly tick: number; readonly sequence: number; readonly hash: string; readonly state: string }
  | { readonly type: "command.result"; readonly requestId: string; readonly accepted: boolean; readonly sequence?: number; readonly hash?: string; readonly code?: string; readonly detail?: string }
  | { readonly type: "command.accepted"; readonly sequence: number; readonly command: { readonly id: string; readonly tick: number; readonly type: string; readonly payload: unknown }; readonly hash: string }
  | { readonly type: "room.clock"; readonly tick: number; readonly sequence: number; readonly hash: string }
  | { readonly type: "room.peer"; readonly peerId: string; readonly state: "joined" | "disconnected" | "left" }
  | { readonly type: "room.left"; readonly requestId: string }
  | { readonly type: "session.pong"; readonly requestId: string }
  | { readonly type: "protocol.error"; readonly requestId?: string; readonly code: string };

export interface ParsedPacket {
  readonly packet: ClientPacket | null;
  readonly requestId?: string;
  readonly error?: string;
}

export function parseClientPacket(text: string): ParsedPacket {
  let value: unknown;
  try { value = JSON.parse(text) as unknown; } catch { return { packet: null, error: "invalid_json" }; }
  if (!isRecord(value) || typeof value.type !== "string" || typeof value.requestId !== "string" || value.requestId.length < 1 || value.requestId.length > 64) {
    return { packet: null, error: "invalid_shape" };
  }
  const requestId = value.requestId;
  switch (value.type) {
    case "room.create":
    case "room.leave":
    case "session.ping":
      return { packet: { type: value.type, requestId } };
    case "room.join":
      return typeof value.roomCode === "string" && value.roomCode.length <= 32
        ? { packet: { type: "room.join", requestId, roomCode: value.roomCode } }
        : { packet: null, requestId, error: "invalid_room_code" };
    case "room.resume":
      return typeof value.roomCode === "string" && value.roomCode.length <= 32 && typeof value.resumeToken === "string" && value.resumeToken.length <= 128
        ? { packet: { type: "room.resume", requestId, roomCode: value.roomCode, resumeToken: value.resumeToken } }
        : { packet: null, requestId, error: "invalid_resume_request" };
    case "command.submit":
      return isRecord(value.command)
        ? { packet: { type: "command.submit", requestId, command: value.command } }
        : { packet: null, requestId, error: "invalid_command" };
    default:
      return { packet: null, requestId, error: "unknown_message" };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

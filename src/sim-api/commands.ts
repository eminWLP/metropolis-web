/**
 * Komut şeması (M3) — INTERFACES.md §2'nin kod karşılığı.
 * Komut serileştirilebilir; sim otoriter doğrular (D-006), UI yalnız üretir.
 * Yol hücresi = satır-majör indeks (x + y * tiles); hücre kümesi komutla taşınır,
 * çizim şekli (düz/serbest sürükleme) UI sorumluluğudur.
 */

import type { SpeedSetting } from "./config";

export const COMMAND_SET_SPEED = "SET_SPEED" as const;
export const COMMAND_BUILD_ROAD = "BUILD_ROAD" as const;
export const COMMAND_REMOVE_ROAD = "REMOVE_ROAD" as const;

export type CommandName =
  | typeof COMMAND_SET_SPEED
  | typeof COMMAND_BUILD_ROAD
  | typeof COMMAND_REMOVE_ROAD;

/** Yol türü kodlaması; snapshot'taki roads dizisi ile aynı (0 boş, 1 sokak, 2 cadde). */
export const ROAD_NONE = 0 as const;
export const ROAD_STREET = 1 as const;
export const ROAD_BOULEVARD = 2 as const;
export type RoadKind = typeof ROAD_STREET | typeof ROAD_BOULEVARD;

export interface SetSpeedPayload {
  readonly speed: SpeedSetting;
}

export interface BuildRoadPayload {
  readonly cells: readonly number[];
  readonly kind: RoadKind;
}

export interface RemoveRoadPayload {
  readonly cells: readonly number[];
}

export type CommandPayload = SetSpeedPayload | BuildRoadPayload | RemoveRoadPayload;

export interface Command {
  readonly id: string;
  readonly tick: number;
  readonly type: CommandName;
  readonly payload: CommandPayload;
}

/** core/rules.ts'daki ValidationErr kodları ile birebir aynı küme. */
export type RejectionCode = "bad_shape" | "unknown_command" | "bad_payload";

export interface CommandRejection {
  readonly commandId: string;
  readonly code: RejectionCode;
  readonly detail: string;
}

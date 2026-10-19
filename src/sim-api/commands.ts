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
export const COMMAND_ZONE = "ZONE" as const;
export const COMMAND_CLEAR_ZONE = "CLEAR_ZONE" as const;
export const COMMAND_BULLDOZE = "BULLDOZE" as const;
export const COMMAND_BUILD_SERVICE = "BUILD_SERVICE" as const;

export type CommandName =
  | typeof COMMAND_SET_SPEED
  | typeof COMMAND_BUILD_ROAD
  | typeof COMMAND_REMOVE_ROAD
  | typeof COMMAND_ZONE
  | typeof COMMAND_CLEAR_ZONE
  | typeof COMMAND_BULLDOZE
  | typeof COMMAND_BUILD_SERVICE;

/** Yol türü kodlaması; snapshot'taki roads dizisi ile aynı (0 boş, 1 sokak, 2 cadde). */
export const ROAD_NONE = 0 as const;
export const ROAD_STREET = 1 as const;
export const ROAD_BOULEVARD = 2 as const;
export type RoadKind = typeof ROAD_STREET | typeof ROAD_BOULEVARD;

/** Zon türü kodlaması (SYSTEM_SPEC §6): snapshot'taki zones dizisi ile aynı.
 *  1 RD (Konut Düşük), 2 RY (Konut Yoğun), 3 CD (Ticari Düşük),
 *  4 CY (Ticari Yoğun), 5 I (Sanayi), 6 O (Ofis). */
export const ZONE_NONE = 0 as const;
export const ZONE_RD = 1 as const;
export const ZONE_RY = 2 as const;
export const ZONE_CD = 3 as const;
export const ZONE_CY = 4 as const;
export const ZONE_I = 5 as const;
export const ZONE_O = 6 as const;
export type ZoneKind = typeof ZONE_RD | typeof ZONE_RY | typeof ZONE_CD | typeof ZONE_CY | typeof ZONE_I | typeof ZONE_O;

/** Bilinen tüm zon türleri (sabit komşu sırası için dolaşım sırası = kod sırası). */
export const ZONE_KINDS: readonly ZoneKind[] = [ZONE_RD, ZONE_RY, ZONE_CD, ZONE_CY, ZONE_I, ZONE_O];

/** Zon ailesi: R/C/I/O talep sınıfları (SYSTEM_SPEC §5) zon çiftlerine taşınır. */
export type ZoneFamily = "R" | "C" | "I" | "O";
export const ZONE_FAMILIES: readonly ZoneFamily[] = ["R", "C", "I", "O"];
export const ZONE_FAMILY: Readonly<Record<ZoneKind, ZoneFamily>> = {
  [ZONE_RD]: "R",
  [ZONE_RY]: "R",
  [ZONE_CD]: "C",
  [ZONE_CY]: "C",
  [ZONE_I]: "I",
  [ZONE_O]: "O"
} as const;

/** Hizmet türü kodlaması (M5, SYSTEM_SPEC §7/§8): snapshot'taki serviceCells
 *  dizisi ile aynı. 1..5 = FR-SVC-001 hizmetleri, 6..8 = FR-UTIL üreticileri.
 *  6 santral (elektrik), 7 su pompası, 8 çöp toplama merkez. */
export const SERVICE_NONE = 0 as const;
export const SERVICE_POLICE = 1 as const;
export const SERVICE_HEALTH = 2 as const;
export const SERVICE_FIRE = 3 as const;
export const SERVICE_EDUCATION = 4 as const;
export const SERVICE_PARK = 5 as const;
export const SERVICE_PLANT = 6 as const;
export const SERVICE_PUMP = 7 as const;
export const SERVICE_GARBAGE = 8 as const;
export type ServiceKind =
  | typeof SERVICE_POLICE
  | typeof SERVICE_HEALTH
  | typeof SERVICE_FIRE
  | typeof SERVICE_EDUCATION
  | typeof SERVICE_PARK
  | typeof SERVICE_PLANT
  | typeof SERVICE_PUMP
  | typeof SERVICE_GARBAGE;

/** Bilinen tüm hizmet türleri (kod sırası = sabit dolaşım sırası). */
export const SERVICE_KINDS: readonly ServiceKind[] = [
  SERVICE_POLICE, SERVICE_HEALTH, SERVICE_FIRE, SERVICE_EDUCATION,
  SERVICE_PARK, SERVICE_PLANT, SERVICE_PUMP, SERVICE_GARBAGE
];
/** FR-SVC-001 kapsama hizmetleri (izokron üretir; üretici türler kapsamaz). */
export const SERVICE_COVER_KINDS: readonly ServiceKind[] = [
  SERVICE_POLICE, SERVICE_HEALTH, SERVICE_FIRE, SERVICE_EDUCATION, SERVICE_PARK
];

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

export interface ZonePayload {
  readonly cells: readonly number[];
  readonly kind: ZoneKind;
}

export interface ClearZonePayload {
  readonly cells: readonly number[];
}

export interface BulldozePayload {
  readonly cells: readonly number[];
}

/** Hizmet yerleşimi: tek hücre (MVP; çok hücreli kule M7+). */
export interface BuildServicePayload {
  readonly cells: readonly number[];
  readonly kind: ServiceKind;
}

export type CommandPayload =
  | SetSpeedPayload
  | BuildRoadPayload
  | RemoveRoadPayload
  | ZonePayload
  | ClearZonePayload
  | BulldozePayload
  | BuildServicePayload;

export interface Command {
  readonly id: string;
  readonly tick: number;
  readonly type: CommandName;
  readonly payload: CommandPayload;
}

/** Bilinen tüm kodlar: komut reddi + politika retleri (no_road_access M4,
 *  no_funds M6 bütçe limiti — SYSTEM_SPEC §10 borçlanma sınırı). */
export type RejectionCode =
  | "bad_shape"
  | "unknown_command"
  | "bad_payload"
  | "no_road_access"
  | "occupied"
  | "no_funds";

export interface CommandRejection {
  readonly commandId: string;
  readonly code: RejectionCode;
  readonly detail: string;
}

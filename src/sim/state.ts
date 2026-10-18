/**
 * Sim durumu (M1) — takvim + hız + komut kuyruğu + olay günlüğü.
 * SoA dünya durumu M2/M4'te bu dosyaya tamamlanır; hash kuralı serialize.ts
 * bölümündedir ve bu yapı ile birebir zincirlidir (SYSTEM_SPEC §14).
 */

import { type Command, type ZoneKind } from "../sim-api/commands";
import {
  DAYS_PER_PERIOD,
  MAP_TILES,
  TICKS_PER_DAY,
  TICKS_PER_HOUR,
  type SpeedSetting
} from "../sim-api/config";
import { type RngState, seedRng } from "../core/prng";

export type SimEventKind =
  | "SPEED_SET"
  | "ROAD_BUILT"
  | "ROAD_CLEARED"
  | "ZONE_SET"
  | "ZONE_CLEARED"
  | "BULLDOZED"
  | "BUILDING_STARTED"
  | "BUILDING_COMPLETED"
  | "BUILDING_LEVEL_UP"
  | "BUILDING_ABANDONED"
  | "COMMAND_REJECTED";

/** Bina durum kodlaması: 0 inşaat/yükseltme, 1 etkin, 2 terk (serialize uyumlu). */
export type BuildingStateCode = 0 | 1 | 2;
export const BUILDING_CONSTRUCTING = 0 as const;
export const BUILDING_ACTIVE = 1 as const;
export const BUILDING_ABANDONED = 2 as const;

export interface Building {
  /** 1 tabanlı artan kimlik; seri sıralamada kimlik artan düzen korunur. */
  readonly id: number;
  readonly cell: number;
  readonly kind: ZoneKind;
  level: number;
  state: BuildingStateCode;
  /** Dolu hane (FR-BLD görseliliği: M6 gerçek haneler §9 göçle değişir). */
  occupancy: number;
  /** state=0 için tamamlanma günü; yükseltmede süre aşımı aynı anlama gelir. */
  readyDay: number;
  /** Terk stresi: kötü gün sayısı; yeterli gün → state=2. */
  stressDays: number;
}

export interface SimEvent {
  readonly tick: number;
  readonly kind: SimEventKind;
  readonly detail: string;
}

export interface SimState {
  readonly seed: number;
  /** Harita kenarı (hücre sayısı tiles * tiles); kayıt şemasının parçasıdır. */
  readonly tiles: number;
  tick: number;
  speed: SpeedSetting;
  readonly rng: RngState;
  /** Satır-majör yol haritası; değer komut şemasındaki RoadKind kodlamasıdır
   *  (0 boş, 1 sokak, 2 cadde). Hash kuralı serialize.ts bölümündedir ve bu
   *  yapı ile birebir zincirlidir (SYSTEM_SPEC §14). */
  readonly roads: Uint8Array;
  /** Yol katmanı sürüm sayacı: türetilmiş, doğrulama dışı — hash'e girmez ve
   *  serileştirmenin parçası değildir; render yalnız değişimi yeniden kurar. */
  roadsVersion: number;
  /** Satır-majör zon haritası: 0 boş, 1..6 ZoneKind (SYSTEM_SPEC §6). */
  readonly zones: Uint8Array;
  zonesVersion: number;
  /** Bina listesi: id artan sırada korunur (SYSTEM_SPEC §2.3 dolaşım sırası). */
  buildings: Building[];
  nextBuildingId: number;
  buildingsVersion: number;
  pending: Command[];
  applied: number;
  events: SimEvent[];
}

export interface Calendar {
  readonly tick: number;
  /** 0 tabanlı gün; gösterimde +1 eklenir. */
  readonly day: number;
  /** 1 tabanlı dönem(ay); dönem = 12 gün (SYSTEM_SPEC §1). */
  readonly period: number;
  /** 0..23.99 oyun saati; üst katman biçimlendirir. */
  readonly hour: number;
}

export function createSimState(seed: number, tiles: number = MAP_TILES): SimState {
  return {
    seed,
    tiles,
    tick: 0,
    speed: 1,
    rng: seedRng(seed),
    roads: new Uint8Array(tiles * tiles),
    roadsVersion: 0,
    zones: new Uint8Array(tiles * tiles),
    zonesVersion: 0,
    buildings: [],
    nextBuildingId: 1,
    buildingsVersion: 0,
    pending: [],
    applied: 0,
    events: []
  };
}

/** Takvim türetilmiş değerdir: hash'e girmez ve fonksiyon saf. */
export function calendarOf(tick: number): Calendar {
  return {
    tick,
    day: Math.floor(tick / TICKS_PER_DAY),
    period: Math.floor(Math.floor(tick / TICKS_PER_DAY) / DAYS_PER_PERIOD) + 1,
    hour: (tick % TICKS_PER_DAY) / TICKS_PER_HOUR
  };
}

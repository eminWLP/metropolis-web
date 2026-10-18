/**
 * Sim durumu (M1) — takvim + hız + komut kuyruğu + olay günlüğü.
 * SoA dünya durumu M2/M4'te bu dosyaya tamamlanır; hash kuralı serialize.ts
 * bölümündedir ve bu yapı ile birebir zincirlidir (SYSTEM_SPEC §14).
 */

import { type Command } from "../sim-api/commands";
import {
  DAYS_PER_PERIOD,
  MAP_TILES,
  TICKS_PER_DAY,
  TICKS_PER_HOUR,
  type SpeedSetting
} from "../sim-api/config";
import { type RngState, seedRng } from "../core/prng";

export type SimEventKind = "SPEED_SET" | "ROAD_BUILT" | "ROAD_CLEARED" | "COMMAND_REJECTED";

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

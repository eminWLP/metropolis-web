/**
 * Sim durumu (M1) — takvim + hız + komut kuyruğu + olay günlüğü.
 * SoA dünya durumu M2/M4'te bu dosyaya tamamlanır; hash kuralı serialize.ts
 * bölümündedir ve bu yapı ile birebir zincirlidir (SYSTEM_SPEC §14).
 */

import { type Command, type ServiceKind, type ZoneKind } from "../sim-api/commands";
import {
  DAYS_PER_PERIOD,
  MAP_TILES,
  START_MONEY,
  TICKS_PER_DAY,
  TICKS_PER_HOUR,
  type SpeedSetting
} from "../sim-api/config";
import { type BudgetBreakdown } from "../sim-api/explain";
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
  | "SERVICE_BUILT"
  | "SERVICE_REMOVED"
  | "HOUSEHOLD_MOVED_IN"
  | "HOUSEHOLD_DEATH"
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

/** Hizmet binası (M5): MVP tek hücreli ve anında etkin; yıkım BULLDOZE ile.
 *  Demet serisi `[id, cell, kind]` (serialize.ts ile birebir). */
export interface ServiceBuilding {
  readonly id: number;
  readonly cell: number;
  readonly kind: ServiceKind;
}

/**
 * Hane (M6, SYSTEM_SPEC §9, D-008): her dolu doluluk slotu bir hane
 * satırına karşılıktır. Demet sırası serialize.ts ile birebir:
 * [id, buildingId, birthDay, lifeDays, deathBand]; ölüm günü = doğum + ömür.
 */
export interface Household {
  readonly id: number;
  readonly buildingId: number;
  readonly birthDay: number;
  readonly lifeDays: number;
  readonly deathBand: number;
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
  /** Satır-majör hizmet haritası: 0 boş, 1..8 ServiceKind (M5, SYSTEM_SPEC §7). */
  readonly serviceCells: Uint8Array;
  serviceBuildings: ServiceBuilding[];
  nextServiceId: number;
  serviceVersion: number;
  /** Şehir çöp tamponu: üretim - toplama birikimi (M5, SYSTEM_SPEC §8). */
  garbageBuffer: number;
  /** Türetilmiş şebeke haritaları (0/1 hücre): refreshDerived kurar; kanonik
   *  serileştirmenin parçasıdır ama komutla doğrudan değişmez (§8: türetilmiş
   *  lokal ağlar hash'e girer; deterministik recompute şart). */
  readonly power: Uint8Array;
  readonly water: Uint8Array;
  /** Haneler (M6, §9/D-008): id artan sıra; doluluk invariayı growth/ölüm korur. */
  households: Household[];
  nextHouseholdId: number;
  /** Kasa (M6, §10/D-009): tamsayı bakiye; borç limitı economy.ts'te denenir. */
  money: number;
  /** Mutluluk (M6, §9): günlük taze kanonik tamsayı, fiilen [26,88]. */
  happiness: number;
  /** Son dönem bütçe dökümü (M6, §10/D-009): explain kaynağı; kanonik. */
  lastBudget: BudgetBreakdown;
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
    serviceCells: new Uint8Array(tiles * tiles),
    serviceBuildings: [],
    nextServiceId: 1,
    serviceVersion: 0,
    garbageBuffer: 0,
    power: new Uint8Array(tiles * tiles),
    water: new Uint8Array(tiles * tiles),
    households: [],
    nextHouseholdId: 1,
    money: START_MONEY,
    happiness: 50,
    lastBudget: {
      period: 0,
      taxR: 0,
      taxCd: 0,
      taxCy: 0,
      taxI: 0,
      taxO: 0,
      upkeep: 0,
      loanInterest: 0,
      net: 0
    },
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

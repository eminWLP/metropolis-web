/**
 * Bina yaşam döngüsü (M4) — SYSTEM_SPEC §6 ve §1 sıra 6 (günlük).
 * Dolaşım sırası sabit: tamamlama → seviye yükseltme → terk → inşaat
 * başlatma → doluluk; M5: elektrik/su kısıtı varken (D-023) etkin kapı
 * etkin binalarda doluluk ve yükseltmeyi zıplar; tüketim günlük çöp pasoğuna
 * girdir (step.ts sırası). Tüm sayısal eşikler sim-api/config'ten (D-010);
 * testler GrowthParams geçersiz kılmasıyla sarılan davranışı sınar.
 */

import { nextIntBelow } from "../core/prng";
import { cellsRoadFronted } from "../core/rules";
import { SERVICE_PLANT, SERVICE_PUMP, type ZoneFamily, type ZoneKind, ZONE_FAMILIES, ZONE_FAMILY } from "../sim-api/commands";
import {
  ABANDON_DAYS_THRESHOLD,
  ABANDON_DEMAND_FLOOR,
  CONSTRUCTION_DAYS_MIN,
  CONSTRUCTION_DAYS_SPAN,
  GROWTH_DAILY_MAX,
  GROWTH_DEMAND_DIVISOR,
  GROWTH_MIN_DEMAND,
  HOUSEHOLD_FILL_PER_DAY,
  LEVEL_CAPACITIES,
  LEVEL_UP_MIN_DEMAND,
  LEVEL_UP_OCCUPANCY_DEN,
  LEVEL_UP_OCCUPANCY_NUM,
  MAX_BUILDING_LEVEL,
  SYNTHETIC_DEMAND,
  TICKS_PER_DAY
} from "../sim-api/config";
import { BUILDING_ACTIVE, BUILDING_ABANDONED, BUILDING_CONSTRUCTING, type Building, type SimState, type SimEvent } from "./state";

export interface GrowthParams {
  /** Aile talebi geçersiz kılmaları; yoksa SYNTHETIC_DEMAND kullanılır. */
  readonly demand?: Partial<Record<ZoneFamily, number>>;
  /** Terk eşiği geçersiz kılmaları: ayarı 0 kapalıdır (M4 varsayılanı). */
  readonly abandonFloor?: number;
  readonly abandonDays?: number;
}

function demandOf(params: GrowthParams | undefined, family: ZoneFamily): number {
  const override = params?.demand?.[family];
  return override ?? SYNTHETIC_DEMAND[family];
}

/** k = min(5, floor(D/20)); D <= 20 → büyüme yok (SYSTEM_SPEC §6, T8 aritmetiği). */
export function dailyGrowthBudget(demand: number): number {
  if (demand <= GROWTH_MIN_DEMAND) return 0;
  return Math.min(GROWTH_DAILY_MAX, Math.floor(demand / GROWTH_DEMAND_DIVISOR));
}

/** İnşaat süresi çekilişi: 2..5 oyun günü; PRNG durumu kayıt parçasıdır. */
function drawDurationDays(state: SimState): number {
  return CONSTRUCTION_DAYS_MIN + nextIntBelow(state.rng, CONSTRUCTION_DAYS_SPAN);
}

function capacityOf(kind: ZoneKind, level: number): number {
  const table = LEVEL_CAPACITIES[kind] ?? [];
  return table[Math.min(level, MAX_BUILDING_LEVEL) - 1] ?? 0;
}

/** Günlük yaşam döngüsü: state.tick BUGÜN ARTTI); day = yeni gün numarası. */
export function growthDay(state: SimState, day: number, params?: GrowthParams): void {
  const abandonFloor = params?.abandonFloor ?? ABANDON_DEMAND_FLOOR;
  const abandonDays = params?.abandonDays ?? ABANDON_DAYS_THRESHOLD;
  const plantCount = countProducer(state, SERVICE_PLANT);
  const pumpCount = countProducer(state, SERVICE_PUMP);

  // 1) İnşaat/yükseltme tamamlamaları — id artan sıra.
  for (const building of state.buildings) {
    if (building.state === BUILDING_CONSTRUCTING && day >= building.readyDay) {
      building.state = BUILDING_ACTIVE;
      if (building.occupancy > 0) {
        pushDailyEvent(state, day, "BUILDING_LEVEL_UP", `id=${building.id} sev=${building.level} etkin`);
      } else {
        pushDailyEvent(state, day, "BUILDING_COMPLETED", `id=${building.id} sev=${building.level}`);
      }
    }
  }

  // 1b) Seviye yükselme başlatması: doluluk oranı + talep eşiği; süre inşaat
  //     aralığını tekrar kullanır (SYSTEM_SPEC §6). Yükseltmede doluluk korunur;
  //     M5 altyapı kapısı: kesintili hücre yükseltme başlatamaz.
  for (const building of state.buildings) {
    if (building.state !== BUILDING_ACTIVE) continue;
    if (building.level >= MAX_BUILDING_LEVEL) continue;
    const family = ZONE_FAMILY[building.kind];
    if (demandOf(params, family) < LEVEL_UP_MIN_DEMAND) continue;
    const capacity = capacityOf(building.kind, building.level);
    if (building.occupancy * LEVEL_UP_OCCUPANCY_DEN < capacity * LEVEL_UP_OCCUPANCY_NUM) continue;
    if (!utilityServed(state, building.cell, plantCount, pumpCount)) continue;
    building.level += 1;
    building.state = BUILDING_CONSTRUCTING;
    building.readyDay = day + drawDurationDays(state);
    pushDailyEvent(state, day, "BUILDING_LEVEL_UP", `id=${building.id} sev=${building.level} inşa`);
  }

  // 2) Terk (M4: aile talebi çöküşü; gerçek stres kaynakları M5/M6'da bağlanır).
  if (abandonFloor > 0) {
    for (const building of state.buildings) {
      if (building.state !== BUILDING_ACTIVE) continue;
      const family = ZONE_FAMILY[building.kind];
      if (demandOf(params, family) < abandonFloor) {
        building.stressDays += 1;
        if (building.stressDays >= abandonDays) {
          building.state = BUILDING_ABANDONED;
          building.occupancy = 0;
          pushDailyEvent(state, day, "BUILDING_ABANDONED", `id=${building.id} stres=${building.stressDays}`);
        }
      } else {
        building.stressDays = 0;
      }
    }
  }

  // 3) İnşaat başlatma: aile bütçesi k, adaylar satır-majör hücre sırasında.
  const candidates: Record<ZoneFamily, number[]> = { R: [], C: [], I: [], O: [] };
  const cellStates = buildingByCell(state);
  for (let cell = 0; cell < state.zones.length; cell++) {
    const raw = state.zones[cell]!;
    if (raw === 0) continue;
    const kind = raw as ZoneKind;
    if (cellStates.get(cell) !== undefined) continue;
    if (!cellsRoadFronted(state.roads, [cell], state.tiles)) continue;
    candidates[ZONE_FAMILY[kind]].push(cell);
  }
  for (const family of ZONE_FAMILIES) {
    let budget = dailyGrowthBudget(demandOf(params, family));
    const row = candidates[family as ZoneFamily];
    for (let i = 0; budget > 0 && row !== undefined && i < row.length; i++) {
      const cell = row[i]!;
      const kind = state.zones[cell] as ZoneKind;
      const readyDay = day + drawDurationDays(state);
      const building: Building = {
        id: state.nextBuildingId,
        cell,
        kind,
        level: 1,
        state: BUILDING_CONSTRUCTING,
        occupancy: 0,
        readyDay,
        stressDays: 0
      };
      state.buildings.push(building);
      state.nextBuildingId += 1;
      pushDailyEvent(state, day, "BUILDING_STARTED", `id=${building.id} hücre=${cell} sev=1`);
      budget -= 1;
    }
  }

  // 4) Doluluk: etkin binada aile talebi eşiği üstündeyken +1 hane/gün;
  //    M5 altyapı kapısı: santral/pompa varken kesintisiz hücre dolum yapmaz.
  for (const building of state.buildings) {
    if (building.state !== BUILDING_ACTIVE) continue;
    const family = ZONE_FAMILY[building.kind];
    if (demandOf(params, family) <= GROWTH_MIN_DEMAND) continue;
    if (!utilityServed(state, building.cell, plantCount, pumpCount)) continue;
    const capacity = capacityOf(building.kind, building.level);
    if (building.occupancy < capacity) {
      building.occupancy += HOUSEHOLD_FILL_PER_DAY;
      if (building.occupancy > capacity) building.occupancy = capacity;
    }
  }

  state.buildingsVersion += 1;
}

/** Hücre → bina haritası; id artan liste sırası korunarak türetilir. */
export function buildingByCell(state: SimState): Map<number, Building> {
  const map = new Map<number, Building>();
  for (const building of state.buildings) {
    map.set(building.cell, building);
  }
  return map;
}

/** Bina yıkımı: listeden ve hücreden düşürür; kimlik düzen bozulmaz. */
export function removeBuilding(state: SimState, building: Building): void {
  const index = state.buildings.indexOf(building);
  if (index >= 0) state.buildings.splice(index, 1);
}

function pushDailyEvent(state: SimState, day: number, kind: SimEvent["kind"], detail: string): void {
  state.events.push({ tick: day * TICKS_PER_DAY, kind, detail });
}

/** M5 altyapı kapısı: Üretici yokken şehir varsayılan şebeke serbestir
 *  (D-023); üretici varken hücrenin elektrik/su girişi 1 olmalı. */
function utilityServed(
  state: SimState,
  cell: number,
  plantCount: number,
  pumpCount: number
): boolean {
  if (plantCount > 0 && state.power[cell] !== 1) return false;
  if (pumpCount > 0 && state.water[cell] !== 1) return false;
  return true;
}

function countProducer(state: SimState, kind: typeof SERVICE_PLANT | typeof SERVICE_PUMP): number {
  let count = 0;
  for (const service of state.serviceBuildings) {
    if (service.kind === kind) count += 1;
  }
  return count;
}

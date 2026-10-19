/**
 * Haneler (M6) — SYSTEM_SPEC §9, D-008: hane birincil birim, lazy ajan.
 * Her dolu doluluk slotu bir hane satırına karşılıktır (değişmez; growth
 * dolumu ve ölüm taraması invariant'ı korur). Demet biçimi state.ts'tedir;
 * ömür (lifeDays) kura çekilişte belirlenir: ölüm günü = doğum + ömür; ölüm
 * saati bandı ayrı kuredir (L6: gün içinde yığılmaz — tests/unit/households).
 */

import { nextIntBelow } from "../core/prng";
import {
  DEATH_HOUR_BANDS,
  LIFESPAN_DAYS_MIN,
  LIFESPAN_DAYS_SPAN,
  TICKS_PER_DAY
} from "../sim-api/config";
import { type Building, type Household, type SimState } from "./state";

export interface HouseholdParams {
  readonly lifespanMin?: number;
  readonly lifespanSpan?: number;
  readonly hourBands?: number;
}

function findBuilding(state: SimState, buildingId: number): Building | undefined {
  for (const building of state.buildings) {
    if (building.id === buildingId) return building;
  }
  return undefined;
}

/** Dolum anında hane açar; iki PRNG kuru (ömür, ölüm bandı) kayıt akışını ilerletir. */
export function spawnHousehold(
  state: SimState,
  buildingId: number,
  day: number,
  params?: HouseholdParams
): Household {
  const lifespanMin = params?.lifespanMin ?? LIFESPAN_DAYS_MIN;
  const lifespanSpan = params?.lifespanSpan ?? LIFESPAN_DAYS_SPAN;
  const hourBands = params?.hourBands ?? DEATH_HOUR_BANDS;
  const household: Household = {
    id: state.nextHouseholdId,
    buildingId,
    birthDay: day,
    lifeDays: lifespanMin + nextIntBelow(state.rng, lifespanSpan),
    deathBand: nextIntBelow(state.rng, hourBands)
  };
  state.nextHouseholdId += 1;
  state.households.push(household);
  return household;
}

export function householdsOfBuilding(state: SimState, buildingId: number): Household[] {
  const rows: Household[] = [];
  for (const household of state.households) {
    if (household.buildingId === buildingId) rows.push(household);
  }
  return rows;
}

/** Bina yıkımı / terki: haneler sessizce düşer (göç etti sayılır; olay yok). */
export function detachHouseholdsOfBuilding(state: SimState, buildingId: number): void {
  const kept: Household[] = [];
  for (const household of state.households) {
    if (household.buildingId !== buildingId) kept.push(household);
  }
  state.households = kept;
}

/** Günlük ölüm taraması: expiry = birthDay + lifeDays <= day → doluluk −1.
 *  Saat bandı hane kurasından gelir; yığılma L6 testiyle sınanır. */
export function expireHouseholds(state: SimState, day: number): void {
  const remaining: Household[] = [];
  let expired = 0;
  for (const household of state.households) {
    if (household.birthDay + household.lifeDays <= day) {
      const building = findBuilding(state, household.buildingId);
      if (building !== undefined) {
        building.occupancy = Math.max(0, building.occupancy - 1);
        state.events.push({
          tick: day * TICKS_PER_DAY,
          kind: "HOUSEHOLD_DEATH",
          detail: `id=${household.id} ev=${household.buildingId} saat-bant=${household.deathBand}`
        });
        expired += 1;
      }
      continue;
    }
    remaining.push(household);
  }
  if (expired > 0) {
    state.households = remaining;
    state.buildingsVersion += 1;
  }
}

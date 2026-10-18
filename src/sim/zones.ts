/**
 * Zon komutlarının sim uygulaması (M4) — SYSTEM_SPEC §6.
 * Zon yalnız yol-cep hücresinde kurulur; erişimsiz hücre ret döndürür
 * (FR-ROAD-005 no_road_access). Bina taşıyıcı hücre zonlama ret sebebidir:
 * yıkım öndedir (BULLDOZE). Aynı zon türünün tekrar boyanması sessiz no-op'tur.
 */

import { cellsRoadFronted } from "../core/rules";
import type { ZoneKind } from "../sim-api/commands";
import type { Building, SimState } from "./state";
import { BUILDING_ABANDONED } from "./state";
import { removeBuilding } from "./growth";
import { removeServiceAt } from "./services";

export interface ZoneApplyResult {
  readonly changed: number;
  readonly rejection: { readonly code: "no_road_access" | "occupied"; readonly detail: string } | null;
}

/** Zon: tüm hücreler yol-cepli, binasız ve aynı tür olmalı (hepsi ya hiç). */
export function applyZone(state: SimState, cells: readonly number[], kind: ZoneKind): ZoneApplyResult {
  const cellStates = buildingCellIndex(state);
  for (const cell of cells) {
    const existing = state.zones[cell] ?? 0;
    if (existing !== kind && existing !== 0) {
      return { changed: 0, rejection: { code: "occupied", detail: `hücre=${cell} farklı zon türü` } };
    }
    if (cellStates.get(cell) !== undefined) {
      return { changed: 0, rejection: { code: "occupied", detail: `hücre=${cell} bina taşıyıyor` } };
    }
  }
  if (!cellsRoadFronted(state.roads, cells, state.tiles)) {
    return { changed: 0, rejection: { code: "no_road_access", detail: `hücre=${cells[0]!} yol-cepi yok` } };
  }
  let changed = 0;
  for (const cell of cells) {
    if (state.zones[cell] !== kind) {
      state.zones[cell] = kind;
      changed += 1;
    }
  }
  if (changed > 0) {
    state.zonesVersion += 1;
  }
  return { changed, rejection: null };
}

/** Zon silme: bina taşıyan hücreler ret; etkin zon boş hücrede 0'a iner. */
export function applyClearZone(state: SimState, cells: readonly number[]): ZoneApplyResult {
  const cellStates = buildingCellIndex(state);
  for (const cell of cells) {
    if (cellStates.get(cell) !== undefined) {
      return { changed: 0, rejection: { code: "occupied", detail: `hücre=${cell} bina taşıyıyor; yıkım önce` } };
    }
  }
  let cleared = 0;
  for (const cell of cells) {
    if (state.zones[cell] !== 0) {
      state.zones[cell] = 0;
      cleared += 1;
    }
  }
  if (cleared > 0) {
    state.zonesVersion += 1;
  }
  return { changed: cleared, rejection: null };
}

/** Yıkım: bina + zon + hizmet tesisi birlikte; yollar etkilenmez (M5). */
export function applyBulldoze(state: SimState, cells: readonly number[]): ZoneApplyResult {
  const cellStates = buildingCellIndex(state);
  let touched = 0;
  for (const cell of cells) {
    const building = cellStates.get(cell);
    if (building !== undefined) {
      removeBuilding(state, building);
      state.zones[cell] = 0;
      touched += 1;
    } else if (state.zones[cell] !== 0) {
      state.zones[cell] = 0;
      touched += 1;
    }
    if (removeServiceAt(state, cell)) {
      touched += 1;
    }
  }
  if (touched > 0) {
    state.zonesVersion += 1;
    state.buildingsVersion += 1;
  }
  return { changed: touched, rejection: null };
}

/** Hücre → bina: her çağrıda türetilir (günlük dolaşım dışında nadir). */
export function buildingCellIndex(state: SimState): Map<number, Building> {
  const map = new Map<number, Building>();
  for (const building of state.buildings) {
    map.set(building.cell, building);
  }
  return map;
}

/** Terk edilmiş bina listesi (UI rozetleri M7'de kullanabilsin). */
export function abandonedBuildings(state: SimState): readonly Building[] {
  const rows: Building[] = [];
  for (const building of state.buildings) {
    if (building.state === BUILDING_ABANDONED) rows.push(building);
  }
  return rows;
}

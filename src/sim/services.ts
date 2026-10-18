/**
 * Hizmet komutlarının sim uygulaması (M5) — SYSTEM_SPEC §7/§8.
 * Hizmet tesisi MVP'de tek hücrelidir ve anında etkin; yol-cep zorunluluğu
 * zon kuralıyla aynıdır (no_road_access). Yıkım (BULLDOZE) hizmet tesisini
 * de kaldırır; üretici türler (santral/pompa) aynı yerleşim kurallarına uyar.
 */

import { cellsRoadFronted } from "../core/rules";
import { SERVICE_PLANT, SERVICE_PUMP, type ServiceKind } from "../sim-api/commands";
import type { SimState, ServiceBuilding } from "./state";
import { buildingCellIndex } from "./zones";

export interface ServiceApplyResult {
  readonly changed: boolean;
  readonly rejection: { readonly code: "no_road_access" | "occupied"; readonly detail: string } | null;
}

/** Hizmet yerleşimi: hücre boş ve yol-cep şart (hepsi ya hiç = tek hücre). */
export function applyBuildService(
  state: SimState,
  cells: readonly number[],
  kind: ServiceKind
): ServiceApplyResult {
  const cell = cells[0]!;
  if (state.roads[cell] !== 0) {
    return { changed: false, rejection: { code: "occupied", detail: `hücre=${cell} yol taşıyıyor` } };
  }
  if ((state.zones[cell] ?? 0) !== 0) {
    return { changed: false, rejection: { code: "occupied", detail: `hücre=${cell} zon taşıyıyor` } };
  }
  if (buildingCellIndex(state).has(cell)) {
    return { changed: false, rejection: { code: "occupied", detail: `hücre=${cell} bina taşıyıyor` } };
  }
  if ((state.serviceCells[cell] ?? 0) !== 0) {
    return { changed: false, rejection: { code: "occupied", detail: `hücre=${cell} hizmet tesisi var` } };
  }
  if (!cellsRoadFronted(state.roads, [cell], state.tiles)) {
    return { changed: false, rejection: { code: "no_road_access", detail: `hücre=${cell} yol-cepi yok` } };
  }
  const id = state.nextServiceId;
  state.nextServiceId += 1;
  state.serviceCells[cell] = kind;
  state.serviceBuildings.push({ id, cell, kind });
  state.serviceVersion += 1;
  state.events.push({ tick: state.tick, kind: "SERVICE_BUILT", detail: `id=${id} hücre=${cell} tür=${kind}` });
  return { changed: true, rejection: null };
}

/** Hücredeki hizmet tesisini kaldırır; kaldırdıysa true (BULLDOZE içeride kullanır). */
export function removeServiceAt(state: SimState, cell: number): boolean {
  if ((state.serviceCells[cell] ?? 0) === 0) return false;
  const kind = state.serviceCells[cell] ?? 0;
  state.serviceCells[cell] = 0;
  state.serviceBuildings = state.serviceBuildings.filter(
    (service) => service.cell !== cell
  );
  state.serviceVersion += 1;
  state.events.push({
    tick: state.tick,
    kind: "SERVICE_REMOVED",
    detail: `hücre=${cell} tür=${kind}`
  });
  return true;
}

/** Üretici tür mü (şebeke kaynağı)? Yalnız santral ve pompa (SYSTEM_SPEC §8). */
export function isProducerKind(kind: ServiceKind): boolean {
  return kind === SERVICE_PLANT || kind === SERVICE_PUMP;
}

/** Hücre → hizmet binası: her çağrıda türetilir (nadir). */
export function serviceCellIndex(state: SimState): Map<number, ServiceBuilding> {
  const map = new Map<number, ServiceBuilding>();
  for (const service of state.serviceBuildings) {
    map.set(service.cell, service);
  }
  return map;
}

/**
 * Hizmet araçlarının görsel derlemesi (M5): BUILD_SERVICE tek hücreli yerleşim.
 * D-013: ana iş parçacığı yalnız paylaşımlı kurallarla önizleme ister; nihai
 * ret sim otoritesindedir (applyBuildService aynı ölçütlere ek olarak sim
 * durumundaki yarış değişikliklerini de görür).
 */

import { cellsRoadFronted } from "../core/rules";
import type { ServiceKind } from "../sim-api/commands";

/** Sim snapshot'ının araç için gereken dilimi (testlerde sahte ile sınanır). */
export interface ServicePreviewSource {
  readonly roads: Uint8Array;
  readonly zones: Uint8Array;
  readonly serviceCells: Uint8Array;
  /** Zon binası taşıyan hücreler (main.ts demet önbelleğinden türetilir). */
  readonly buildingCells: ReadonlySet<number>;
}

export interface ServicePreview {
  readonly ok: boolean;
  readonly reason: string | null;
}

/** Hücre hizmet taşıyabilir mi? Yol/zon/bina/hizmet dolguları + yol-cep. */
export function previewService(
  snapshot: ServicePreviewSource | null,
  cell: number,
  kind: ServiceKind,
  tiles: number
): ServicePreview {
  void kind; // yerleşim ölçütü türden bağımsız (tür M5'te görsel/dengesizlik alanı değil)
  if (snapshot === null) {
    return { ok: false, reason: "snapshot beklenmede" };
  }
  if (snapshot.roads[cell] !== 0) {
    return { ok: false, reason: "yol taşıyor" };
  }
  if ((snapshot.zones[cell] ?? 0) !== 0) {
    return { ok: false, reason: "zon taşıyor" };
  }
  if ((snapshot.serviceCells[cell] ?? 0) !== 0) {
    return { ok: false, reason: "hizmet tesisi var" };
  }
  if (snapshot.buildingCells.has(cell)) {
    return { ok: false, reason: "bina taşıyor" };
  }
  if (!cellsRoadFronted(snapshot.roads, [cell], tiles)) {
    return { ok: false, reason: "yol-cepi yok" };
  }
  return { ok: true, reason: null };
}

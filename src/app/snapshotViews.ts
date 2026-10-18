/**
 * Snapshot görünüm yardımcıları (M4): bina demetleri ölçekli tüketim.
 * Kanonik json'u yalnız buildingsVersion değişince ayrıştırır (per-frame
 * parse yükünü broken versiyona kısar); sim iç modülü import edilmez —
 * veri worker snapshot json'undan gelir (INTERFACES §3 sözleşme).
 */

import type { SimSnapshot } from "../worker/simClient";

/** serialize.ts kanonik yapısı: buildings = [id, cell, kind, level, state, occupancy, readyDay, stressDays][] */
export type BuildingTuple = readonly number[];

export interface BuildingStream {
  /** Yeni snapshot'ta buildingsVersion değiştiyse demetleri döndürür; değilse null. */
  consume(snapshot: SimSnapshot): BuildingTuple[] | null;
}

export function createBuildingStream(): BuildingStream {
  let lastVersion = -1;
  return {
    consume(snapshot: SimSnapshot): BuildingTuple[] | null {
      if (snapshot.buildingsVersion === lastVersion) return null;
      lastVersion = snapshot.buildingsVersion;
      const parsed = JSON.parse(snapshot.json) as { buildings?: number[][] };
      return Array.isArray(parsed.buildings) ? parsed.buildings : [];
    }
  };
}

/** Tanı/birim test için bir kez okuma yardımcısı. */
export function buildingTuplesNow(snapshot: SimSnapshot): BuildingTuple[] {
  const parsed = JSON.parse(snapshot.json) as { buildings?: number[][] };
  return Array.isArray(parsed.buildings) ? parsed.buildings : [];
}

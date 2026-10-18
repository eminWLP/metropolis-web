/**
 * Zon görselleştirme katmanı (M4): zon tablosundan türetilmiş renkli hücre
 * dörtgenleri — arazi mesh'inin aynı köşe düğüm yükseklikleri (yol katmanıyla
 * paylaşımlı yardımcı nodeQuadMesh). Yolların altında hafif lift ile durur.
 * Türetilmiş tampondur: hash'e girmez; rebuild yalnız zonesVersion değişince.
 * Bellek disiplini: eski geometri rebuild'de dispose edilir.
 */

import { Group, Mesh, MeshBasicMaterial } from "three";
import {
  ZONE_CD,
  ZONE_CY,
  ZONE_I,
  ZONE_O,
  ZONE_RD,
  ZONE_RY,
  type ZoneKind
} from "../sim-api/commands";
import { groundHeightAt, nodeQuadMesh } from "./roads";
import type { TerrainData } from "../sim/terrain";

const ZONE_CELL_LIFT = 0.012;
const GHOST_LIFT = 0.12;

const ZONE_COLORS: Readonly<Record<ZoneKind, number>> = {
  [ZONE_RD]: 0x6fa8dc,
  [ZONE_RY]: 0x3d7fb8,
  [ZONE_CD]: 0xe0a45e,
  [ZONE_CY]: 0xc97d2e,
  [ZONE_I]: 0xd0c23a,
  [ZONE_O]: 0x9b76c9
};

export interface ZoneLayer {
  readonly group: Group;
  /** Snapshot geldiğinde çağrılır; sürüm aynıysa dokunmaz. */
  refresh(zones: Uint8Array, zonesVersion: number, terrain: TerrainData): void;
}

export interface ZoneGhost {
  readonly group: Group;
  /** Zonlama önizlemesi: geçerlilik rengi + zon türü rengi; colorOverride
   *  yıkım gibi bazı araçlar için tür rengini ezer (M4). */
  show(cells: readonly number[], kind: ZoneKind, valid: boolean, terrain: TerrainData, colorOverride?: number): void;
  hide(): void;
}

export function createZoneLayer(tiles: number): ZoneLayer {
  const group = new Group();
  const materials = new Map<ZoneKind, MeshBasicMaterial>();
  let lastVersion = -1;

  return {
    group,
    refresh(zones, zonesVersion, terrain) {
      if (zonesVersion === lastVersion) return;
      lastVersion = zonesVersion;
      clearGroup(group);

      const byKind = new Map<ZoneKind, number[]>();
      for (let cell = 0; cell < zones.length; cell++) {
        const raw = zones[cell] ?? 0;
        if (raw === 0) continue;
        const kind = raw as ZoneKind;
        const rows = byKind.get(kind) ?? [];
        rows.push(cell);
        byKind.set(kind, rows);
      }
      for (const [kind, cells] of byKind) {
        const material = materialOf(materials, kind);
        // Zon kaplaması hücreden ufak intercet ile girer (parsel kenarı hissi).
        group.add(nodeQuadMesh(cells, tiles, terrain, material, ZONE_CELL_LIFT, 0.06));
      }
    }
  };
}

export function createZoneGhost(tiles: number): ZoneGhost {
  const group = new Group();
  const material = new MeshBasicMaterial({
    color: ZONE_COLORS[ZONE_RD],
    transparent: true,
    opacity: 0.45,
    depthWrite: false
  });

  return {
    group,
    show(cells, kind, valid, terrain, colorOverride) {
      clearGroup(group);
      if (cells.length === 0) return;
      const baseColor = colorOverride ?? ZONE_COLORS[kind];
      material.color.setHex(valid ? baseColor : 0xe4544a);
      group.add(nodeQuadMesh(cells, tiles, terrain, material, GHOST_LIFT, 0.06));
    },
    hide() {
      clearGroup(group);
    }
  };
}

function materialOf(
  cache: Map<ZoneKind, MeshBasicMaterial>,
  kind: ZoneKind
): MeshBasicMaterial {
  const found = cache.get(kind);
  if (found !== undefined) return found;
  const created = new MeshBasicMaterial({ color: ZONE_COLORS[kind], transparent: true, opacity: 0.3 });
  cache.set(kind, created);
  return created;
}

function clearGroup(group: Group): void {
  for (const child of [...group.children]) {
    if (child instanceof Mesh) {
      child.geometry.dispose();
    }
  }
  group.clear();
}

/** Zon hücresinin merkez yüksekliği (binalar aynı örnekten kullanır). */
export function zoneCellCenter(terrain: TerrainData, tiles: number, cell: number): {
  x: number;
  y: number;
  height: number;
} {
  const x = cell % tiles;
  const y = (cell / tiles) | 0;
  return { x: x + 0.5 - tiles / 2, y: y + 0.5 - tiles / 2, height: groundHeightAt(terrain, x + 0.5, y + 0.5) };
}

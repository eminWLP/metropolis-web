/**
 * Bina görselleştirme katmanı (M4): kanonik snapshot'taki sayı demetlerinden
 * kutu binalar — inşaat yarı yükseklik + iskele tonu, etkin aile rengi,
 * terk gri tonu. Yükseklik zon türü ve seviyeden türetilir (config değil:
 * görüntü boyu, sim yok; D-018 three yalnız render çatısı).
 * Türetilmiş tampon: hash'e girmez; rebuild yalnız buildingsVersion değişince.
 * Bellek disiplini: eski geometri rebuild'de dispose edilir.
 */

import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from "three";
import { ZONE_CD, ZONE_CY, ZONE_I, ZONE_O, ZONE_RD, ZONE_RY, type ZoneKind } from "../sim-api/commands";
import { zoneCellCenter } from "./zones";
import type { TerrainData } from "../sim/terrain";

/** Demet düzeni serialize.ts kanonik biçimiyle birebir: [id, cell, kind, level, state, occupancy, readyDay, stressDays]. */
export type BuildingTuple = readonly number[];

const CONSTRUCTION_HEIGHT_RATIO = 0.45;
const ABANDONED_COLOR = 0x5c6068;
const CONSTRUCTION_COLOR = 0x8a7a66;
const PARCEL_INSET = 0.14;

const FAMILY_COLORS: Readonly<Record<ZoneKind, number>> = {
  [ZONE_RD]: 0x8fb7c9,
  [ZONE_RY]: 0x5a8ca8,
  [ZONE_CD]: 0xc98d5e,
  [ZONE_CY]: 0xb96f3a,
  [ZONE_I]: 0xded44a,
  [ZONE_O]: 0xc0a0e8
};

const BASE_HEIGHTS: Readonly<Record<ZoneKind, number>> = {
  [ZONE_RD]: 0.8,
  [ZONE_RY]: 1.4,
  [ZONE_CD]: 0.8,
  [ZONE_CY]: 1.6,
  [ZONE_I]: 1.0,
  [ZONE_O]: 1.3
};

export interface BuildingLayer {
  readonly group: Group;
  refresh(
    buildings: readonly BuildingTuple[],
    buildingsVersion: number,
    terrain: TerrainData
  ): void;
}

export function createBuildingLayer(tiles: number): BuildingLayer {
  const group = new Group();
  const materials = new Map<string, MeshStandardMaterial>();
  let lastVersion = -1;

  return {
    group,
    refresh(buildings, buildingsVersion, terrain) {
      if (buildingsVersion === lastVersion) return;
      lastVersion = buildingsVersion;
      clearGroup(group);

      for (const tuple of buildings) {
        const cell = tuple[1] ?? 0;
        const kind = (tuple[2] ?? ZONE_RD) as ZoneKind;
        const level = Math.max(1, tuple[3] ?? 1);
        const state = tuple[4] ?? 0;
        const center = zoneCellCenter(terrain, tiles, cell);
        const base = BASE_HEIGHTS[kind] ?? 1;
        // Seviye başına büyüme: seviye 2 → +55%, seviye 3 → +110% boy.
        const fullHeight = base * (1 + (level - 1) * 0.55);
        const height =
          state === 0 ? Math.max(0.25, fullHeight * CONSTRUCTION_HEIGHT_RATIO) : fullHeight;
        const width = 1 - PARCEL_INSET * 2;
        const geometry = new BoxGeometry(width, height, width);
        const material = materialFor(materials, kind, state);
        const mesh = new Mesh(geometry, material);
        mesh.position.set(center.x, center.height + height / 2, center.y);
        mesh.castShadow = true;
        mesh.receiveShadow = false;
        group.add(mesh);
      }
    }
  };
}

function materialFor(
  cache: Map<string, MeshStandardMaterial>,
  kind: ZoneKind,
  state: number
): MeshStandardMaterial {
  const key = `${kind}:${state}`;
  const found = cache.get(key);
  if (found !== undefined) return found;
  let color = FAMILY_COLORS[kind] ?? 0x888888;
  if (state === 0) color = CONSTRUCTION_COLOR;
  else if (state === 2) color = ABANDONED_COLOR;
  const created = new MeshStandardMaterial({ color, roughness: 0.85, metalness: 0 });
  cache.set(key, created);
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

/**
 * Hizmet/altyapı görselleştirme katmanı (M5): serviceCells haritasındaki
 * tesisler tek hücreli kutular (tür rengi ve görüntü boyu tablodandır;
 * sim yok — D-018 three yalnız render). Rozet işaretçileri: yol-cep yok
 * (etkisiz tesis, kırmızı), üretici varken elektriksiz bina (sarı), susuz
 * bina (mavi). Türetilmiş katman: rebuild serviceVersion/buildingsVersion
 * değişince; power/water haritaları snapshot'tan okunur (hash'e girmez).
 * Bellek disiplini: rebuild'de eski geometri dispose edilir.
 */

import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from "three";
import {
  SERVICE_EDUCATION,
  SERVICE_FIRE,
  SERVICE_GARBAGE,
  SERVICE_HEALTH,
  SERVICE_PARK,
  SERVICE_PLANT,
  SERVICE_POLICE,
  SERVICE_PUMP,
  type ServiceKind
} from "../sim-api/commands";
import { zoneCellCenter } from "./zones";
import type { TerrainData } from "../sim/terrain";
import type { BuildingTuple } from "./buildings";

const SERVICE_COLORS: Readonly<Record<ServiceKind, number>> = {
  [SERVICE_POLICE]: 0x3b6ea5,
  [SERVICE_HEALTH]: 0xe4e7ec,
  [SERVICE_FIRE]: 0xd64545,
  [SERVICE_EDUCATION]: 0xd4a017,
  [SERVICE_PARK]: 0x3fa66a,
  [SERVICE_PLANT]: 0x54545c,
  [SERVICE_PUMP]: 0x2f8fbf,
  [SERVICE_GARBAGE]: 0x8a7a55
};

const SERVICE_HEIGHTS: Readonly<Record<ServiceKind, number>> = {
  [SERVICE_POLICE]: 1.4,
  [SERVICE_HEALTH]: 1.7,
  [SERVICE_FIRE]: 1.3,
  [SERVICE_EDUCATION]: 1.5,
  [SERVICE_PARK]: 0.5,
  [SERVICE_PLANT]: 2.0,
  [SERVICE_PUMP]: 1.2,
  [SERVICE_GARBAGE]: 1.1
};

const PARCEL_INSET = 0.18;
const BADGE_LIFT = 0.38;
const BADGE_STEP = 0.34;
const BADGE_NO_ACCESS = 0xe4544a;
const BADGE_NO_POWER = 0xffd54a;
const BADGE_NO_WATER = 0x59b7ff;

export interface ServiceLayer {
  readonly group: Group;
  refresh(
    serviceCells: Uint8Array,
    serviceVersion: number,
    buildings: readonly BuildingTuple[],
    buildingsVersion: number,
    power: Uint8Array,
    water: Uint8Array,
    roads: Uint8Array,
    terrain: TerrainData
  ): void;
}

export function createServiceLayer(tiles: number): ServiceLayer {
  const group = new Group();
  const materials = new Map<number, MeshStandardMaterial>();
  let lastCombo = "";

  return {
    group,
    refresh(serviceCells, serviceVersion, buildings, buildingsVersion, power, water, roads, terrain) {
      const combo = `${serviceVersion}:${buildingsVersion}`;
      if (combo === lastCombo) return;
      lastCombo = combo;
      clearGroup(group, materials);

      let hasPlant = false;
      let hasPump = false;
      for (let cell = 0; tiles * tiles > cell; cell++) {
        const kind = serviceCells[cell] ?? 0;
        if (kind === SERVICE_PLANT) hasPlant = true;
        if (kind === SERVICE_PUMP) hasPump = true;
      }

      for (let cell = 0; tiles * tiles > cell; cell++) {
        const raw = serviceCells[cell] ?? 0;
        if (raw === 0) continue;
        const kind = raw as ServiceKind;
        const center = zoneCellCenter(terrain, tiles, cell);
        const height = SERVICE_HEIGHTS[kind] ?? 1.2;
        const width = 1 - PARCEL_INSET * 2;
        const geometry = new BoxGeometry(width, height, width);
        const mesh = new Mesh(geometry, materialFor(materials, SERVICE_COLORS[kind] ?? 0x888888));
        mesh.position.set(center.x, center.height + height / 2, center.y);
        mesh.castShadow = true;
        group.add(mesh);
        // Etkisizlik rozeti: tesisin yol-cepi yokken işlevi yoktur (FR-SVC-001).
        if (!cellFrontsRoad(roads, cell, tiles)) {
          addBadge(group, materials, center, height, [BADGE_NO_ACCESS]);
        }
      }

      if (hasPlant) {
        for (const building of buildings) {
          const cell = building[1] ?? 0;
          const state = building[4] ?? 0;
          if (state === 2) continue; // terk edilen binada rozet gürültüsü olmasın
          const badges: number[] = [];
          if ((power[cell] ?? 0) !== 1) badges.push(BADGE_NO_POWER);
          if (hasPump && (water[cell] ?? 0) !== 1) badges.push(BADGE_NO_WATER);
          if (badges.length === 0) continue;
          const center = zoneCellCenter(terrain, tiles, cell);
          const height = buildingHeightOf(building);
          addBadge(group, materials, center, height, badges);
        }
      } else if (hasPump) {
        for (const building of buildings) {
          const cell = building[1] ?? 0;
          if ((building[4] ?? 0) === 2) continue;
          if ((water[cell] ?? 0) === 1) continue;
          const center = zoneCellCenter(terrain, tiles, cell);
          addBadge(group, materials, center, buildingHeightOf(building), [BADGE_NO_WATER]);
        }
      }
    }
  };
}

function buildingHeightOf(building: BuildingTuple): number {
  const level = Math.max(1, building[3] ?? 1);
  const base = 0.8 + 0.2 * ((building[2] ?? 1) % 3); // yaklaşık kutu boyu (görsel)
  return base * (1 + (level - 1) * 0.55) + BADGE_LIFT;
}

function addBadge(
  group: Group,
  materials: Map<number, MeshStandardMaterial>,
  center: { readonly x: number; readonly height: number; readonly y: number },
  height: number,
  colors: readonly number[]
): void {
  colors.forEach((color, index) => {
    const geometry = new BoxGeometry(0.46, 0.2, 0.1);
    const badge = new Mesh(geometry, materialFor(materials, color));
    badge.position.set(
      center.x - (index * BADGE_STEP) + 0.1,
      center.height + height + BADGE_LIFT + index * BADGE_STEP,
      center.y
    );
    group.add(badge);
  });
}

function cellFrontsRoad(roads: Uint8Array, cell: number, tiles: number): boolean {
  const x = cell % tiles;
  const y = (cell / tiles) | 0;
  const offsets: readonly [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dx, dy] of offsets) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= tiles || ny >= tiles) continue;
    if (roads[ny * tiles + nx] !== 0) return true;
  }
  return false;
}

function materialFor(cache: Map<number, MeshStandardMaterial>, color: number): MeshStandardMaterial {
  const found = cache.get(color);
  if (found !== undefined) return found;
  const created = new MeshStandardMaterial({
    color,
    roughness: 0.8,
    metalness: 0,
    emissive: color,
    emissiveIntensity: 0.25
  });
  cache.set(color, created);
  return created;
}

function clearGroup(group: Group, materials: Map<number, MeshStandardMaterial>): void {
  for (const child of [...group.children]) {
    if (child instanceof Mesh) {
      child.geometry.dispose();
    }
  }
  group.clear();
  for (const material of materials.values()) material.dispose();
  materials.clear();
}

/**
 * Bina görselleştirme katmanı (M4): kanonik snapshot'taki sayı demetlerinden
 * tek BufferGeometry içindeki özgün cephe/çatı şekilleri — inşaat iskelesi,
 * etkin aile rengi ve terk tonu. Yükseklik zon türü ve seviyeden türetilir (config değil:
 * görüntü boyu, sim yok; D-018 three yalnız render çatısı).
 * Türetilmiş tampon: hash'e girmez; rebuild yalnız buildingsVersion değişince.
 * Bellek disiplini: eski geometri rebuild'de dispose edilir.
 */

import { DynamicDrawUsage, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Object3D } from "three";
import {
  ZONE_CD,
  ZONE_CY,
  ZONE_I,
  ZONE_O,
  ZONE_RD,
  ZONE_RY,
  type ZoneKind
} from "../sim-api/commands";
import { createBuildingGeometry } from "./buildingGeometry";
import { zoneCellCenter } from "./zones";
import type { TerrainData } from "../sim/terrain";

/** Demet düzeni serialize.ts kanonik biçimiyle birebir: [id, cell, kind, level, state, occupancy, readyDay, stressDays]. */
export type BuildingTuple = readonly number[];

const CONSTRUCTION_HEIGHT_RATIO = 0.45;
const PARCEL_INSET = 0.14;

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
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
  const geometries = new Map<string, ReturnType<typeof createBuildingGeometry>>();
  const instance = new Object3D();
  const matrix = new Matrix4();
  let lastVersion = -1;

  return {
    group,
    refresh(buildings, buildingsVersion, terrain) {
      if (buildingsVersion === lastVersion) return;
      lastVersion = buildingsVersion;
      for (const child of group.children) {
        if (child instanceof InstancedMesh) child.dispose();
      }
      group.clear();
      const batches = new Map<string, { kind: ZoneKind; level: number; state: number; cells: number[] }>();
      for (const tuple of buildings) {
        const cell = tuple[1] ?? 0;
        const kind = (tuple[2] ?? ZONE_RD) as ZoneKind;
        const level = Math.max(1, tuple[3] ?? 1);
        const state = tuple[4] ?? 0;
        const key = `${kind}:${level}:${state}`;
        const batch = batches.get(key) ?? { kind, level, state, cells: [] };
        batch.cells.push(cell);
        batches.set(key, batch);
      }
      for (const [key, batch] of batches) {
        let geometry = geometries.get(key);
        if (geometry === undefined) {
          const base = BASE_HEIGHTS[batch.kind] ?? 1;
          const fullHeight = base * (1 + (batch.level - 1) * 0.55);
          const height = batch.state === 0 ? Math.max(0.25, fullHeight * CONSTRUCTION_HEIGHT_RATIO) : fullHeight;
          geometry = createBuildingGeometry({
            kind: batch.kind,
            width: 1 - PARCEL_INSET * 2,
            height,
            state: batch.state,
            level: batch.level
          });
          geometries.set(key, geometry);
        }
        const mesh = new InstancedMesh(geometry, material, batch.cells.length);
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.castShadow = true;
        for (let index = 0; index < batch.cells.length; index++) {
          const cell = batch.cells[index]!;
          const center = zoneCellCenter(terrain, tiles, cell);
          instance.position.set(center.x, center.height, center.y);
          instance.rotation.set(0, (cell % 4) * (Math.PI / 2), 0);
          instance.updateMatrix();
          matrix.copy(instance.matrix);
          mesh.setMatrixAt(index, matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
        group.add(mesh);
      }
    }
  };
}

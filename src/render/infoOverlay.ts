import { Group, Mesh, MeshBasicMaterial } from "three";
import { nodeQuadMesh } from "./roads";
import type { TerrainData } from "../sim/terrain";
import { landValueCells, utilityCells, type InfoViewKind } from "./infoViewData";

const OVERLAY_LIFT = 0.095;
const POWER_SERVED = 0x28c4a8;
const WATER_SERVED = 0x4b9ff5;
const UNSERVED = 0xe4545d;
const LAND_VALUE_COLORS = [0x46327e, 0x365c8d, 0x277f8e, 0x4da36a, 0xb8bd52] as const;

export interface InfoOverlay {
  readonly group: Group;
  refresh(input: InfoOverlayInput): boolean;
  clear(): void;
}

export interface InfoOverlayInput {
  readonly view: InfoViewKind | null;
  readonly roads: Uint8Array;
  readonly zones: Uint8Array;
  readonly serviceCells: Uint8Array;
  readonly power: Uint8Array;
  readonly water: Uint8Array;
  readonly roadsVersion: number;
  readonly zonesVersion: number;
  readonly serviceVersion: number;
  readonly buildingsVersion: number;
  readonly terrain: TerrainData;
}

/** Türetilmiş info-view mesh'i; sim verisini değiştirmez ve hash'e girmez. */
export function createInfoOverlay(tiles: number): InfoOverlay {
  const group = new Group();
  const powerMaterial = createMaterial(POWER_SERVED);
  const waterMaterial = createMaterial(WATER_SERVED);
  const unavailableMaterial = createMaterial(UNSERVED);
  const landMaterials = LAND_VALUE_COLORS.map(createMaterial);
  let lastKey = "";
  let sourceAvailable = false;

  return {
    group,
    refresh(input) {
      const key = `${input.view ?? "off"}:${input.roadsVersion}:${input.zonesVersion}:${input.serviceVersion}:${input.buildingsVersion}`;
      if (key === lastKey) return sourceAvailable;
      clearMeshes();
      lastKey = key;
      sourceAvailable = false;
      if (input.view === null) return false;
      if (input.view === "landValue") {
        const values = landValueCells(tiles, input.roads, input.serviceCells, input.power, input.water);
        const bands: number[][] = [[], [], [], [], []];
        for (let cell = 0; cell < values.length; cell++) {
          bands[Math.min(4, Math.floor((values[cell] ?? 0) / 20))]!.push(cell);
        }
        bands.forEach((cells, index) => addCells(cells, landMaterials[index]!, input.terrain));
        sourceAvailable = true;
        return true;
      }
      const cells = utilityCells(input.view, input.roads, input.zones, input.serviceCells, input.power, input.water);
      sourceAvailable = cells.sourceAvailable;
      if (!sourceAvailable) return false;
      const servedMaterial = input.view === "power" ? powerMaterial : waterMaterial;
      addCells(cells.served, servedMaterial, input.terrain);
      addCells(cells.unserved, unavailableMaterial, input.terrain);
      return true;
    },
    clear
  };

  function clear(): void {
    clearMeshes();
    lastKey = "";
    sourceAvailable = false;
  }

  function clearMeshes(): void {
    for (const child of [...group.children]) {
      if (child instanceof Mesh) child.geometry.dispose();
    }
    group.clear();
  }

  function addCells(cells: readonly number[], material: MeshBasicMaterial, terrain: TerrainData): void {
    if (cells.length === 0) return;
    const mesh = nodeQuadMesh(cells, tiles, terrain, material, OVERLAY_LIFT, 0);
    mesh.renderOrder = 3;
    group.add(mesh);
  }
}

function createMaterial(color: number): MeshBasicMaterial {
  return new MeshBasicMaterial({ color, transparent: true, opacity: 0.48, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
}

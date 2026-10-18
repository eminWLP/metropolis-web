/**
 * Yol görselleştirme katmanı (M3): roads durumundan türetilmiş mesh ve fare
 * önizlemesi (ghost). Yol dörtgenleri ARRAZİ MESH'İNİN AYNI KÖŞE DÜĞÜM
 * YÜKSEKLİKLERİNİ kullanır: eğimde araziye tam oturur, komşu hücreler aynı
 * düğümü paylaştığından ara boşluk oluşmaz (M3 kanıtında kutuların yükseklik
 * ortalaması tepede yüzer görünüyordu; bu mimari sorunu kökten kaldırır).
 * Türetilmiş tampondur: hash'e girmez; rebuild yalnız roadsVersion değişince.
 * Bellek disiplini (render AGENTS): eski geometri rebuild'de dispose edilir.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial
} from "three";
import { ROAD_STREET, ROAD_BOULEVARD, type RoadKind } from "../sim-api/commands";
import { HEIGHT_SCALE_M } from "./mapMesh";
import type { TerrainData } from "../sim/terrain";

const ROAD_LIFT = 0.035;
const STRIPE_LIFT = 0.075;
const GHOST_LIFT = 0.12;
const STREET_COLOR = 0x3c4148;
const BOULEVARD_COLOR = 0x2f353c;
const MARKING_COLOR = 0xb9bec6;
const GHOST_VALID = 0x35d07f;
const GHOST_INVALID = 0xe4544a;
/** Beyaz orta şerit hücre kenarlarından bu kadar içeride kalır (0..0.5). */
const STRIPE_INSET = 0.34;

export interface RoadLayer {
  readonly group: Group;
  /** Snapshot geldiğinde çağrılır; sürüm aynıysa dokunmaz. */
  refresh(roads: Uint8Array, roadsVersion: number, terrain: TerrainData): void;
}

export interface RoadGhost {
  readonly group: Group;
  /** Önizleme hücrelerini doğruluk rengiyle gösterir. */
  show(cells: readonly number[], kind: RoadKind, valid: boolean, terrain: TerrainData): void;
  hide(): void;
}

export function createRoadLayer(tiles: number): RoadLayer {
  const group = new Group();
  const streetMaterial = new MeshStandardMaterial({ color: STREET_COLOR, roughness: 0.92, metalness: 0 });
  const boulevardMaterial = new MeshStandardMaterial({ color: BOULEVARD_COLOR, roughness: 0.85, metalness: 0 });
  const markingMaterial = new MeshStandardMaterial({ color: MARKING_COLOR, roughness: 0.7, metalness: 0 });
  let lastVersion = -1;

  return {
    group,
    refresh(roads, roadsVersion, terrain) {
      if (roadsVersion === lastVersion) return;
      lastVersion = roadsVersion;
      clearGroup(group);

      const streets = collectCells(roads, ROAD_STREET);
      const boulevards = collectCells(roads, ROAD_BOULEVARD);
      if (streets.length === 0 && boulevards.length === 0) return;

      if (streets.length > 0) {
        group.add(nodeQuadMesh(streets, tiles, terrain, streetMaterial, ROAD_LIFT, 0));
      }
      if (boulevards.length > 0) {
        group.add(nodeQuadMesh(boulevards, tiles, terrain, boulevardMaterial, ROAD_LIFT, 0));
        group.add(
          nodeQuadMesh(boulevards, tiles, terrain, markingMaterial, STRIPE_LIFT, STRIPE_INSET)
        );
      }
    }
  };
}

export function createRoadGhost(tiles: number): RoadGhost {
  const group = new Group();
  const material = new MeshBasicMaterial({
    color: GHOST_VALID,
    transparent: true,
    opacity: 0.4,
    depthWrite: false
  });

  return {
    group,
    show(cells, _kind, valid, terrain) {
      clearGroup(group);
      if (cells.length === 0) return;
      material.color.setHex(valid ? GHOST_VALID : GHOST_INVALID);
      group.add(nodeQuadMesh(cells, tiles, terrain, material, GHOST_LIFT, 0));
    },
    hide() {
      clearGroup(group);
    }
  };
}

function collectCells(roads: Uint8Array, kind: RoadKind): number[] {
  const cells: number[] = [];
  for (let i = 0; i < roads.length; i++) {
    if (roads[i] === kind) cells.push(i);
  }
  return cells;
}

/**
 * Hücre listesinden tek geometri: her hücre için 4 köşe düğümü (arazi ile
 * aynı yükseklik) + 2 üçgen. inset > 0 ise dörtgen hücre merkezine doğru
 * küçülür (orta şerit); köşeler düğümde olmadığından yükseklik bilinear
 * örneklenir ve yüzeye lift ile oturtulur.
 * M4'te zon katmanı da paylaşımlı köşe düğümleri kullandığından bu yardımcı
 * dışa açıldı (render katman kardeşlik kuralı).
 */
export function nodeQuadMesh(
  cells: readonly number[],
  tiles: number,
  terrain: TerrainData,
  material: MeshStandardMaterial | MeshBasicMaterial,
  lift: number,
  inset: number
): Mesh {
  const nodeCount = terrain.tiles + 1;
  const halfBefore = 0.5 - inset;
  const positions = new Float32Array(cells.length * 4 * 3);
  const indices = new Uint32Array(cells.length * 6);

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i]!;
    const x = cell % tiles;
    const y = (cell / tiles) | 0;
    const base = i * 4;
    if (inset === 0) {
      positions[base * 3] = x - tiles / 2;
      positions[base * 3 + 1] = sampleHeight(terrain, nodeCount, x, y) + lift;
      positions[base * 3 + 2] = y - tiles / 2;
      positions[(base + 1) * 3] = x + 1 - tiles / 2;
      positions[(base + 1) * 3 + 1] = sampleHeight(terrain, nodeCount, x + 1, y) + lift;
      positions[(base + 1) * 3 + 2] = y - tiles / 2;
      positions[(base + 2) * 3] = x - tiles / 2;
      positions[(base + 2) * 3 + 1] = sampleHeight(terrain, nodeCount, x, y + 1) + lift;
      positions[(base + 2) * 3 + 2] = y + 1 - tiles / 2;
      positions[(base + 3) * 3] = x + 1 - tiles / 2;
      positions[(base + 3) * 3 + 1] = sampleHeight(terrain, nodeCount, x + 1, y + 1) + lift;
      positions[(base + 3) * 3 + 2] = y + 1 - tiles / 2;
    } else {
      const x0 = x + 0.5 - halfBefore;
      const x1 = x + 0.5 + halfBefore;
      const y0 = y + 0.5 - halfBefore;
      const y1 = y + 0.5 + halfBefore;
      positions[base * 3] = x0 - tiles / 2;
      positions[base * 3 + 1] = sampleHeightBilinear(terrain, nodeCount, x0, y0) + lift;
      positions[base * 3 + 2] = y0 - tiles / 2;
      positions[(base + 1) * 3] = x1 - tiles / 2;
      positions[(base + 1) * 3 + 1] = sampleHeightBilinear(terrain, nodeCount, x1, y0) + lift;
      positions[(base + 1) * 3 + 2] = y0 - tiles / 2;
      positions[(base + 2) * 3] = x0 - tiles / 2;
      positions[(base + 2) * 3 + 1] = sampleHeightBilinear(terrain, nodeCount, x0, y1) + lift;
      positions[(base + 2) * 3 + 2] = y1 - tiles / 2;
      positions[(base + 3) * 3] = x1 - tiles / 2;
      positions[(base + 3) * 3 + 1] = sampleHeightBilinear(terrain, nodeCount, x1, y1) + lift;
      positions[(base + 3) * 3 + 2] = y1 - tiles / 2;
    }
    indices[i * 6] = base;
    indices[i * 6 + 1] = base + 2;
    indices[i * 6 + 2] = base + 1;
    indices[i * 6 + 3] = base + 1;
    indices[i * 6 + 4] = base + 2;
    indices[i * 6 + 5] = base + 3;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  return mesh;
}

function sampleHeight(terrain: TerrainData, nodeCount: number, nodeX: number, nodeY: number): number {
  return (terrain.heights[nodeY * nodeCount + nodeX] ?? 0) * HEIGHT_SCALE_M;
}

/** Basit iki `<` koruması ile ortak dışa açık yükseklik örneği (M4 binalar). */
export function groundHeightAt(terrain: TerrainData, x: number, y: number): number {
  const nodeCount = terrain.tiles + 1;
  const x0 = Math.max(0, Math.min(nodeCount - 1, Math.floor(x)));
  const y0 = Math.max(0, Math.min(nodeCount - 1, Math.floor(y)));
  const tx = Math.max(0, Math.min(1, x - x0));
  const ty = Math.max(0, Math.min(1, y - y0));
  const h00 = sampleHeight(terrain, nodeCount, x0, y0);
  const h10 = sampleHeight(terrain, nodeCount, Math.min(x0 + 1, nodeCount - 1), y0);
  const h01 = sampleHeight(terrain, nodeCount, x0, Math.min(y0 + 1, nodeCount - 1));
  const h11 = sampleHeight(terrain, nodeCount, Math.min(x0 + 1, nodeCount - 1), Math.min(y0 + 1, nodeCount - 1));
  return (h00 * (1 - tx) + h10 * tx) * (1 - ty) + (h01 * (1 - tx) + h11 * tx) * ty;
}

/** Düğüm ızgarasında bilinear yükseklik (arazi yüzeyine küçük sapma, lift gizler). */
function sampleHeightBilinear(
  terrain: TerrainData,
  nodeCount: number,
  fx: number,
  fy: number
): number {
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const h00 = sampleHeight(terrain, nodeCount, x0, y0);
  const h10 = sampleHeight(terrain, nodeCount, x0 + 1, y0);
  const h01 = sampleHeight(terrain, nodeCount, x0, y0 + 1);
  const h11 = sampleHeight(terrain, nodeCount, x0 + 1, y0 + 1);
  return (h00 * (1 - tx) + h10 * tx) * (1 - ty) + (h01 * (1 - tx) + h11 * tx) * ty;
}

function clearGroup(group: Group): void {
  for (const child of [...group.children]) {
    if (child instanceof Mesh) {
      child.geometry.dispose();
    }
  }
  group.clear();
}

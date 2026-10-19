/**
 * Seed'li arazi mesh'i (FR-MAP-001) — vertex color ramp + grid çizgileri.
 * Türetilmiş geometri: hiçbir sim durumunu kopyalamaz; hash'e girmez.
 */

import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial
} from "three";
import type { TerrainData } from "../sim/terrain";

export const HEIGHT_SCALE_M = 6; // [0,1) → metre: hafif dalgalı görünüm (roads.ts de bunu okur)

const COLOR_LOW = new Color(0x617a46);
const COLOR_HIGH = new Color(0xc4ad72);

export interface TerrainLayer {
  readonly group: Group;
  setDaylight(daylight: number): void;
}

export function createTerrainGroup(terrain: TerrainData): TerrainLayer {
  const tiles = terrain.tiles;
  const nodeCount = tiles + 1;
  const nodeTotal = nodeCount * nodeCount;
  const positions = new Float32Array(nodeTotal * 3);
  const colors = new Float32Array(nodeTotal * 3);

  for (let y = 0; y < nodeCount; y++) {
    for (let x = 0; x < nodeCount; x++) {
      const index = y * nodeCount + x;
      const height = terrain.heights[index] ?? 0;
      positions[index * 3] = x - tiles / 2;
      positions[index * 3 + 1] = height * HEIGHT_SCALE_M;
      positions[index * 3 + 2] = y - tiles / 2;

      const tint = COLOR_LOW.clone().lerp(COLOR_HIGH, height);
      colors[index * 3] = tint.r;
      colors[index * 3 + 1] = tint.g;
      colors[index * 3 + 2] = tint.b;
    }
  }

  const indices: number[] = [];
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const a = y * nodeCount + x;
      const b = a + 1;
      const c = a + nodeCount;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  shadeBySlope(geometry);

  const material = new MeshBasicMaterial({ vertexColors: true, fog: true });
  const surface = new Mesh(geometry, material);
  // WebGL gölge/ışık farkları koyu başlangıç saatinde arazi renklerini eziyordu.
  surface.receiveShadow = false;
  surface.castShadow = false;

  const group = new Group();
  group.add(surface, createTileEdgeLines(terrain));
  return {
    group,
    setDaylight(daylight): void {
      // Emissive renkli zemin karanlık saatlerde okunur kalır; gün doğumunda gerçek palette döner.
      material.color.setScalar(0.55 + 0.45 * Math.max(0, Math.min(1, daylight)));
    }
  };
}

function shadeBySlope(geometry: BufferGeometry): void {
  const colors = geometry.getAttribute("color");
  const normals = geometry.getAttribute("normal");
  for (let index = 0; index < colors.count; index++) {
    const upward = Math.max(0, normals.getY(index));
    const factor = 0.72 + upward * 0.28;
    colors.setXYZ(index, colors.getX(index) * factor, colors.getY(index) * factor, colors.getZ(index) * factor);
  }
  colors.needsUpdate = true;
}

function createTileEdgeLines(terrain: TerrainData): LineSegments {
  // Arazi köşelerinin biraz üstünde karo sınırları: sonraki kilometre
  // taşlarında araç hedeflemesi görünür referans verir.
  const tiles = terrain.tiles;
  const nodeCount = tiles + 1;
  const lift = 0.08;
  const points: number[] = [];
  const pushNode = (x: number, y: number): void => {
    const height = (terrain.heights[y * nodeCount + x] ?? 0) * HEIGHT_SCALE_M + lift;
    points.push(x - tiles / 2, height, y - tiles / 2);
  };

  for (let y = 0; y <= tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      pushNode(x, y);
      pushNode(x + 1, y);
    }
  }
  for (let x = 0; x <= tiles; x++) {
    for (let y = 0; y < tiles; y++) {
      pushNode(x, y);
      pushNode(x, y + 1);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  const material = new LineBasicMaterial({ color: 0x2c3a23, transparent: true, opacity: 0.35 });
  return new LineSegments(geometry, material);
}

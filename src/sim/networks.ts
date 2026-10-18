/**
 * Yol şebeke modeli (M3): bağlantı bileşenleri, kavşak tespiti, kapasite/
 * tıkanıklık formülü ve genişlik-önce en kısa yol. Tamamı saf ve deterministik:
 * komşu tarama sırası sabittir (+x, -x, +y, -y). Üretilen her değer türetilmiştir
 * (hash'e girmez; hash yalnız durumdur — serialize.ts, SYSTEM_SPEC §14).
 * M6'da işe gidiş akışı bu formüllerin üstüne iner; ağırlıklı A* o zaman gelir.
 */

import { ROAD_BOULEVARD, ROAD_NONE, ROAD_STREET, type RoadKind } from "../sim-api/commands";
import { ROAD_CAPACITY_BOULEVARD, ROAD_CAPACITY_STREET, ROAD_CONGESTION_K } from "../sim-api/config";

const NEIGHBOR_X = [1, -1, 0, 0] as const;
const NEIGHBOR_Y = [0, 0, 1, -1] as const;

/** Satır-majör hücre indeksi; çağıran sınır denetimini önceden yapar. */
export function cellIndex(x: number, y: number, tiles: number): number {
  return y * tiles + x;
}

/** Hücre harita içinde mi (indeks hesaplamasından önce kullanılır). */
export function inBounds(x: number, y: number, tiles: number): boolean {
  return x >= 0 && y >= 0 && x < tiles && y < tiles;
}

/** Hücrenin yol türü; harita dışı veya boş hücre ROAD_NONE döner. */
export function roadAt(roads: Uint8Array, tiles: number, x: number, y: number): 0 | RoadKind {
  if (!inBounds(x, y, tiles)) return ROAD_NONE;
  const value = roads[cellIndex(x, y, tiles)];
  if (value === ROAD_STREET) return ROAD_STREET;
  if (value === ROAD_BOULEVARD) return ROAD_BOULEVARD;
  return ROAD_NONE;
}

export interface RoadComponents {
  /** Hücre → bileşen numarası satır-majör; yolda değilse -1. Türetilmiş tampon. */
  readonly labels: Int32Array;
  /** Bulunan bileşen sayısı. */
  readonly count: number;
}

/** 4-komşu bağlantı bileşenleri; stack tabanlı tarar (özyineleme yok). */
export function computeComponents(roads: Uint8Array, tiles: number): RoadComponents {
  const total = tiles * tiles;
  const labels = new Int32Array(total).fill(-1);
  let component = 0;
  const stack: number[] = [];
  for (let i = 0; i < total; i++) {
    if (roads[i] === ROAD_NONE || labels[i] !== -1) continue;
    labels[i] = component;
    stack.push(i);
    while (stack.length > 0) {
      const cell = stack.pop()!;
      const x = cell % tiles;
      const y = (cell / tiles) | 0;
      for (let d = 0; d < NEIGHBOR_X.length; d++) {
        const nx = x + NEIGHBOR_X[d]!;
        const ny = y + NEIGHBOR_Y[d]!;
        if (!inBounds(nx, ny, tiles)) continue;
        const neighbor = cellIndex(nx, ny, tiles);
        if (roads[neighbor] === ROAD_NONE || labels[neighbor] !== -1) continue;
        labels[neighbor] = component;
        stack.push(neighbor);
      }
    }
    component += 1;
  }
  return { labels, count: component };
}

/** Kavşak: kendisi yol ve 4-komşusunun 3+ tanesi yol (yol türü ayırt etmez). */
export function isJunction(roads: Uint8Array, tiles: number, x: number, y: number): boolean {
  if (roadAt(roads, tiles, x, y) === ROAD_NONE) return false;
  let degree = 0;
  for (let d = 0; d < NEIGHBOR_X.length; d++) {
    if (roadAt(roads, tiles, x + NEIGHBOR_X[d]!, y + NEIGHBOR_Y[d]!) !== ROAD_NONE) degree += 1;
  }
  return degree >= 3;
}

/** Yol türünün kapasitesi (taşıma birimi M6 ölçeklemesinde sınanır). */
export function capacityOf(kind: 0 | RoadKind): number {
  switch (kind) {
    case ROAD_STREET:
      return ROAD_CAPACITY_STREET;
    case ROAD_BOULEVARD:
      return ROAD_CAPACITY_BOULEVARD;
    default:
      return 0;
  }
}

/**
 * Tıkanıklık hız katsayısı [0,1]: yük kapasiteyi aşana dek 1; sonra
 * 1 / (1 + K * (load - capacity) / capacity). Kapasitesiz yol yük taşıyamaz (0).
 */
export function speedFactor(load: number, capacity: number): number {
  if (capacity <= 0) return 0;
  if (load <= capacity) return 1;
  const overload = (load - capacity) / capacity;
  return 1 / (1 + ROAD_CONGESTION_K * overload);
}

/**
 * Genişlik-önce en kısa yol: eşit ağırlıklı kafeste optimaldir ve komşu sırası
 * sabit olduğundan eşit maliyetli çözümler arasında da deterministiktir.
 * Döndürülen yol başlangıç ve bitiş hücrelerini içerir; yol yoksa null.
 */
export function findPath(
  roads: Uint8Array,
  tiles: number,
  start: number,
  goal: number
): number[] | null {
  const total = tiles * tiles;
  if (start < 0 || goal < 0 || start >= total || goal >= total) return null;
  if (roads[start] === ROAD_NONE || roads[goal] === ROAD_NONE) return null;
  if (start === goal) return [start];
  const previous = new Int32Array(total).fill(-2);
  previous[start] = -1;
  const queue: number[] = [start];
  let head = 0;
  while (head < queue.length) {
    const cell = queue[head]!;
    head += 1;
    const x = cell % tiles;
    const y = (cell / tiles) | 0;
    for (let d = 0; d < NEIGHBOR_X.length; d++) {
      const nx = x + NEIGHBOR_X[d]!;
      const ny = y + NEIGHBOR_Y[d]!;
      if (!inBounds(nx, ny, tiles)) continue;
      const neighbor = cellIndex(nx, ny, tiles);
      if (roads[neighbor] === ROAD_NONE || previous[neighbor] !== -2) continue;
      previous[neighbor] = cell;
      if (neighbor === goal) {
        const path: number[] = [goal];
        let cursor = goal;
        while (previous[cursor] !== -1) {
          cursor = previous[cursor]!;
          path.push(cursor);
        }
        return path.reverse();
      }
      queue.push(neighbor);
    }
  }
  return null;
}

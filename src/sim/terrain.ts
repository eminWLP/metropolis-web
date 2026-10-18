/**
 * Seed'li arazi (FR-MAP-001) — deterministik value-noise.
 * Sim ana rng'sine DOKUNMAZ: kendi akışı seed'den türetilir (türetilmiş
 * değer hash'e girmez, SYSTEM_SPEC §2.4); aynı seed ile birebir aynı
 * araziyi üretir, bootstrap için M3/M4'te tekrar kullanılabilir.
 */

import { nextU32, seedRng } from "../core/prng";

export interface TerrainData {
  readonly tiles: number;
  /** (tiles+1)^2 köşe yüksekliği, satır-major (y*tiles+x); [0,1) aralığı. */
  readonly heights: Float32Array;
}

const COARSE_STRIDE = 4;
const MAX_TILES = 256;
const U32_SCALE = 1 / 4294967296;

export function generateTerrain(seed: number, tiles: number): TerrainData {
  if (!Number.isInteger(tiles) || tiles < 1 || tiles > MAX_TILES) {
    throw new Error(`generateTerrain: tiles 1..${MAX_TILES} aralığında tam sayı olmalı`);
  }

  // Ana sim akışından bağımsız izole tohumlama (PRNG dizi regresyonunun
  // bozulmaması için sim state.rng'si hiçbir zaman buradan geçmez).
  const rng = seedRng((seed >>> 0) ^ 0x9e3779b9);

  const across = Math.floor(tiles / COARSE_STRIDE) + 2;
  const coarse = new Float32Array(across * across);
  for (let i = 0; i < coarse.length; i++) {
    coarse[i] = nextU32(rng) * U32_SCALE;
  }

  const nodes = (tiles + 1) * (tiles + 1);
  const heights = new Float32Array(nodes);
  const nodeStride = tiles + 1;
  for (let y = 0; y <= tiles; y++) {
    for (let x = 0; x <= tiles; x++) {
      const cx = Math.floor(x / COARSE_STRIDE);
      const cy = Math.floor(y / COARSE_STRIDE);
      const fx = smooth((x % COARSE_STRIDE) / COARSE_STRIDE);
      const fy = smooth((y % COARSE_STRIDE) / COARSE_STRIDE);
      const low = mix(coarseAt(coarse, across, cx, cy), coarseAt(coarse, across, cx + 1, cy), fx);
      const high = mix(coarseAt(coarse, across, cx, cy + 1), coarseAt(coarse, across, cx + 1, cy + 1), fx);
      heights[y * nodeStride + x] = mix(low, high, fy);
    }
  }
  return { tiles, heights };
}

function coarseAt(coarse: Float32Array, across: number, gx: number, gy: number): number {
  const x = Math.min(gx, across - 1);
  const y = Math.min(gy, across - 1);
  return coarse[y * across + x] ?? 0;
}

/** smoothstep — köşelerde ölçülebilir yumuşatma; rasyonel, deterministik. */
function smooth(f: number): number {
  return f * f * (3 - 2 * f);
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

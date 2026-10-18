/**
 * xoshiro128** — deterministik PRNG (SYSTEM_SPEC §2).
 * Durum 4 adet u32; yalnız bitwise + imul kullanılır; platformlar arası aynı sonuç.
 * Çekirdek katmanı: hiçbir src modülünü import etmez (ARCHITECTURE §3).
 */

export type RngState = [number, number, number, number];

const U32_MAX = 4294967296;

function rotl(x: number, k: number): number {
  return ((x << k) | (x >>> (32 - k))) >>> 0;
}

/** seed'i deterministik olarak 4 u32 haline getirir (mix32 zinciri). */
export function seedRng(seed: number): RngState {
  let s = seed >>> 0;
  const out: RngState = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    s = mixU32(s, 0x9e3779b9);
    out[i] = s;
  }
  // tüm sıfır durumu xoshiro için çıkmaz (çözümsüz); bit koyulmalı:
  if (out[0] === 0 && out[1] === 0 && out[2] === 0 && out[3] === 0) {
    out[0] = 1;
  }
  return out;
}

/* mix32'nin yerel kopyası — core içi döngüsel import'u önler. */
function mixU32(state: number, value: number): number {
  let s = state >>> 0;
  s = (s + value) | 0;
  let v = value >>> 0;
  v = Math.imul(v ^ (v >>> 16), 0x21f0aaad);
  v = Math.imul(v ^ (v >>> 15), 0x735a2d97);
  v ^= v >>> 15;
  s = Math.imul(s ^ (s >>> 15), 0x85ebca6b);
  s ^= s >>> 13;
  return (s ^ v) >>> 0;
}

/** Durumu yerinde ilerletir ve u32 sonuç döndürür (allocation yok). */
export function nextU32(rng: RngState): number {
  const result = Math.imul(rotl(Math.imul(rng[0], 5), 7), 9);
  const t = (rng[1] << 9) >>> 0;
  rng[2] = (rng[2] ^ rng[0]) >>> 0;
  rng[3] = (rng[3] ^ rng[1]) >>> 0;
  rng[1] = (rng[1] ^ rng[2]) >>> 0;
  rng[0] = (rng[0] ^ rng[3]) >>> 0;
  rng[2] = (rng[2] ^ t) >>> 0;
  rng[3] = rotl(rng[3], 11);
  return result >>> 0;
}

/** [0,1) aralığı; bölme yalnız burada ve deterministik. */
export function nextFloat01(rng: RngState): number {
  return nextU32(rng) / U32_MAX;
}

/** [0, bound) tam sayı; mod önyargısını reddetme ile giderir. */
export function nextIntBelow(rng: RngState, bound: number): number {
  if (bound <= 0 || !Number.isInteger(bound)) {
    throw new Error("nextBelow: bound pozitif tam sayı olmalı");
  }
  const threshold = U32_MAX - (U32_MAX % bound);
  for (;;) {
    const draw = nextU32(rng);
    if (draw < threshold) {
      return draw % bound;
    }
  }
}

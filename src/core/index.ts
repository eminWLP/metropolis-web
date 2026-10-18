/** Saf çekirdek yardımcıları; hiçbir katmanı import etmez (ARCHITECTURE §3). */

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/**
 * 32-bit karışım adımı; M1'deki PRNG ve hash altyapısı bunun üzerine kurulur.
 * Yalnız bitwise + imul kullanır (SYSTEM_SPEC §2: hot path'te transendental yok).
 */
export function mix32(state: number, value: number): number {
  let s = state >>> 0;
  s = (s + 0x9e3779b9) | 0;
  let v = value >>> 0;
  v = Math.imul(v ^ (v >>> 16), 0x21f0aaad);
  v = Math.imul(v ^ (v >>> 15), 0x735a2d97);
  v ^= v >>> 15;
  s = Math.imul(s ^ (s >>> 15), 0x85ebca6b);
  s ^= s >>> 13;
  return (s ^ v) >>> 0;
}

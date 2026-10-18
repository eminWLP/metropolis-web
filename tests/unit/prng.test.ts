import { describe, expect, it } from "vitest";
import { nextFloat01, nextIntBelow, nextU32, seedRng } from "../../src/core/prng";

/* İlk doğrulama koşusunun GERÇEK çıktısı (2026-10-18, M1) — seed 1 için ilk
   üç u32. Güncelleme yalnız PRNG algoritmasında kasıtlı değişiklikte ve
   gerekçe kaydıyla olur (NFR-DET-001). */
const P1 = 749365108;
const P2 = 3281746693;
const P3 = 1875652855;

describe("xoshiro128** PRNG", () => {
  it("aynı seed aynı diziyi üretir (replay determinizmi)", () => {
    const a = seedRng(1234);
    const b = seedRng(1234);
    const drawsA: number[] = [];
    const drawsB: number[] = [];
    for (let i = 0; i < 32; i++) {
      drawsA.push(nextU32(a));
      drawsB.push(nextU32(b));
    }
    expect(drawsA).toEqual(drawsB);
  });

  it("farklı seed farklı diziler üretir", () => {
    const a = seedRng(1);
    const b = seedRng(2);
    const drawsA = [nextU32(a), nextU32(a), nextU32(a)];
    const drawsB = [nextU32(b), nextU32(b), nextU32(b)];
    expect(drawsA).not.toEqual(drawsB);
  });

  it("u32 çıktılar [0, 2^32) aralığında kalır", () => {
    const rng = seedRng(99);
    for (let i = 0; i < 1000; i++) {
      const value = nextU32(rng);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(4294967296);
    }
  });

  it("nextFloat01 [0,1) aralığında", () => {
    const rng = seedRng(5);
    for (let i = 0; i < 1000; i++) {
      const value = nextFloat01(rng);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("nextIntBelow sonuçları [0, bound) aralığında ve tüm değerleri kapatır", () => {
    const rng = seedRng(77);
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const value = nextIntBelow(rng, 6);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(6);
      seen.add(value);
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("nextIntBelow(1) her zaman 0 döner", () => {
    const rng = seedRng(3);
    for (let i = 0; i < 50; i++) {
      expect(nextIntBelow(rng, 1)).toBe(0);
    }
  });

  it("seed 1 için ilk üç u32 kilitli (PRNG dizi regresyonu)", () => {
    const rng = seedRng(1);
    expect([nextU32(rng), nextU32(rng), nextU32(rng)]).toEqual([P1, P2, P3]);
  });
});

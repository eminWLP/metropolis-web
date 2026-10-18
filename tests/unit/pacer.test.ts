import { describe, expect, it } from "vitest";
import { MAX_TICKS_PER_FRAME, createPacer } from "../../src/app/pacer";
import { TICK_MS } from "../../src/sim-api/config";

describe("hız temelli pacer", () => {
  it("1× hızda 100 ms → 1 tick; kesir bir Sonraki çağrıya taşınır", () => {
    const pacer = createPacer();
    expect(pacer.stepFor(100, 1)).toBe(1);
    expect(pacer.stepFor(50, 1)).toBe(0); // 50 ms'te tick yok, atık taşınır
    expect(pacer.stepFor(50, 1)).toBe(1); // taşınan 50 + 50 → 1 tick
  });

  it("hızla orantılı: 2× hızda 100 ms → 2 tick", () => {
    const pacer = createPacer();
    expect(pacer.stepFor(100, 2)).toBe(2);
  });

  it("hız 0 → tick yok ve birikmiş atık sıfırlanır", () => {
    const pacer = createPacer();
    pacer.stepFor(99, 1); // 99 ms atık birikir
    expect(pacer.stepFor(10, 0)).toBe(0);
    expect(pacer.stepFor(1, 1)).toBe(0); // atık gitti; 1 ms yetmez
  });

  it("kare başına üst sınır: 5 saniyelik gecikme tek karede 12 tick'i aşamaz", () => {
    const pacer = createPacer();
    const burst = pacer.stepFor(5000, 3); // 5000 ms × 3 → 150 tick isterdi
    expect(burst).toBe(MAX_TICKS_PER_FRAME);
    expect(burst).toBeLessThanOrEqual(12);
  });

  it("negatif ve sıfır süre tick üretmez", () => {
    const pacer = createPacer();
    expect(pacer.stepFor(0, 3)).toBe(0);
    expect(pacer.stepFor(-5, 1)).toBe(0);
  });

  it("reset: birikmiş atığı siler", () => {
    const pacer = createPacer();
    pacer.stepFor(99, 1);
    pacer.reset();
    expect(pacer.stepFor(1, 1)).toBe(0);
  });

  it("tick eşiği tam TICK_MS tabanlıdır (100 ms)", () => {
    expect(TICK_MS).toBe(100);
  });
});

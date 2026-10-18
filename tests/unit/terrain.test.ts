import { describe, expect, it } from "vitest";
import { generateTerrain } from "../../src/sim/terrain";

describe("seed'li arazi (FR-MAP-001)", () => {
  it("aynı seed + boyut → birebir aynı yükseklikler", () => {
    const a = generateTerrain(42, 8);
    const b = generateTerrain(42, 8);
    expect([...a.heights]).toEqual([...b.heights]);
    expect(a.tiles).toBe(8);
  });

  it("farklı seed → farklı alan", () => {
    const a = generateTerrain(1, 8);
    const b = generateTerrain(2, 8);
    expect([...a.heights]).not.toEqual([...b.heights]);
  });

  it("yükseklikler [0,1) aralığında (1000 düğüm örnekle)", () => {
    const terrain = generateTerrain(7, 30);
    expect(terrain.heights.length).toBe((30 + 1) * (30 + 1));
    for (const value of terrain.heights) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("4×4 ve 8×8 düğüm sayısı (tiles+1)^2 doğrulanır", () => {
    expect(generateTerrain(42, 4).heights.length).toBe(25);
    expect(generateTerrain(42, 8).heights.length).toBe(81);
  });

  it("geçersiz boyut reddedilir", () => {
    expect(() => generateTerrain(1, 0)).toThrow(/tiles/);
    expect(() => generateTerrain(1, 1.5)).toThrow(/tiles/);
    expect(() => generateTerrain(1, 257)).toThrow(/tiles/);
  });

  it("yaşanan en küçük ve en büyük boyutlar uç değer kabulü (1 ve 256)", () => {
    expect(generateTerrain(3, 1).heights.length).toBe(4);
    expect(generateTerrain(3, 256).heights.length).toBe(257 * 257);
  });
});

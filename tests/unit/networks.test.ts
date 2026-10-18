import { describe, expect, it } from "vitest";
import {
  capacityOf,
  cellIndex,
  computeComponents,
  findPath,
  inBounds,
  isJunction,
  roadAt,
  speedFactor
} from "../../src/sim/networks";
import { ROAD_CAPACITY_BOULEVARD, ROAD_CAPACITY_STREET } from "../../src/sim-api/config";

const TILES = 4;

function roadMap(cells: number[], kind = 1, tiles = TILES): Uint8Array {
  const roads = new Uint8Array(tiles * tiles);
  for (const cell of cells) roads[cell] = kind;
  return roads;
}

describe("yol şebeke geometrisi (M3)", () => {
  it("satır-majör indeks ve sınır denetimi", () => {
    expect(cellIndex(3, 1, 4)).toBe(7);
    expect(inBounds(0, 0, 4)).toBe(true);
    expect(inBounds(4, 0, 4)).toBe(false);
    expect(inBounds(-1, 2, 4)).toBe(false);
  });

  it("roadAt: harita dışı ve boş hücre ROAD_NONE döner", () => {
    const roads = roadMap([0], 2);
    expect(roadAt(roads, 4, 0, 0)).toBe(2);
    expect(roadAt(roads, 4, 1, 0)).toBe(0);
    expect(roadAt(roads, 4, 9, 0)).toBe(0);
    expect(roadAt(roads, 4, 0, -1)).toBe(0);
  });

  it("computeComponents: bağlı ağ tek bileşen, kopuk ikinci ada ayrı", () => {
    // [0,1,2] üst sıra + [5,9] dikey uzantı (1'in altı ve 5'in altı) → bağlı.
    const connected = roadMap([0, 1, 2, 5, 9]);
    const a = computeComponents(connected, TILES);
    expect(a.count).toBe(1);
    expect(a.labels[0]).toBe(0);
    expect(a.labels[9]).toBe(0);

    const islanded = roadMap([0, 1, 2, 15]);
    const b = computeComponents(islanded, TILES);
    expect(b.count).toBe(2);
    expect(b.labels[15]).toBe(1);
    expect(b.labels[0]).toBe(0);
  });

  it("computeComponents: yolda olmayan hücre -1", () => {
    const result = computeComponents(roadMap([0]), TILES);
    expect(result.labels[5]).toBe(-1);
  });

  it("isJunction: T kavşağında doğru, düz segment ve köşede yanlış", () => {
    // T kavşağı: [0,1,2] üst sıra, 1'den dikey [5,9].
    const tJunction = roadMap([0, 1, 2, 5, 9]);
    expect(isJunction(tJunction, TILES, 1, 0)).toBe(true);
    // Kesik uç: derece 1.
    expect(isJunction(tJunction, TILES, 0, 0)).toBe(false);
    // L köşesi: [2,6,10] dikey iniş — hücre 2 derece 2.
    const corner = roadMap([0, 1, 2, 6, 10]);
    expect(isJunction(corner, TILES, 2, 0)).toBe(false);
    // Düz yol ortası: [4,5,6].
    expect(isJunction(roadMap([4, 5, 6]), TILES, 1, 1)).toBe(false);
  });

  it("isJunction: yol olmayan hücrede ölçüm diye sorulmaz", () => {
    expect(isJunction(roadMap([0, 1, 2]), TILES, 3, 3)).toBe(false);
  });
});

describe("kapasite ve tıkanıklık formülü (M3)", () => {
  it("capacityOf yol türüne göre sabittir", () => {
    expect(capacityOf(0)).toBe(0);
    expect(capacityOf(1)).toBe(ROAD_CAPACITY_STREET);
    expect(capacityOf(2)).toBe(ROAD_CAPACITY_BOULEVARD);
  });

  it("speedFactor: kapasiteye kadar tam hız", () => {
    expect(speedFactor(0, 200)).toBe(1);
    expect(speedFactor(200, 200)).toBe(1);
    expect(speedFactor(100, 0)).toBe(0);
  });

  it("speedFactor: aşım arttıkça deterministik düşer", () => {
    // 2× aşım: 1 / (1 + K*2)  = 1 / 5 (K = ROAD_CONGESTION_K)
    expect(speedFactor(600, 200)).toBeCloseTo(0.2, 10);
    // 1× aşım: 1 / (1 + K) = 1 / 3
    expect(speedFactor(400, 200)).toBeCloseTo(1 / 3, 10);
    expect(speedFactor(600, 200)).toBeLessThan(speedFactor(400, 200));
  });
});

describe("yol rotası (M3, eşit ağırlıklı BFS)", () => {
  it("düz yolda sıra üst üste yürür", () => {
    const path = findPath(roadMap([0, 1, 2, 3]), TILES, 0, 3);
    expect(path).toEqual([0, 1, 2, 3]);
  });

  it("L yolunda köşeden döner", () => {
    const path = findPath(roadMap([0, 1, 2, 6, 10]), TILES, 0, 10);
    expect(path).toEqual([0, 1, 2, 6, 10]);
  });

  it("eşit maliyetli çözümde komşu sırası sonucu sabitler", () => {
    // 2×2 blok: 5→10'a iki eşit yol (yok 6 üzerinden) — +x önceliğiyle 5,6,10.
    const path = findPath(roadMap([5, 6, 9, 10]), TILES, 5, 10);
    expect(path).toEqual([5, 6, 10]);
  });

  it("kopuk ağda yol null döner", () => {
    expect(findPath(roadMap([0, 1, 15]), TILES, 0, 15)).toBeNull();
  });

  it("yol olmayan uç noktada yol null döner", () => {
    expect(findPath(roadMap([0, 1, 2, 3]), TILES, 4, 0)).toBeNull();
    expect(findPath(roadMap([0, 1, 2, 3]), TILES, 0, 15)).toBeNull();
  });

  it("uçlar harita dışındaysa null döner", () => {
    expect(findPath(roadMap([0, 1, 2, 3]), TILES, -1, 3)).toBeNull();
    expect(findPath(roadMap([0, 1, 2, 3]), TILES, 0, 17)).toBeNull();
  });

  it("başlangıç = bitiş: tek hücvelik yol", () => {
    expect(findPath(roadMap([7]), TILES, 7, 7)).toEqual([7]);
  });

  it("cadde ve sokak aynı şebekede bağlı sayılır", () => {
    const roads = new Uint8Array(TILES * TILES);
    roads[0] = 1;
    roads[1] = 2;
    const path = findPath(roads, TILES, 0, 1);
    expect(path).toEqual([0, 1]);
  });
});

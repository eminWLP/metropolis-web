import { describe, expect, it } from "vitest";
import { dailyProgram } from "../../src/core/program";

/**
 * FR-CIT-002 günlük program saf modülü: determinizm (aynı hane+gün → aynı
 * tür), dağılım (üç tür de görünürlük), ağırlık kapısı ve esneklik.
 */
const WEIGHTS = { work: 60, school: 20, home: 20 };

describe("core günlük program", () => {
  it("aynı hane ve gün her zaman aynı programı üretir (100 örnek)", () => {
    for (let sample = 0; sample < 100; sample++) {
      const first = dailyProgram(sample + 1, sample, WEIGHTS);
      const second = dailyProgram(sample + 1, sample, WEIGHTS);
      expect(second).toBe(first);
    }
  });

  it("günler ilerledikçe dağılımda üç program türü de görünür", () => {
    const seen = new Set<string>();
    for (let day = 0; day < 5000; day++) {
      seen.add(dailyProgram(7, day, WEIGHTS));
    }
    expect(seen).toEqual(new Set(["work", "school", "home"]));
  });

  it("toplamı sıfır ağırlık açıkça hata döner", () => {
    expect(() => dailyProgram(1, 0, { work: 0, school: 0, home: 0 })).toThrow(/ağırlık toplamı/);
  });

  it("ağırlık değişince sonuç değişebilir: work 1000 → her gün iş", () => {
    for (let day = 0; day < 200; day++) {
      expect(dailyProgram(3, day, { work: 1000, school: 0, home: 0 })).toBe("work");
    }
  });

  it("hane kimliği girdiyi etkiler: aynı günde farklı haneler ayrışabilir", () => {
    const kinds = new Set<string>();
    for (let householdId = 1; householdId <= 200; householdId++) {
      kinds.add(dailyProgram(householdId, 42, WEIGHTS));
    }
    expect(kinds.size).toBeGreaterThan(1);
  });
});

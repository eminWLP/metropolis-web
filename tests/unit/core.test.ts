import { describe, expect, it } from "vitest";
import { clamp, mix32 } from "../../src/core";

describe("clamp", () => {
  it("üst sınırı aşan değeri sabitler", () => {
    expect(clamp(150, 0, 100)).toBe(100);
  });

  it("alt sınırın altına inen değeri sabitler", () => {
    expect(clamp(-5, 0, 100)).toBe(0);
  });

  it("aralık içindeki değeri değiştirmez", () => {
    expect(clamp(42, 0, 100)).toBe(42);
  });

  it("sınır değerlerde kendini döndürür", () => {
    expect(clamp(0, 0, 100)).toBe(0);
    expect(clamp(100, 0, 100)).toBe(100);
  });
});

describe("mix32", () => {
  it("aynı girdiyle aynı karışımı üretir (determinizm)", () => {
    expect(mix32(1, 42)).toBe(mix32(1, 42));
  });

  it("farklı girdiler farklı karışım üretir", () => {
    expect(mix32(1, 42)).not.toBe(mix32(1, 43));
  });

  it("çıktı her zaman 32-bit işaretsiz aralığındadır", () => {
    const value = mix32(0xfeedbeef, 0x12345678);
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThanOrEqual(0xffffffff);
  });
});

import { describe, expect, it } from "vitest";
import { fnv1a64, fnv1a64Text } from "../../src/core/hash";

describe("FNV-1a 64 hash", () => {
  it("bilinen standart vektörleri doğrular", () => {
    // FNV-1a 64 resmi test vektörleri: boş metin, "a", "foobar".
    expect(fnv1a64Text("")).toBe("cbf29ce484222325");
    expect(fnv1a64Text("a")).toBe("af63dc4c8601ec8c");
    expect(fnv1a64Text("foobar")).toBe("85944171f73967e8");
  });

  it("byte dizisi girişi metin girişi ile aynı sonucu verir", () => {
    const bytes = new TextEncoder().encode("foobar");
    expect(fnv1a64(bytes)).toBe("85944171f73967e8");
  });

  it("çıktı 16 haneli alt-altı hex'tir", () => {
    const hash = fnv1a64Text("Metropolis Web");
    expect(hash).toHaveLength(16);
    expect(/^[0-9a-f]{16}$/.test(hash)).toBe(true);
  });
});

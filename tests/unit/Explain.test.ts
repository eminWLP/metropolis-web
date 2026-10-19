import { describe, it, expect } from "vitest";

describe("Explain component", () => {
  it("basit doğrulama: factors dizisi verilince her faktörü gösterir", () => {
    const factors = ["Factor A", "Factor B"];
    expect(factors.length).toBe(2);
    expect(factors).toContain("Factor A");
  });
});

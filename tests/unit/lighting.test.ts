import { describe, expect, it } from "vitest";
import { createLighting } from "../../src/render/lighting";

describe("şehir ışıklandırması", () => {
  it("gece koşulunda araziyi okuyacak dolgu ışığını korur", () => {
    const rig = createLighting(16);
    const daylight = rig.updateForDayFraction(0);
    expect(daylight).toBe(0);
    expect(rig.hemi.intensity).toBe(0.95);
    expect(rig.ambient.intensity).toBe(0.78);
    rig.dispose();
  });
});

import { describe, expect, it } from "vitest";
import { ZONE_CD, ZONE_I, ZONE_O, ZONE_RD, ZONE_RY } from "../../src/sim-api/commands";
import { createBuildingGeometry } from "../../src/render/buildingGeometry";

describe("özgün bina geometri üretimi", () => {
  it("konut, ticaret, sanayi ve ofis farklı cephe/çatı ayrıntıları üretir", () => {
    const kinds = [ZONE_RD, ZONE_CD, ZONE_I, ZONE_O] as const;
    const counts = kinds.map((kind) => {
      const geometry = createBuildingGeometry({ kind, width: 0.72, height: 1.6, state: 1, level: 2 });
      const positionCount = geometry.getAttribute("position").count;
      geometry.dispose();
      return positionCount;
    });
    expect(new Set(counts).size).toBeGreaterThan(1);
    expect(counts.every((count) => count > 100)).toBe(true);
  });

  it("yapı yüksekliği ve parsel sınırı geometri bounds içinde kalır", () => {
    const geometry = createBuildingGeometry({ kind: ZONE_RY, width: 0.72, height: 2.4, state: 1, level: 3 });
    expect(geometry.boundingBox).not.toBeNull();
    expect(geometry.boundingBox!.min.y).toBeGreaterThanOrEqual(0);
    expect(geometry.boundingBox!.max.y).toBeCloseTo(2.4, 4);
    expect(geometry.boundingBox!.max.x - geometry.boundingBox!.min.x).toBeLessThan(0.8);
    geometry.dispose();
  });

  it("yüzey normal yönleri dışa bakar", () => {
    const geometry = createBuildingGeometry({ kind: ZONE_O, width: 0.72, height: 1.5, state: 1, level: 2 });
    const normals = geometry.getAttribute("normal");
    expect(normals.getY(16)).toBeGreaterThan(0.9);
    expect(normals.getZ(0)).toBeLessThan(-0.9);
    geometry.dispose();
  });

  it("inşaat ve terk durumları kendi yüzey renklerini taşır", () => {
    const construction = createBuildingGeometry({ kind: ZONE_O, width: 0.72, height: 1.4, state: 0, level: 2 });
    const abandoned = createBuildingGeometry({ kind: ZONE_O, width: 0.72, height: 1.4, state: 2, level: 2 });
    expect(distinctColors(construction)).toBeGreaterThan(1);
    expect(distinctColors(abandoned)).toBeGreaterThan(1);
    expect(abandoned.getAttribute("color").count).toBe(abandoned.getAttribute("position").count);
    construction.dispose();
    abandoned.dispose();
  });
});

function distinctColors(geometry: ReturnType<typeof createBuildingGeometry>): number {
  const colors = geometry.getAttribute("color");
  const distinct = new Set<string>();
  for (let index = 0; index < colors.count; index++) {
    distinct.add(`${colors.getX(index).toFixed(4)}:${colors.getY(index).toFixed(4)}:${colors.getZ(index).toFixed(4)}`);
  }
  return distinct.size;
}

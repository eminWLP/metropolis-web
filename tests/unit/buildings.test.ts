import { InstancedMesh, Mesh } from "three";
import { describe, expect, it } from "vitest";
import { ZONE_RD } from "../../src/sim-api/commands";
import { createBuildingLayer } from "../../src/render/buildings";
import { generateTerrain } from "../../src/sim/terrain";

describe("bina render katmanı", () => {
  it("bina demetini tek optimize mesh'e çevirir ve sürüm kapısını uygular", () => {
    const layer = createBuildingLayer(16);
    const terrain = generateTerrain(42, 16);
    const buildings = [[1, 18, ZONE_RD, 2, 1, 4, 2, 0]] as const;
    layer.refresh(buildings, 1, terrain);
    expect(layer.group.children).toHaveLength(1);
    expect(layer.group.children[0]).toBeInstanceOf(Mesh);
    const originalGeometry = (layer.group.children[0] as Mesh).geometry;
    const originalMesh = layer.group.children[0] as InstancedMesh;
    let instanceDisposed = false;
    originalMesh.addEventListener("dispose", () => { instanceDisposed = true; });
    expect(originalGeometry.getAttribute("color").count).toBeGreaterThan(100);
    layer.refresh([], 1, terrain);
    expect(layer.group.children[0]).toBeInstanceOf(Mesh);
    layer.refresh(buildings, 2, terrain);
    expect((layer.group.children[0] as Mesh).geometry).toBe(originalGeometry);
    expect(instanceDisposed).toBe(true);
    layer.refresh([], 3, terrain);
    expect(layer.group.children).toHaveLength(0);
  });
});

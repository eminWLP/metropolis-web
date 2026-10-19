import { describe, expect, it } from "vitest";
import { Color, Mesh, MeshBasicMaterial } from "three";
import { createTerrainGroup } from "../../src/render/mapMesh";
import { generateTerrain } from "../../src/sim/terrain";

describe("arazi görsel katmanı", () => {
  it("yükseklik rengi aydınlık aralıkta kalır ve arazi ışık hesabına bağlı değildir", () => {
    const layer = createTerrainGroup(generateTerrain(42, 16));
    const group = layer.group;
    const surface = group.children[0];
    expect(surface).toBeInstanceOf(Mesh);
    const mesh = surface as Mesh;
    expect(mesh.material).toBeInstanceOf(MeshBasicMaterial);
    const material = mesh.material as MeshBasicMaterial;
    expect(material.vertexColors).toBe(true);
    expect(mesh.receiveShadow).toBe(false);
    const colors = mesh.geometry.getAttribute("color");
    expect(colors.getX(0)).toBeGreaterThan(0);
    layer.setDaylight(0);
    expect(material.color.r).toBeCloseTo(0.55);
    layer.setDaylight(1);
    expect(material.color.r).toBeCloseTo(1);
    const lowLayer = createTerrainGroup({ tiles: 1, heights: new Float32Array(4) });
    const highLayer = createTerrainGroup({ tiles: 1, heights: new Float32Array(4).fill(1) });
    const lowMesh = lowLayer.group.children[0] as Mesh;
    const highMesh = highLayer.group.children[0] as Mesh;
    expect(lowMesh.geometry.getAttribute("color").getX(0)).toBeCloseTo(new Color(0x617a46).r);
    expect(highMesh.geometry.getAttribute("color").getX(0)).toBeCloseTo(new Color(0xc4ad72).r);
  });
});

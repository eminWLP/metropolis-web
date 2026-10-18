import { describe, expect, it } from "vitest";
import { composeRoadCommand, nextTool, segmentCells } from "../../src/app/roadTool";

const TILES = 16;

describe("yol aracı mantığı (M3)", () => {
  it("segmentCells: tek hücre tek eleman", () => {
    expect(segmentCells({ x: 3, y: 4 }, { x: 3, y: 4 }, TILES)).toEqual([4 * TILES + 3]);
  });

  it("segmentCells: yatay önce, sonra dikey (L yolu)", () => {
    expect(segmentCells({ x: 0, y: 0 }, { x: 2, y: 2 }, TILES)).toEqual([
      0, // (0,0)
      1, // (1,0)
      2, // (2,0)
      18, // (2,1)
      34 // (2,2)
    ]);
  });

  it("segmentCells: ters yön (küçülen x, y sabit)", () => {
    expect(segmentCells({ x: 5, y: 5 }, { x: 3, y: 5 }, TILES)).toEqual([85, 84, 83]);
  });

  it("composeRoadCommand: geçerli sokak komutu derlenir", () => {
    const result = composeRoadCommand({ id: "r1", tick: 0, tool: "street", cells: [0, 1], tiles: TILES });
    if (!result.ok) throw new Error("beklenmedik ret");
    expect(result.command.type).toBe("BUILD_ROAD");
    expect(result.command.payload).toEqual({ cells: [0, 1], kind: 1 });
  });

  it("composeRoadCommand: cadde kind 2 taşır", () => {
    const result = composeRoadCommand({ id: "r2", tick: 0, tool: "boulevard", cells: [0], tiles: TILES });
    if (!result.ok) throw new Error("beklenmedik ret");
    expect(result.command.type).toBe("BUILD_ROAD");
    expect(result.command.payload.kind).toBe(2);
  });

  it("composeRoadCommand: silme komutu REMOVE_ROAD olarak derlenir", () => {
    const result = composeRoadCommand({ id: "r3", tick: 0, tool: "clear", cells: [7, 8], tiles: TILES });
    if (!result.ok) throw new Error("beklenmedik ret");
    expect(result.command.type).toBe("REMOVE_ROAD");
    expect(result.command.payload.cells).toEqual([7, 8]);
  });

  it("composeRoadCommand: harita dışı hücre kurala göre ret metni döndürür", () => {
    const result = composeRoadCommand({
      id: "r4",
      tick: 0,
      tool: "street",
      cells: [0, TILES * TILES],
      tiles: TILES
    });
    expect(result).toMatchObject({ ok: false, reason: `hücre dış aralık: ${TILES * TILES}` });
  });

  it("nextTool Tab sırasını döndürür: sokak → cadde → sil → sokak", () => {
    expect(nextTool("street")).toBe("boulevard");
    expect(nextTool("boulevard")).toBe("clear");
    expect(nextTool("clear")).toBe("street");
  });
});

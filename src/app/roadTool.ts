/**
 * Yol aracı mantığı (M3): fare sürüklemesinden hücre yolu türetme, komut
 * derleme ve paylaşımlı saf doğrulama ile ön-onay. Saf kalır (three yok):
 * konsol testleri bu modülü doğrudan sınar; D-013 (önce rules, sonra sim).
 */

import { validateCommand, type CommandBounds } from "../core/rules";
import { MAX_ROAD_CELLS, MAX_ZONE_CELLS } from "../sim-api/config";

export type RoadToolName = "street" | "boulevard" | "clear";

/** Araç sırası: sokak → cadde → sil (HUD etiketi ve Tab döngüsü ortak). */
const TOOL_LADDER: readonly RoadToolName[] = ["street", "boulevard", "clear"];

export interface RoadTool {
  readonly name: RoadToolName;
}

/** Köşe dönüşlü (L) yol: yatay önce, sonra dikey; uçlar dahil. */
export function segmentCells(
  from: { readonly x: number; readonly y: number },
  to: { readonly x: number; readonly y: number },
  tiles: number
): number[] {
  const cells: number[] = [];
  const push = (x: number, y: number): void => {
    const index = y * tiles + x;
    if (cells[cells.length - 1] !== index) cells.push(index);
  };
  const stepX = from.x <= to.x ? 1 : -1;
  const stepY = from.y <= to.y ? 1 : -1;
  let x = from.x;
  while (x !== to.x) {
    push(x, from.y);
    x += stepX;
  }
  let y = from.y;
  while (true) {
    push(to.x, y);
    if (y === to.y) break;
    y += stepY;
  }
  return cells;
}

export interface ComposedCommand {
  readonly ok: true;
  readonly command: {
    readonly id: string;
    readonly tick: number;
    readonly type: "BUILD_ROAD" | "REMOVE_ROAD";
    readonly payload: { readonly cells?: number[]; readonly kind?: 1 | 2 };
  };
}

export interface ComposedRejection {
  readonly ok: false;
  readonly reason: string;
}

/** Sürükleme sonunda tek komutu derler; reddedilirse kural sebep metnini taşır. */
export function composeRoadCommand(
  input: Readonly<{
    id: string;
    tick: number;
    tool: RoadToolName;
    cells: readonly number[];
    tiles: number;
  }>
): ComposedCommand | ComposedRejection {
  const bounds: CommandBounds = {
    cellCount: input.tiles * input.tiles,
    maxRoadCells: MAX_ROAD_CELLS,
    maxZoneCells: MAX_ZONE_CELLS
  };
  if (input.tool === "clear") {
    const raw = { id: input.id, tick: input.tick, type: "REMOVE_ROAD", payload: { cells: [...input.cells] } };
    const validated = validateCommand(raw, bounds);
    return validated.ok
      ? { ok: true, command: { id: input.id, tick: input.tick, type: "REMOVE_ROAD", payload: { cells: [...input.cells] } } }
      : { ok: false, reason: validated.detail };
  }
  const kind: 1 | 2 = input.tool === "boulevard" ? 2 : 1;
  const raw = { id: input.id, tick: input.tick, type: "BUILD_ROAD", payload: { cells: [...input.cells], kind } };
  const validated = validateCommand(raw, bounds);
  return validated.ok
    ? { ok: true, command: { id: input.id, tick: input.tick, type: "BUILD_ROAD", payload: { cells: [...input.cells], kind } } }
    : { ok: false, reason: validated.detail };
}

export const ROAD_TOOL_KEYS: Readonly<Record<string, RoadToolName>> = {
  KeyK: "street",
  KeyB: "boulevard",
  KeyX: "clear"
};

/** Klavyede döngülü araç seçimi (HUD etiketiyle eşleşir). */
export function nextTool(current: RoadToolName): RoadToolName {
  const index = TOOL_LADDER.indexOf(current);
  const target = (index + 1) % TOOL_LADDER.length;
  return TOOL_LADDER[target] ?? "street";
}

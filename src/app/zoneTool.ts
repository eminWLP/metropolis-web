/**
 * Zon aracı mantığı (M4): sürüklemeyi marquee (dikdörtgen) hücre kümesine
 * dönüştürme ve zon/yıkım komutu derleme; paylaşımlı saf doğrulama (D-013).
 * Saf kalır (three yok); konsol testleri doğrudan sınar.
 */

import { validateCommand, type CommandBounds } from "../core/rules";
import { MAX_ZONE_CELLS, MAX_ROAD_CELLS } from "../sim-api/config";
import type { ZoneKind } from "../sim-api/commands";
import type { ToolId } from "./toolState";
import { zoneKindOf } from "./toolState";

/** Marquee dikdörtgen: köşeler dahil, satır-majör sıra (growth dolaşımıyla aynı). */
export function rectCells(
  from: { readonly x: number; readonly y: number },
  to: { readonly x: number; readonly y: number },
  tiles: number
): number[] {
  const minX = Math.min(from.x, to.x);
  const maxX = Math.max(from.x, to.x);
  const minY = Math.min(from.y, to.y);
  const maxY = Math.max(from.y, to.y);
  const cells: number[] = [];
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (x >= 0 && y >= 0 && x < tiles && y < tiles) cells.push(y * tiles + x);
    }
  }
  return cells;
}

export interface ComposedZone {
  readonly ok: true;
  readonly command: {
    readonly id: string;
    readonly tick: number;
    readonly type: "ZONE" | "BULLDOZE" | "CLEAR_ZONE";
    readonly payload: { readonly cells: number[]; readonly kind?: ZoneKind };
  };
}

export interface ComposedZoneRejection {
  readonly ok: false;
  readonly reason: string;
}

/** Zon/yıkım komutlarını derler; ret kural sebep metnini taşır. */
export function composeZoneCommand(
  input: Readonly<{
    id: string;
    tick: number;
    tool: ToolId;
    cells: readonly number[];
    tiles: number;
  }>
): ComposedZone | ComposedZoneRejection {
  const bounds: CommandBounds = {
    cellCount: input.tiles * input.tiles,
    maxRoadCells: MAX_ROAD_CELLS,
    maxZoneCells: MAX_ZONE_CELLS
  };
  if (input.tool === "bulldoze") {
    return composeChecked(
      { id: input.id, tick: input.tick, type: "BULLDOZE", payload: { cells: [...input.cells] } },
      bounds
    );
  }
  const kind = zoneKindOf(input.tool);
  if (kind === null) {
    return { ok: false, reason: "araç zon ya da yıkım değil" };
  }
  return composeChecked(
    { id: input.id, tick: input.tick, type: "ZONE", payload: { cells: [...input.cells], kind } },
    bounds
  );
}

/** Sağ tık silme (FR-ZONE-001): etkin zon hücresini temizle komutu. */
export function composeClearZoneCommand(
  input: Readonly<{ id: string; tick: number; cells: readonly number[]; tiles: number }>
): ComposedZone | ComposedZoneRejection {
  const bounds: CommandBounds = {
    cellCount: input.tiles * input.tiles,
    maxRoadCells: MAX_ROAD_CELLS,
    maxZoneCells: MAX_ZONE_CELLS
  };
  return composeChecked(
    { id: input.id, tick: input.tick, type: "CLEAR_ZONE", payload: { cells: [...input.cells] } },
    bounds
  );
}

function composeChecked(
  raw: { readonly id: string; readonly tick: number; readonly type: string; readonly payload: unknown },
  bounds: CommandBounds
): ComposedZone | ComposedZoneRejection {
  const validated = validateCommand(raw, bounds);
  if (validated.ok) {
    return {
      ok: true,
      command: validated.command as ComposedZone["command"]
    };
  }
  return { ok: false, reason: validated.detail };
}

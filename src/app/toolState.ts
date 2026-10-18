/**
 * Araç durumu (M4): yol (M3) + zon (M4) + yıkım araçlarının paylaşımlı
 * kimlik, etiket ve Tab döngü tablosu. Saf kalır (three yok); klavye/fare
 * bağlama main.ts'tedir. Sırı: fr-ZONE-001 fill/marquee/paint fare iledir;
 * kısayol tuşları yalnız HUD ipucu yönümü hızlendirir.
 */

import type { ZoneKind } from "../sim-api/commands";
import type { RoadToolName } from "./roadTool";

export type ToolId =
  | RoadToolName
  | "zone-rd"
  | "zone-ry"
  | "zone-cd"
  | "zone-cy"
  | "zone-industry"
  | "zone-office"
  | "bulldoze";

export const TOOL_LADDER: readonly ToolId[] = [
  "street",
  "boulevard",
  "clear",
  "zone-rd",
  "zone-ry",
  "zone-cd",
  "zone-cy",
  "zone-industry",
  "zone-office",
  "bulldoze"
];

/** Bireysel klavye kısayolları (Tab tüm araçları sırayla dolaştırır). */
export const TOOL_KEYS: Readonly<Record<string, ToolId>> = {
  KeyK: "street",
  KeyB: "boulevard",
  KeyX: "clear",
  KeyZ: "bulldoze"
};

const TOOL_LABELS: Readonly<Record<ToolId, string>> = {
  street: "araç: sokak [K]",
  boulevard: "araç: cadde [B]",
  clear: "araç: yol sil [X]",
  "zone-rd": "araç: konut düşük (Tab döngüsü)",
  "zone-ry": "araç: konut yoğun (Tab döngüsü)",
  "zone-cd": "araç: ticari düşük (Tab döngüsü)",
  "zone-cy": "araç: ticari yoğun (Tab döngüsü)",
  "zone-industry": "araç: sanayi (Tab döngüsü)",
  "zone-office": "araç: ofis (Tab döngüsü)",
  bulldoze: "araç: yıkım [Z]"
};

/** HUD araç satırı etiketi (Tab döngüsü ipucu etiket içinde). */
export function toolLabel(tool: ToolId): string {
  return TOOL_LABELS[tool];
}

export function nextToolFrom(current: ToolId): ToolId {
  const order = TOOL_LADDER.indexOf(current);
  const target = TOOL_LADDER[(order + 1) % TOOL_LADDER.length];
  return target ?? "street";
}

export type ToolCategory = "road" | "zone" | "bulldoze";

export function toolCategory(tool: ToolId): ToolCategory {
  if (tool === "bulldoze") return "bulldoze";
  if (tool === "street" || tool === "boulevard" || tool === "clear") return "road";
  return "zone";
}

const ZONE_KIND_OF: Readonly<Record<string, ZoneKind>> = {
  "zone-rd": 1,
  "zone-ry": 2,
  "zone-cd": 3,
  "zone-cy": 4,
  "zone-industry": 5,
  "zone-office": 6
};

/** Zon araçlarının sim ZoneKind kodu; zon dışı araçta yok. */
export function zoneKindOf(tool: ToolId): ZoneKind | null {
  return ZONE_KIND_OF[tool] ?? null;
}

/** Zon araçları için komut şeması etiketi (hud ipucu metinleri). */
export const ZONE_NAMES: Readonly<Record<ZoneKind, string>> = {
  1: "konut düşük",
  2: "konut yoğun",
  3: "ticari düşük",
  4: "ticari yoğun",
  5: "sanayi",
  6: "ofis"
};

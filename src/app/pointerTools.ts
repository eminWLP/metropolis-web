/**
 * Fare bağlama (M3+M4): yol L-draw + zon marquee + yıkım + sağ tık zon silme.
 * Modül (cells, hücre) üretir; ghost seçimi ve komut derleme main.ts'te kalır
 * (kapsam disiplini AGENTS §13).
 * Fare akışı: sol = aracına göre çiz, Shift+sol = pan, sağ = döndürme;
 * zon aracı aktif iken sağ-TIK (hareketsiz) tek hücre zon silme (FR-ZONE-001).
 */

import { segmentCells } from "./roadTool";
import { rectCells } from "./zoneTool";
import { toolCategory, type ToolId } from "./toolState";

export interface PointerDeps {
  /** Sahne raycast'i: client koordinatı → hücre ya da null. */
  readonly pickCellAt: (clientX: number, clientY: number) => number | null;
  readonly tiles: number;
  /** Etkin araç sorgusu (main tek kaynakta tutar). */
  readonly currentTool: () => ToolId;
  /** Önizleme: ghost + HUD ipucu (main karar). */
  readonly preview: (cells: readonly number[]) => void;
  /** Sürüklemeye hücre dropping: komut derle + kuyruğa al (main karar). */
  readonly commit: (cells: readonly number[]) => void;
  /** Zon araçyken sağ tık (hareketsiz): tek hücre zon silme (FR-ZONE-001). */
  readonly clearCell: (clientX: number, clientY: number) => void;
}

const RIGHT_CLICK_MOVE_PX = 6;

export function bindMapPointer(
  dom: HTMLElement,
  deps: PointerDeps
): () => void {
  const tiles = deps.tiles;
  let dragging = false;
  let dragStartCell: number | null = null;
  let dragCells: number[] = [];
  let rightDownAt: { x: number; y: number } | null = null;

  const cellsFor = (start: number, end: number): number[] => {
    const tool = deps.currentTool();
    if (toolCategory(tool) === "service") return [end]; // hizmet: en son fare hücresi
    const a = { x: start % tiles, y: (start / tiles) | 0 };
    const b = { x: end % tiles, y: (end / tiles) | 0 };
    return toolCategory(tool) === "road" ? segmentCells(a, b, tiles) : rectCells(a, b, tiles);
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (event.shiftKey) return; // Shift+sol = pan (kamera kontrolünde)
    if (event.button === 0) {
      const cell = deps.pickCellAt(event.clientX, event.clientY);
      if (cell === null) return;
      dragging = true;
      dragStartCell = cell;
      dragCells = [cell];
      try {
        dom.setPointerCapture(event.pointerId);
      } catch {
        /* yakalama zorunlu değil (sentetik test olayları) */
      }
      event.preventDefault();
      return;
    }
    if (event.button === 2) {
      rightDownAt = { x: event.clientX, y: event.clientY };
    }
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (dragging) {
      const cell = deps.pickCellAt(event.clientX, event.clientY);
      const start = dragStartCell;
      if (cell !== null && start !== null && !dragCells.includes(cell)) {
        dragCells = cellsFor(start, cell);
      }
      deps.preview(dragCells);
      return;
    }
    const hoverCell = deps.pickCellAt(event.clientX, event.clientY);
    if (hoverCell === null) {
      deps.preview([]);
      return;
    }
    deps.preview([hoverCell]);
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (dom.hasPointerCapture(event.pointerId)) {
      dom.releasePointerCapture(event.pointerId);
    }
    if (!dragging) return;
    dragging = false;
    deps.commit(dragCells);
    dragStartCell = null;
    dragCells = [];
  };

  const onPointerCancel = (event: PointerEvent): void => {
    if (dom.hasPointerCapture(event.pointerId)) {
      dom.releasePointerCapture(event.pointerId);
    }
    dragging = false;
    dragStartCell = null;
    dragCells = [];
  };

  const onContext = (event: MouseEvent): void => {
    event.preventDefault();
    const origin = rightDownAt;
    rightDownAt = null;
    if (origin === null) return;
    if (toolCategory(deps.currentTool()) !== "zone") return; // yıkım/sil araçları kendi siler
    const moved = Math.hypot(event.clientX - origin.x, event.clientY - origin.y);
    if (moved > RIGHT_CLICK_MOVE_PX) return; // sağ sürükleme = döndürme
    deps.clearCell(event.clientX, event.clientY);
  };

  dom.addEventListener("pointerdown", onPointerDown);
  dom.addEventListener("pointermove", onPointerMove);
  dom.addEventListener("pointerup", onPointerUp);
  dom.addEventListener("pointercancel", onPointerCancel);
  dom.addEventListener("contextmenu", onContext);

  return () => {
    dom.removeEventListener("pointerdown", onPointerDown);
    dom.removeEventListener("pointermove", onPointerMove);
    dom.removeEventListener("pointerup", onPointerUp);
    dom.removeEventListener("pointercancel", onPointerCancel);
    dom.removeEventListener("contextmenu", onContext);
  };
}

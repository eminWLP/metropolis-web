/**
 * M3 ana akış: canlı sim (Worker) + seed'li arazi + orbit kamera + gün/gece
 * ışık + yol araçları (K sokak / B cadde / X sil). Sim otoriter; ana iş
 * parçacığı istek, ghost önizleme ve çizim yapar (persona: D-013 kurallar).
 */

import { Raycaster, Vector2, type Mesh } from "three";
import { SimClient, type SimSnapshot } from "../worker/simClient";
import { createDevHud } from "../ui/devHud";
import { createStage } from "../render/scene";
import { createLighting } from "../render/lighting";
import { createTerrainGroup } from "../render/mapMesh";
import { createCameraController } from "../render/cameraController";
import { createRoadLayer, createRoadGhost } from "../render/roads";
import { generateTerrain } from "../sim/terrain";
import { createPacer } from "./pacer";
import {
  composeRoadCommand,
  nextTool,
  ROAD_TOOL_KEYS,
  segmentCells,
  type RoadToolName
} from "./roadTool";
import { MAP_TILES, TICKS_PER_DAY } from "../sim-api/config";

const BOOT_SEED = 42;
const FPS_ALPHA = 0.08;
const SIM_MS_ALPHA = 0.2;

const TOOL_LABELS: Record<RoadToolName, string> = {
  street: "araç: sokak [K]",
  boulevard: "araç: cadde [B]",
  clear: "araç: yol sil [X]"
};
const TOOL_NAMES: Record<RoadToolName, string> = {
  street: "sokak",
  boulevard: "cadde",
  clear: "silme"
};

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("#app bulunamadı; index.html şablonu beklenen yapıda değil");
}
app.style.position = "relative";
app.style.margin = "0";
app.style.height = "100vh";
app.style.overflow = "hidden";

const hud = createDevHud(app);
const pacer = createPacer();
const client = new SimClient();

let snapshot: SimSnapshot | null = null;
let requestInFlight = false;
let fpsSmoothed = 60;
let frameMsSmoothed = 16;
let simMsSmoothed = 0;
let commandSeq = 0;

const terrain = generateTerrain(BOOT_SEED, MAP_TILES);
const stage = createStage(app, MAP_TILES);
const terrainGroup = createTerrainGroup(terrain);
stage.scene.add(terrainGroup);

const roadLayer = createRoadLayer(MAP_TILES);
stage.scene.add(roadLayer.group);
const roadGhost = createRoadGhost(MAP_TILES);
stage.scene.add(roadGhost.group);

const lighting = createLighting(MAP_TILES);
stage.scene.add(lighting.hemi, lighting.ambient, lighting.sun, lighting.sun.target);

const controller = createCameraController(stage.renderer.domElement, stage.camera, MAP_TILES);

/* Yol aracı durumu: cell indeksleri (satır-majör) */
const surfaceMesh = terrainGroup.children[0] as Mesh;
const raycaster = new Raycaster();
const pointerNdc = new Vector2();
let currentTool: RoadToolName = "street";
let dragging = false;
let dragStartCell: number | null = null;
let dragCells: number[] = [];

function pickCell(event: PointerEvent): number | null {
  const rect = stage.renderer.domElement.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, stage.camera);
  const hits = raycaster.intersectObject(surfaceMesh, false);
  const hit = hits[0];
  if (hit === undefined) return null;
  const cellX = Math.floor(hit.point.x + MAP_TILES / 2);
  const cellY = Math.floor(hit.point.z + MAP_TILES / 2);
  if (cellX < 0 || cellY < 0 || cellX >= MAP_TILES || cellY >= MAP_TILES) return null;
  return cellY * MAP_TILES + cellX;
}

function previewFor(cell: number, cells: readonly number[]): void {
  const kind = currentTool === "boulevard" ? 2 : 1;
  const composed = composeRoadCommand({
    id: `preview-${commandSeq}`,
    tick: snapshot?.tick ?? 0,
    tool: currentTool,
    cells: cells.length > 0 ? cells : [cell],
    tiles: MAP_TILES
  });
  if (composed.ok) {
    roadGhost.show(cells.length > 0 ? cells : [cell], kind, true, terrain);
    hud.setHint(tooltipFor(cells.length > 0 ? cells : [cell]));
  } else {
    roadGhost.show(cells.length > 0 ? cells : [cell], kind, false, terrain);
    hud.setHint(`geçersiz — ${composed.reason}`);
  }
}

function tooltipFor(cells: readonly number[]): string {
  if (currentTool === "clear") {
    return `silme: ${cells.length} hücre`;
  }
  const kindName = currentTool === "boulevard" ? "cadde" : "sokak";
  const perCell = currentTool === "boulevard" ? 220 : 120; // M6 öncesi dev maliyet birimleri
  return `${kindName}: ${cells.length} hücre · ön-maliyet ${cells.length * perCell} (krediler M6'da bağlanır)`;
}

function onSnapshot(next: SimSnapshot): void {
  snapshot = next;
  roadLayer.refresh(next.roads, next.roadsVersion, terrain);
  if (next.simStepMs !== undefined) {
    simMsSmoothed += (next.simStepMs - simMsSmoothed) * SIM_MS_ALPHA;
  }
}

function setSpeed(speed: 0 | 1 | 2 | 3): void {
  commandSeq += 1;
  void client.enqueue([
    { id: `dev-speed-${commandSeq}`, tick: snapshot?.tick ?? 0, type: "SET_SPEED", payload: { speed } }
  ]);
}

function bindSpeedKeys(): void {
  window.addEventListener("keydown", (event) => {
    if (event.code === "Space") {
      if (event.repeat) return;
      event.preventDefault();
      const nextSpeed: 0 | 1 = (snapshot?.speed ?? 1) === 0 ? 1 : 0;
      setSpeed(nextSpeed);
      return;
    }
    if (event.repeat) return;
    if (event.code === "Digit1") setSpeed(1);
    else if (event.code === "Digit2") setSpeed(2);
    else if (event.code === "Digit3") setSpeed(3);
    else if (event.code === "Tab") {
      event.preventDefault();
      currentTool = nextTool(currentTool);
      hud.setTool(TOOL_LABELS[currentTool]);
    } else {
      const mapped = ROAD_TOOL_KEYS[event.code];
      if (mapped !== undefined) {
        currentTool = mapped;
        hud.setTool(TOOL_LABELS[currentTool]);
      }
    }
  });
}

function bindRoadPointer(): void {
  const dom = stage.renderer.domElement;

  const onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || event.shiftKey) return; // Shift+sol pan, sağ tuş rotasyon (kamera)
    const cell = pickCell(event);
    if (cell === null) return;
    dragging = true;
    dragStartCell = cell;
    dragCells = [cell];
    // Sentetik test olaylarında pointerId sistemde aktif olmayabilir; çizim
    // akışını bozmamak için yakalama en iyi çaba ilkesiyle yapılır.
    try {
      dom.setPointerCapture(event.pointerId);
    } catch {
      /* yakalama zorunlu değil */
    }
    event.preventDefault();
  };

  const onPointerMove = (event: PointerEvent): void => {
    const cell = pickCell(event);
    if (cell === null) {
      if (!dragging) roadGhost.hide();
      return;
    }
    if (!dragging) {
      previewFor(cell, [cell]);
      return;
    }
    const start = dragStartCell;
    if (start !== null && cell !== dragCells[dragCells.length - 1] && !dragCells.includes(cell)) {
      dragCells = segmentCells(
        { x: start % MAP_TILES, y: (start / MAP_TILES) | 0 },
        { x: cell % MAP_TILES, y: (cell / MAP_TILES) | 0 },
        MAP_TILES
      );
    }
    previewFor(dragCells[dragCells.length - 1]!, dragCells);
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (dom.hasPointerCapture(event.pointerId)) {
      dom.releasePointerCapture(event.pointerId);
    }
    if (!dragging) return;
    dragging = false;
    commandSeq += 1;
    const composed = composeRoadCommand({
      id: `road-${commandSeq}`,
      tick: snapshot?.tick ?? 0,
      tool: currentTool,
      cells: dragCells,
      tiles: MAP_TILES
    });
    if (composed.ok) {
      void client.enqueue([composed.command]);
      hud.setHint(`komut kuyruğa alındı: ${TOOL_NAMES[currentTool]} ${dragCells.length} hücre`);
    } else {
      hud.setHint(`geçersiz — ${composed.reason}`);
    }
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

  dom.addEventListener("pointerdown", onPointerDown);
  dom.addEventListener("pointermove", onPointerMove);
  dom.addEventListener("pointerup", onPointerUp);
  dom.addEventListener("pointercancel", onPointerCancel);
}

let previousNow = performance.now();

function frameLoop(): void {
  const now = performance.now();
  const elapsed = Math.min(now - previousNow, 250);
  previousNow = now;

  const speed = snapshot?.speed ?? 0;
  const ticks = pacer.stepFor(elapsed, speed);
  if (ticks > 0 && !requestInFlight) {
    requestInFlight = true;
    client
      .advance(ticks)
      .then(onSnapshot)
      .catch((error: unknown) => console.error("advancer hata", error))
      .finally(() => {
        requestInFlight = false;
      });
  }

  controller.update(elapsed);

  const tick = snapshot?.tick ?? 0;
  const daylight = lighting.updateForDayFraction((tick % TICKS_PER_DAY) / TICKS_PER_DAY);
  stage.setSkyFor(daylight);
  stage.renderer.render(stage.scene, stage.camera);

  fpsSmoothed += (1000 / Math.max(elapsed, 1) - fpsSmoothed) * FPS_ALPHA;
  frameMsSmoothed += (elapsed - frameMsSmoothed) * FPS_ALPHA;

  hud.update({
    tick,
    day: snapshot?.day ?? 0,
    period: snapshot?.period ?? 1,
    hour: snapshot?.hour ?? 0,
    speed: snapshot?.speed ?? 0,
    fps: fpsSmoothed,
    frameMs: frameMsSmoothed,
    simMs: simMsSmoothed
  });

  requestAnimationFrame(frameLoop);
}

void (async () => {
  try {
    onSnapshot(await client.init(BOOT_SEED));
    hud.setTool(TOOL_LABELS[currentTool]);
    hud.setHint("fare: sol çizim · Shift+sol pan · sağ döndür");
    bindSpeedKeys();
    bindRoadPointer();
    window.addEventListener("resize", () => stage.resize());
    stage.resize();
    requestAnimationFrame(frameLoop);
  } catch (error: unknown) {
    hud.update({
      tick: 0,
      day: 0,
      period: 1,
      hour: 0,
      speed: 0,
      fps: 0,
      frameMs: 0,
      simMs: 0
    });
    console.error("sim boot hata", error);
  }
})();

/**
 * M5 ana akış: canlı sim (Worker) + arazi + orbit kamera + gün/gece ışık +
 * araçlar (yol M3, zon/yıkım M4, hizmet/altyapı M5). Sim otoriter; ana iş
 * parçacığı istek, ghost önizleme ve çizim yapar (D-013). Dosya bölünmesi
 * AGENTS §4/dosya 100-250: araç durumu toolState.ts, zon derleme zoneTool.ts,
 * hizmet önizleme serviceTool.ts, fare pointerTools.ts'tedir.
 */

import { Raycaster, Vector2, type Mesh } from "three";
import { SimClient, type SimSnapshot } from "../worker/simClient";
import { createDevHud } from "../ui/devHud";
import Explain from "../ui/Explain";
import { render } from "preact";
import { createStage } from "../render/scene";
import { createLighting } from "../render/lighting";
import { createTerrainGroup } from "../render/mapMesh";
import { createCameraController } from "../render/cameraController";
import { createRoadLayer, createRoadGhost } from "../render/roads";
import { createZoneLayer, createZoneGhost } from "../render/zones";
import { createBuildingLayer } from "../render/buildings";
import { createServiceLayer } from "../render/services";
import { generateTerrain } from "../sim/terrain";
import { SERVICE_PLANT, SERVICE_PUMP } from "../sim-api/commands";
import { createPacer } from "./pacer";
import { composeRoadCommand, type RoadToolName } from "./roadTool";
import {
  composeClearZoneCommand,
  composeZoneCommand
} from "./zoneTool";
import { previewService, type ServicePreviewSource } from "./serviceTool";
import {
  toolLabel,
  toolCategory,
  zoneKindOf,
  serviceKindOf,
  SERVICE_NAMES,
  ZONE_NAMES,
  nextToolFrom,
  TOOL_KEYS,
  type ToolId
} from "./toolState";
import { bindMapPointer } from "./pointerTools";
import { createBuildingStream, buildingTuplesNow, type BuildingTuple } from "./snapshotViews";
import { cellsRoadFronted } from "../core/rules";
import { MAP_TILES, TICKS_PER_DAY } from "../sim-api/config";
import { MultiplayerClient, defaultServerUrl } from "./multiplayerClient";
import { createMultiplayerPanel } from "../ui/multiplayerPanel";
import { createInfoViewPanel } from "../ui/infoViewPanel";
import { CitySaveController } from "./saveController";
import { createInfoOverlay } from "../render/infoOverlay";
import type { InfoViewKind } from "../render/infoViewData";
import { createOnboardingPanel } from "../ui/onboardingPanel";
import { createCitizenPanel } from "../ui/CitizenPanel";

const BOOT_SEED = 42;
const FPS_ALPHA = 0.08;
const SIM_MS_ALPHA = 0.2;

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("#app bulunamadı; index.html şablonu beklenen yapıda değil");
}
app.style.position = "relative";
app.style.margin = "0";
app.style.height = "100vh";
app.style.overflow = "hidden";

const hud = createDevHud(app);
const cityPanel = document.createElement("div");
// Açık şehir paneli ile C15 vatandaş paneli aynı sağ sütunda alt alta akar
// (1280×720'de taşma ve üst üste binme yok).
cityPanel.style.cssText = "position:absolute;top:12px;right:12px;z-index:20;max-width:460px;pointer-events:none;display:flex;flex-direction:column;gap:8px";
app.appendChild(cityPanel);
const explainMount = document.createElement("div");
cityPanel.appendChild(explainMount);
const citizenPanel = createCitizenPanel(cityPanel);
const onboarding = createOnboardingPanel(app);
cityPanel.addEventListener("click", (event) => {
  if (event.target instanceof Element && event.target.closest(".explain-header") !== null) {
    onboarding.observeCityStatus();
  }
});
const pacer = createPacer();
const client = new SimClient();
const citySaves = new CitySaveController(client);
let multiplayer: MultiplayerClient | null = null;
const buildingStream = createBuildingStream();

let snapshot: SimSnapshot | null = null;
let requestInFlight = false;
let fpsSmoothed = 60;
let frameMsSmoothed = 16;
let simMsSmoothed = 0;
let commandSeq = 0;
let currentTool: ToolId = "street";
let lastRoadVersion = -1;
let activeInfoView: InfoViewKind | null = null;

const terrain = generateTerrain(BOOT_SEED, MAP_TILES);
const stage = createStage(app, MAP_TILES);
const terrainLayer = createTerrainGroup(terrain);
stage.scene.add(terrainLayer.group);

/** Raycast hedefi: arazi mesh'i terrain grubunun ilk çocuğudur. */
const surfaceMesh = terrainLayer.group.children[0] as Mesh;

const roadLayer = createRoadLayer(MAP_TILES);
stage.scene.add(roadLayer.group);
const roadGhost = createRoadGhost(MAP_TILES);
stage.scene.add(roadGhost.group);
const zoneLayer = createZoneLayer(MAP_TILES);
stage.scene.add(zoneLayer.group);
const zoneGhost = createZoneGhost(MAP_TILES);
stage.scene.add(zoneGhost.group);
const buildingLayer = createBuildingLayer(MAP_TILES);
stage.scene.add(buildingLayer.group);
const serviceLayer = createServiceLayer(MAP_TILES);
stage.scene.add(serviceLayer.group);
const infoOverlay = createInfoOverlay(MAP_TILES);
stage.scene.add(infoOverlay.group);
const infoViewPanel = createInfoViewPanel(app, (view) => {
  activeInfoView = view;
  refreshInfoView();
});

function refreshInfoView(next: SimSnapshot | null = snapshot): void {
  const sourceAvailable = next !== null && infoOverlay.refresh({
    view: activeInfoView,
    roads: next.roads,
    zones: next.zones,
    serviceCells: next.serviceCells,
    power: next.power,
    water: next.water,
    roadsVersion: next.roadsVersion,
    zonesVersion: next.zonesVersion,
    serviceVersion: next.serviceVersion,
    buildingsVersion: next.buildingsVersion,
    terrain
  });
  infoViewPanel.setState(activeInfoView, sourceAvailable);
}

const lighting = createLighting(MAP_TILES);
stage.scene.add(lighting.hemi, lighting.ambient, lighting.sun, lighting.sun.target);

const controller = createCameraController(stage.renderer.domElement, stage.camera, MAP_TILES);
const raycaster = new Raycaster();
const pointerNdc = new Vector2();

function pickCellAt(clientX: number, clientY: number): number | null {
  const dom = stage.renderer.domElement;
  const rect = dom.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, stage.camera);
  const hit = raycaster.intersectObject(surfaceMesh, false)[0];
  if (hit === undefined) return null;
  const x = Math.floor(hit.point.x + MAP_TILES / 2);
  const y = Math.floor(hit.point.z + MAP_TILES / 2);
  if (x < 0 || y < 0 || x >= MAP_TILES || y >= MAP_TILES) return null;
  return y * MAP_TILES + x;
}

/** Hizmet önizleme kaynağı: snapshot dilimi + bina hücre önbelleği. */
function serviceSource(): ServicePreviewSource | null {
  if (snapshot === null) return null;
  return {
    roads: snapshot.roads,
    zones: snapshot.zones,
    serviceCells: snapshot.serviceCells,
    buildingCells: buildingCellSet
  };
}

/** Geçerli araç için ghost + sebep metni; D-013: önizleme de paylaşımlı
 *  doğrulamayı ve (zonlar) snapshot yollarıyla yol-cep testini kullanır. */
function previewFor(cells: readonly number[]): void {
  if (cells.length === 0) {
    roadGhost.hide();
    zoneGhost.hide();
    return;
  }
  const tool = currentTool;
  if (toolCategory(tool) === "road") {
    const kind: 1 | 2 = tool === "boulevard" ? 2 : 1;
    const composed = composeRoadCommand({
      id: `preview-${commandSeq}`,
      tick: snapshot?.tick ?? 0,
      tool: tool as RoadToolName,
      cells,
      tiles: MAP_TILES
    });
    if (composed.ok) {
      roadGhost.show(cells, kind, true, terrain);
      hud.setHint(roadTooltip(cells));
    } else {
      roadGhost.show(cells, kind, false, terrain);
      hud.setHint(`geçersiz — ${composed.reason}`);
    }
    return;
  }
  if (tool === "bulldoze") {
    const composed = composeZoneCommand({ id: `preview-${commandSeq}`, tick: snapshot?.tick ?? 0, tool, cells, tiles: MAP_TILES });
    if (composed.ok) {
      zoneGhost.show(cells, 1, true, terrain, 0xe4544a);
      hud.setHint(`yıkım: ${cells.length} hücre (zon + bina + hizmet birlikte)`);
    } else {
      zoneGhost.show(cells, 1, false, terrain);
      hud.setHint(`geçersiz — ${composed.reason}`);
    }
    return;
  }
  const serviceKind = serviceKindOf(tool);
  if (serviceKind !== null) {
    // Hizmet MVP tek hücre: sürüklemede en son hücre yerleşim adayıdır.
    const cell = cells[cells.length - 1] ?? 0;
    const label = SERVICE_NAMES[serviceKind] ?? "hizmet";
    const verdict = previewService(serviceSource(), cell, serviceKind, MAP_TILES);
    if (verdict.ok) {
      zoneGhost.show([cell], 1, true, terrain);
      hud.setHint(`${label}: 1 hücre hazır (tıkla)`);
    } else {
      zoneGhost.show([cell], 1, false, terrain);
      hud.setHint(`${label} — ret: ${verdict.reason ?? "bilinmeyen"}`);
    }
    return;
  }
  const kind = zoneKindOf(tool);
  if (kind === null) return;
  const label = ZONE_NAMES[kind] ?? "zon";
  const composed = composeZoneCommand({ id: `preview-${commandSeq}`, tick: snapshot?.tick ?? 0, tool, cells, tiles: MAP_TILES });
  const roadsOk =
    composed.ok && snapshot !== null && cellsRoadFronted(snapshot.roads, cells, MAP_TILES);
  if (composed.ok && roadsOk) {
    zoneGhost.show(cells, kind, true, terrain);
    hud.setHint(`${label}: ${cells.length} hücre (yol-cepi olmayan hücre ret alır)`);
  } else if (composed.ok) {
    zoneGhost.show(cells, kind, false, terrain);
    hud.setHint(`${label}: ${cells.length} hücre — ret: yol-cepi yok`);
  } else {
    zoneGhost.show(cells, kind, false, terrain);
    hud.setHint(`geçersiz — ${composed.reason}`);
  }
}

/** Yol önizleme metni (M3 davranışı korunur; maliyet M6'da gerçek bağlanır). */
function roadTooltip(cells: readonly number[]): string {
  if (currentTool === "clear") return `silme: ${cells.length} hücre`;
  const kindName = currentTool === "boulevard" ? "cadde" : "sokak";
  const perCell = currentTool === "boulevard" ? 220 : 120; // M6 öncesi dev maliyet birimleri
  return `${kindName}: ${cells.length} hücre · ön-maliyet ${cells.length * perCell} (krediler M6'da bağlanır)`;
}

const ROAD_NAMES: Readonly<Record<RoadToolName, string>> = {
  street: "sokak",
  boulevard: "cadde",
  clear: "silme"
};

/** Komutu kuyruğa alır; sim ret döndürürse (ör. no_road_access) ipucu dürüst
 *  güncellenir (FR-ROAD-005'ın M4 tüketimi). */
function enqueueWithFeedback(command: unknown, successHint: string): void {
  void dispatchCommand(command)
    .then((snap) => {
      const rejection = snap.rejections[0];
      if (rejection !== undefined) {
        hud.setHint(`ret: ${rejection.code} — ${rejection.detail}`);
      } else {
        hud.setHint(successHint);
      }
    })
    .catch((error: unknown) => {
      console.error("enqueue hata", error);
      hud.setHint("komut kuyruğu hatası (konsol)");
    });
}

function dispatchCommand(command: unknown): Promise<SimSnapshot> {
  if (multiplayer?.sessionActive) {
    return multiplayer.submit(command).then(() => {
      if (snapshot === null) throw new Error("şehir snapshot henüz hazır değil");
      return snapshot;
    });
  }
  return client.enqueue([command]);
}

function commitCells(cells: readonly number[]): void {
  const tool = currentTool;
  commandSeq += 1;
  const id = `${tool}-${commandSeq}`;
  if (toolCategory(tool) === "road") {
    const composed = composeRoadCommand({
      id,
      tick: snapshot?.tick ?? 0,
      tool: tool as RoadToolName,
      cells,
      tiles: MAP_TILES
    });
    if (!composed.ok) {
      hud.setHint(`geçersiz — ${composed.reason}`);
      return;
    }
    enqueueWithFeedback(composed.command, `komut kuyruğa alındı: ${ROAD_NAMES[tool as RoadToolName]} ${cells.length} hücre`);
    return;
  }
  const serviceKind = serviceKindOf(tool);
  if (serviceKind !== null) {
    const cell = cells[cells.length - 1] ?? 0;
    const verdict = previewService(serviceSource(), cell, serviceKind, MAP_TILES);
    if (!verdict.ok) {
      hud.setHint(`hizmet ret: ${verdict.reason ?? "bilinmeyen"}`);
      return;
    }
    enqueueWithFeedback(
      { id, tick: snapshot?.tick ?? 0, type: "BUILD_SERVICE", payload: { cells: [cell], kind: serviceKind } },
      `komut kuyruğa alındı: ${SERVICE_NAMES[serviceKind] ?? "hizmet"} 1 hücre`
    );
    return;
  }
  const zoneComposed = composeZoneCommand({ id, tick: snapshot?.tick ?? 0, tool, cells, tiles: MAP_TILES });
  if (!zoneComposed.ok) {
    hud.setHint(`geçersiz — ${zoneComposed.reason}`);
    return;
  }
  const kind = zoneKindOf(tool);
  const toolName = tool === "bulldoze" ? "yıkım" : kind !== null ? ZONE_NAMES[kind] ?? "zon" : "zon";
  enqueueWithFeedback(zoneComposed.command, `komut kuyruğa alındı: ${toolName} ${cells.length} hücre`);
}

function clearSingleCell(clientX: number, clientY: number): void {
  const cell = pickCellAt(clientX, clientY);
  if (cell === null) return;
  commandSeq += 1;
  const composed = composeClearZoneCommand({
    id: `clear-${commandSeq}`,
    tick: snapshot?.tick ?? 0,
    cells: [cell],
    tiles: MAP_TILES
  });
  if (!composed.ok) {
    hud.setHint(`geçersiz — ${composed.reason}`);
    return;
  }
  void dispatchCommand(composed.command).catch((error: unknown) => {
    hud.setHint(error instanceof Error ? `ret: ${error.message}` : "komut gönderilemedi");
  });
  hud.setHint("sağ tık: zon silme 1 hücre");
}

let lastBuildings: readonly BuildingTuple[] = [];
let buildingCellSet = new Set<number>();

function onSnapshot(next: SimSnapshot): void {
  snapshot = next;
  onboarding.update(next);
  refreshInfoView(next);
  citySaves.onSnapshot(next, multiplayer?.sessionActive ?? false, hud.setHint);
  render(Explain({ stats: next.stats, explain: next.explain, money: next.money, happiness: next.currentHappiness }), explainMount);
  citizenPanel.update(next);
  if (next.roadsVersion !== lastRoadVersion) {
    lastRoadVersion = next.roadsVersion;
    roadLayer.refresh(next.roads, next.roadsVersion, terrain);
  }
  zoneLayer.refresh(next.zones, next.zonesVersion, terrain);
  const buildings = buildingStream.consume(next);
  if (buildings !== null) {
    lastBuildings = buildings;
    buildingCellSet = new Set(buildings.map((tuple) => tuple[1] ?? 0));
    buildingLayer.refresh(buildings, next.buildingsVersion, terrain);
  }
  serviceLayer.refresh(
    next.serviceCells,
    next.serviceVersion,
    lastBuildings,
    next.buildingsVersion,
    next.power,
    next.water,
    next.roads,
    terrain
  );
  hud.setInfra(infraText(next, lastBuildings));
  if (next.simStepMs !== undefined) {
    simMsSmoothed += (next.simStepMs - simMsSmoothed) * SIM_MS_ALPHA;
  }
}

const multiplayerPanel = createMultiplayerPanel(
  app,
  defaultServerUrl(),
  (url) => multiplayer!.createRoom(url),
  (url, code) => multiplayer!.joinRoom(url, code),
  (url) => multiplayer!.resumeRoom(url),
  () => multiplayer!.leaveRoom()
);
multiplayer = new MultiplayerClient({
  sim: client,
  onSnapshot,
  onStatus: (status) => multiplayerPanel.setStatus(status)
});

citySaves.mount(app, () => snapshot, () => multiplayer?.sessionActive ?? false);

/** M5 altyapı çip metni: üretici sayısı, karanlık binalar, çöp tamponu. */
function infraText(next: SimSnapshot, buildings: readonly BuildingTuple[]): string {
  let plants = 0;
  let pumps = 0;
  for (const kind of next.serviceCells) {
    if (kind === SERVICE_PUMP) pumps += 1;
    else if (kind === SERVICE_PLANT) plants += 1;
  }
  let dark = 0;
  let dry = 0;
  for (const tuple of buildings) {
    const cell = tuple[1] ?? 0;
    if ((tuple[4] ?? 0) === 2) continue; // terk edilen rozet gürültüsü sayılmaz
    if (plants > 0 && (next.power[cell] ?? 0) !== 1) dark += 1;
    if (pumps > 0 && (next.water[cell] ?? 0) !== 1) dry += 1;
  }
  const garbage = Math.round(next.garbageBuffer);
  return (
    `altyapı: santral ${plants} · pompa ${pumps} · karanlık ${dark} · susuz ${dry} · çöp ${garbage}`
  );
}


function setSpeed(speed: 0 | 1 | 2 | 3): void {
  commandSeq += 1;
  void dispatchCommand({ id: `dev-speed-${commandSeq}`, tick: snapshot?.tick ?? 0, type: "SET_SPEED", payload: { speed } })
    .catch((error: unknown) => hud.setHint(error instanceof Error ? `ret: ${error.message}` : "hız komutu gönderilemedi"));
}

/** Metin girdisi bağlamında hiçbir oyun kısayolu devralınmaz; yazma ve Tab
 *  gezinmesi tarayıcının kalır (WCAG 2.1.1 — aksi halde oda kodu yazmak
 *  bile araç/hız değiştirir). */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT";
}

function bindKeyboard(): void {
  window.addEventListener("keydown", (event) => {
    if (isTypingTarget(event.target)) return;
    if (event.code === "Space") {
      if (event.repeat) return;
      // Boşluk odaklı denetimi etkinleştirir; hız anahtarı yalnızca odak bir
      // denetimde değilken devralınır (aksi halde paneller klavyeyle çalışmaz).
      if (event.target instanceof HTMLElement && event.target.closest("button, summary, a[href]") !== null) return;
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
      // preventDefault yok: Tab artık odak gezinmesini de yürütür (TESTING §5).
      // Araç döngüsü korunur — zon araçlarının başka seçicisi yok —; Shift+Tab
      // yalnız geri gezinme olarak kalır.
      if (event.shiftKey) return;
      currentTool = nextToolFrom(currentTool);
      hud.setTool(toolLabel(currentTool));
    } else {
      const tool = TOOL_KEYS[event.code];
      if (tool !== undefined) {
        currentTool = tool;
        hud.setTool(toolLabel(tool));
      }
    }
  });
}

let previousNow = performance.now();

function frameLoop(): void {
  const now = performance.now();
  const elapsed = Math.min(now - previousNow, 250);
  previousNow = now;

  const speed = snapshot?.speed ?? 0;
  const onlineSession = multiplayer?.sessionActive ?? false;
  if (onlineSession) pacer.reset();
  const ticks = onlineSession ? 0 : pacer.stepFor(elapsed, speed);
  if (!onlineSession && ticks > 0 && !requestInFlight) {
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
  terrainLayer.setDaylight(daylight);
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
    const boot = await citySaves.initialize(BOOT_SEED);
    onSnapshot(boot.snapshot);
    hud.setTool(toolLabel(currentTool));
    hud.setHint(boot.hint || "fare: sol çizim · Shift+sol pan · sağ döndür · Tab araçlar");
    bindKeyboard();
    bindMapPointer(stage.renderer.domElement, {
      pickCellAt,
      tiles: MAP_TILES,
      currentTool: () => currentTool,
      preview: previewFor,
      commit: commitCells,
      clearCell: clearSingleCell
    });
    // İlk snapshot'taki binaları da kur (yükleme akışları için gerekli).
    buildingLayer.refresh(buildingTuplesNow(snapshot!), snapshot!.buildingsVersion, terrain);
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

import { describe, expect, it } from "vitest";
import { applyCommands, stepSim } from "../../src/sim/step";
import { createSimState, BUILDING_ACTIVE, type SimState } from "../../src/sim/state";
import { growthDay } from "../../src/sim/growth";
import { applyGarbageDay, isCellCovered, refreshInfrastructure, serviceCoverage } from "../../src/sim/infrastructure";
import { applyBuildService } from "../../src/sim/services";
import { applyBulldoze } from "../../src/sim/zones";
import { hashState, deserializeState, canonicalSerialize } from "../../src/sim/serialize";
import {
  SERVICE_PLANT,
  SERVICE_PUMP,
  SERVICE_GARBAGE,
  SERVICE_POLICE,
  ZONE_RY,
  ZONE_O
} from "../../src/sim-api/commands";

/**
 * Altyapı şebekesi birim testi (M5): üretici→yol iletimi→tüketici girişi,
 * ağırlık-sıralı kesinti, D-023 kısıt-yok kuralı, çöp pasoğu, hizmet yerleşimi
 * ret/açma akışı, kapsama izokronu ve round-trip.
 */

function roadRow(state: SimState, until: number): void {
  // (0..until-1, 0) yatay yol (satır-majör: x + y * tiles)
  for (let x = 0; until > x; x++) state.roads[x] = 1;
}

/** O ailesi etkin bina ekleyici (30 adet, 15+15): y=2 satırı x0..14 (yol y=1'e
 *  komşu), y=4 satırı x0..14 (yol y=3'e komşu) — x15 sütunu iki yol katını
 *  birleştirir (31→47→63→79); ikinci döngüdeki x0..4 hücreleri (64..68)
 *  yol y=3'e komşudur. */
function addOfficeGrid(state: SimState, startId: number): void {
  let id = startId;
  for (let x = 0; 15 > x; x++) {
    state.buildings.push({
      id,
      cell: 32 + x, // (x, 2)
      kind: ZONE_O,
      level: 1,
      state: BUILDING_ACTIVE,
      occupancy: 0,
      readyDay: 0,
      stressDays: 0
    });
    id += 1;
  }
  for (let x = 0; 15 > x; x++) {
    state.buildings.push({
      id,
      cell: 64 + x, // (x, 4)
      kind: ZONE_O,
      level: 1,
      state: BUILDING_ACTIVE,
      occupancy: 0,
      readyDay: 0,
      stressDays: 0
    });
    id += 1;
  }
}

/** Şebeke testi iskeleti: y=1 (16..31) ve y=3 (48..63) yol katları; ilk
 *  katları birleştiren x=15 sütunu (47, 79); santral (0,0)=0 → y=1 şarj olur. */
function gridScenario(state: SimState): void {
  for (let x = 0; 16 > x; x++) state.roads[16 + x] = 1;
  for (let x = 0; 16 > x; x++) state.roads[48 + x] = 1;
  state.roads[47] = 1; // (15, 2) — y=1 ↔ y=3 bağlantısı
  state.roads[79] = 1; // (15, 4) — y=3 ↔ y=4 kenarı yalnız y=3'ten beslenir
}

describe("refreshInfrastructure (M5 şebeke)", () => {
  it("D-023: üretici yokken şehir varsayılan şebeke — haritalar sıfır, kesinti gündeme gelmez", () => {
    const state = createSimState(1);
    roadRow(state, 10);
    state.buildings.push({ id: 1, cell: 1, kind: ZONE_RY, level: 1, state: BUILDING_ACTIVE, occupancy: 0, readyDay: 0, stressDays: 0 });
    refreshInfrastructure(state);
    expect(state.power.every((v) => v === 0)).toBe(true);
    expect(state.water.every((v) => v === 0)).toBe(true);
  });

  it("santral yol ağını şarj eder; kaynak hücresi ve yol şeridi girişli", () => {
    const state = createSimState(2);
    roadRow(state, 10);
    // santral (2,1)=18 — komşu yol (2,0)=2
    expect(applyBuildService(state, [18], SERVICE_PLANT).rejection).toBeNull();
    refreshInfrastructure(state);
    expect(state.power[18]).toBe(1); // kaynak
    expect(state.power[0]).toBe(1); // yol iletimi
    expect(state.power[9]).toBe(1); // şerit sonuna kadar taşınır
    expect(state.power[34]).toBe(0); // (2,2) boş hücre şarj taşımaz
  });

  it("arz < talep: kesinti id artan sırada keser (aynı aile); kapasite sınırı", () => {
    const state = createSimState(3);
    gridScenario(state);
    addOfficeGrid(state, 100); // 21 × 3 = 63 talep > 60 kapasite
    expect(applyBuildService(state, [0], SERVICE_PLANT).rejection).toBeNull(); // santral (0,0) y=1 yoluna komşu
    refreshInfrastructure(state);
    expect(state.power[32]).toBe(1); // id 100 — ilk sıra
    expect(state.power[68]).toBe(1); // id 119 — bütçe tam bitiyor (20×3=60)
    expect(state.power[69]).toBe(0); // id 120 — kesintili
  });

  it("bağlantısız tüketici haritalara girişli olmaz (karanlık hücre)", () => {
    const state = createSimState(4);
    roadRow(state, 5);
    state.buildings.push({ id: 300, cell: 161, kind: ZONE_O, level: 1, state: BUILDING_ACTIVE, occupancy: 0, readyDay: 0, stressDays: 0 });
    expect(applyBuildService(state, [18], SERVICE_PLANT).rejection).toBeNull();
    refreshInfrastructure(state);
    expect(state.power[161]).toBe(0);
    expect(state.serviceBuildings).toHaveLength(1); // santral yerinde
  });

  it("pompa ayrı ağ; su girişi water haritasında; power sıfır kalır", () => {
    const state = createSimState(5);
    roadRow(state, 10);
    expect(applyBuildService(state, [18], SERVICE_PUMP).rejection).toBeNull();
    refreshInfrastructure(state);
    expect(state.water[18]).toBe(1);
    expect(state.water[0]).toBe(1);
    expect(state.water[9]).toBe(1);
    expect(state.power.every((v) => v === 0)).toBe(true);
  });

  it("kapsama izokronu: yol-adımı BFS; yarıçap dışı kapsam dışı", () => {
    const state = createSimState(6);
    roadRow(state, 6); // yol (0..5, 0)
    // polis (1,1)=17 — yol-cepli (komşu yol (1,0)=1); roads[1] yol, hücre 17 boş
    expect(applyBuildService(state, [17], SERVICE_POLICE).rejection).toBeNull();
    const coverage = serviceCoverage(state, SERVICE_POLICE);
    // radius 3: tohum (1,0) depth1 → depth2: (0,0),(2,0) → depth3: (3,0) → (4,0) dışarıda
    expect((coverage[1] ?? 0)).toBeGreaterThan(0);
    expect((coverage[3] ?? 0)).toBeGreaterThan(0);
    expect((coverage[4] ?? 0)).toBe(0);
    expect(isCellCovered(coverage, 17, state.tiles)).toBe(true); // (1,1) bina hücresi
    expect(isCellCovered(coverage, 22, state.tiles)).toBe(false);
  });

  it("çöp pasoğu: üretim birikir; depo kapasitesine dek düşer; alt sınır 0", () => {
    const state = createSimState(7);
    roadRow(state, 30);
    // 7 O binası × 1 birim/gün (config O:1) = 7 üretim; depo yok → birikir
    for (let i = 0; 7 > i; i++) {
      state.buildings.push({ id: i + 1, cell: 32 + i, kind: ZONE_O, level: 1, state: BUILDING_ACTIVE, occupancy: 1, readyDay: 0, stressDays: 0 });
    }
    applyGarbageDay(state);
    expect(state.garbageBuffer).toBe(7);
    state.serviceBuildings.push({ id: 90, cell: 20, kind: SERVICE_GARBAGE });
    applyGarbageDay(state); // 7 + 7 - 2×40 < 0 → 0
    expect(state.garbageBuffer).toBe(0);
  });

  it("BULLDOZE hizmet tesisini kaldırır; SERVICE_REMOVED düşer, versiyon artar", () => {
    const state = createSimState(8);
    roadRow(state, 10);
    expect(applyBuildService(state, [18], SERVICE_PLANT).rejection).toBeNull();
    const before = state.serviceVersion;
    expect(applyBulldoze(state, [18]).changed).toBe(1);
    expect(state.serviceCells[18]).toBe(0);
    expect(state.serviceBuildings).toHaveLength(0);
    expect(state.serviceVersion).toBeGreaterThan(before);
    expect(state.events.some((event) => event.kind === "SERVICE_REMOVED")).toBe(true);
  });

  it("öncü politika: yol-cepsiz hizmet komutu kuyruğa girmez", () => {
    const state = createSimState(9);
    applyCommands(state, [
      { id: "s1", tick: 0, type: "BUILD_SERVICE", payload: { cells: [200], kind: SERVICE_PLANT } }
    ]);
    expect(state.pending).toHaveLength(0);
    expect(state.events.some((event) => event.detail.includes("no_road_access"))).toBe(true);
  });

  it("kuyruk → uygulama: SERVICE_BUILT; tekrar yerleşim occupied ret; yıkım 2. yerleşimi açar", () => {
    const state = createSimState(10);
    roadRow(state, 10);
    applyCommands(state, [
      { id: "p1", tick: 0, type: "BUILD_SERVICE", payload: { cells: [18], kind: SERVICE_PLANT } }
    ]);
    stepSim(state, 1);
    expect(state.serviceCells[18]).toBe(SERVICE_PLANT);
    expect(state.events.some((event) => event.kind === "SERVICE_BUILT")).toBe(true);
    applyCommands(state, [
      { id: "p2", tick: 1, type: "BUILD_SERVICE", payload: { cells: [18], kind: SERVICE_POLICE } }
    ]);
    stepSim(state, 2);
    expect(state.serviceCells[18]).toBe(SERVICE_PLANT);
    expect(state.events.some((event) => event.detail.includes("occupied"))).toBe(true);
    // yıkım → hücre boş → yeni hizmet kurulabilir
    applyCommands(state, [{ id: "b1", tick: 2, type: "BULLDOZE", payload: { cells: [18] } }]);
    applyCommands(state, [
      { id: "p3", tick: 3, type: "BUILD_SERVICE", payload: { cells: [18], kind: SERVICE_POLICE } }
    ]);
    stepSim(state, 4);
    expect(state.serviceCells[18]).toBe(SERVICE_POLICE);
  });

  it("yol hücresine ve zon hücresine hizmet kurulamaz", () => {
    const state = createSimState(11);
    roadRow(state, 10);
    state.zones[1] = ZONE_RY;
    applyCommands(state, [
      { id: "s1", tick: 0, type: "BUILD_SERVICE", payload: { cells: [1], kind: SERVICE_POLICE } },
      { id: "s2", tick: 0, type: "BUILD_SERVICE", payload: { cells: [5], kind: SERVICE_POLICE } }
    ]);
    stepSim(state, 1);
    expect(state.serviceCells[1]).toBe(0); // zon taşıyor
    expect(state.serviceCells[5]).toBe(0); // yol taşıyor
  });

  it("growthDay kapısı: kesintilenmeyen doluluk +1, kesintili beklemede", () => {
    const state = createSimState(12);
    gridScenario(state);
    addOfficeGrid(state, 100); // id 120 kesintili (63 > 60)
    expect(applyBuildService(state, [0], SERVICE_PLANT).rejection).toBeNull();
    refreshInfrastructure(state);
    growthDay(state, 5);
    const byId = new Map(state.buildings.map((building) => [building.id, building]));
    expect(byId.get(100)?.occupancy).toBe(1);
    expect(byId.get(120)?.occupancy).toBe(0);
  });

  it("round-trip: hizmet + şebeke kanonikten geri birebir yüklenir", () => {
    const state = createSimState(13);
    roadRow(state, 10);
    applyCommands(state, [
      { id: "s1", tick: 0, type: "BUILD_SERVICE", payload: { cells: [18], kind: SERVICE_PLANT } },
      { id: "s2", tick: 0, type: "BUILD_SERVICE", payload: { cells: [17], kind: SERVICE_GARBAGE } }
    ]);
    stepSim(state, 2);
    const before = hashState(state);
    const restored = deserializeState(canonicalSerialize(state));
    expect(hashState(restored)).toBe(before);
    expect(restored.serviceBuildings).toHaveLength(2);
    expect(restored.serviceCells[18]).toBe(SERVICE_PLANT);
    expect(restored.serviceCells[17]).toBe(SERVICE_GARBAGE);
    expect(restored.power[18]).toBe(1);
    expect(restored.garbageBuffer).toBe(state.garbageBuffer);
  });
});

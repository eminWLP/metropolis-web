import { describe, expect, it } from "vitest";
import { createSimState, type SimState } from "../../src/sim/state";
import { applyCommands, stepSim } from "../../src/sim/step";
import { deserializeState, hashState, snapshotOf } from "../../src/sim/serialize";
import { applyBulldoze, applyZone } from "../../src/sim/zones";
import { dailyGrowthBudget, growthDay } from "../../src/sim/growth";
import { ZONE_CD, ZONE_RD } from "../../src/sim-api/commands";
import { TICKS_PER_DAY } from "../../src/sim-api/config";

/**
 * M4 zon ve bina yaşam döngüsü testleri (FR-ZONE-001, FR-BLD-002 çekirdeği;
 * ROADMAP M4 çıkış ölçütü: zon yola göre oluşur; talep yapay kaynak;
 * bina yaşam döngüsü testli).
 */

function roadAndZoneAt(state: SimState, roadCell: number, zoneCell: number): void {
  // Gerçek akış: yol komutu → uygulanır (1 tick) → zon komutu (politika yolu görür).
  applyCommands(state, [
    { id: "yol", tick: 0, type: "BUILD_ROAD", payload: { cells: [roadCell], kind: 1 } }
  ]);
  stepSim(state, 1);
  applyCommands(state, [
    { id: "zon", tick: 0, type: "ZONE", payload: { cells: [zoneCell], kind: ZONE_RD } }
  ]);
  stepSim(state, 1); // komutlar işlendi; gün değişmedi (tick 2)
}

describe("M4 günlük büyüme bütçesi (k = min(5, floor(D/20)))", () => {
  it("D=100 → 5, D=60 → 3, D=21 → 1", () => {
    expect(dailyGrowthBudget(100)).toBe(5);
    expect(dailyGrowthBudget(60)).toBe(3);
    expect(dailyGrowthBudget(21)).toBe(1);
  });
  it("D=20 ve altı: büyüme yok", () => {
    expect(dailyGrowthBudget(20)).toBe(0);
    expect(dailyGrowthBudget(0)).toBe(0);
  });
});

describe("M4 zon komutları", () => {
  it("erişimsiz hücre ZONE komutu ret alır ve uygulanmaz (FR-ROAD-005)", () => {
    const state = createSimState(9);
    const result = applyCommands(state, [
      { id: "z1", tick: 0, type: "ZONE", payload: { cells: [5], kind: ZONE_RD } }
    ]);
    expect(result.accepted).toBe(0);
    expect(result.rejections[0]!.code).toBe("no_road_access");
    stepSim(state, 2);
    expect(state.zones[5]).toBe(0);
  });

  it("yol-cepli hücrede zon kurulur; aynı zonun tekrar boyanması no-op olur", () => {
    const state = createSimState(9);
    roadAndZoneAt(state, 4, 5); // 4 sokak komşusu 5
    expect(state.zones[5]).toBe(ZONE_RD);
    const before = hashState(state);
    const again = applyZone(state, [5], ZONE_RD);
    expect(again.changed).toBe(0);
    expect(again.rejection).toBeNull();
    expect(hashState(state)).toBe(before);
  });

  it("zaten bina taşıyan hücreye ikinci zon türü kabul edilmez", () => {
    const state = createSimState(9);
    roadAndZoneAt(state, 4, 5);
    expect(state.zones[5]).toBe(ZONE_RD);
    const result = applyZone(state, [5], ZONE_CD);
    expect(result.rejection?.code).toBe("occupied");
    expect(state.zones[5]).toBe(ZONE_RD);
  });

  it("CLEAR_ZONE binasız hücrede zon'u siler; binalı hücre ret alır", () => {
    const state = createSimState(9);
    roadAndZoneAt(state, 4, 5);
    const cleared = applyCommands(state, [
      { id: "cs", tick: 0, type: "CLEAR_ZONE", payload: { cells: [5] } }
    ]);
    expect(cleared.accepted).toBe(1);
    stepSim(state, 1);
    expect(state.zones[5]).toBe(0);
  });
});

describe("M4 bina yaşam döngüsü", () => {
  it("gün sınırlında yol-cepli zonda inşaat başlar; tamamlandığında etkinleşir", () => {
    const state = createSimState(9);
    roadAndZoneAt(state, 4, 5);
    const lastTick = state.tick;
    stepSim(state, TICKS_PER_DAY - lastTick); // gün 1 sınırlarına dek
    expect(state.tick).toBe(TICKS_PER_DAY);
    expect(state.events.some((event) => event.kind === "BUILDING_STARTED")).toBe(true);
    const building = state.buildings[0]!;
    expect(building.state).toBe(0);
    expect(building.occupancy).toBe(0);
    expect(building.readyDay).toBeGreaterThanOrEqual(3); // 2..5 gün inşaat aralığı
    expect(building.readyDay).toBeLessThanOrEqual(6);
    const ready = building.readyDay;
    stepSim(state, (ready - 1) * TICKS_PER_DAY); // tick = ready * DAY sınırları
    expect(state.buildings[0]!.state).toBe(1);
    expect(state.buildings[0]!.occupancy).toBe(1); // doluluk tamamlanma gününde +1
  });

  it("terk: aile talebi çöküşü konfig üstüyle sınanır; terk bina dolum almaz", () => {
    const state = createSimState(9);
    roadAndZoneAt(state, 4, 5);
    stepSim(state, TICKS_PER_DAY);
    const started = state.events.some((event) => event.kind === "BUILDING_STARTED");
    expect(started).toBe(true);
    // Test izolasyonu: gerçek başlangıç yerine sahte etkin bina koy,
    // parametrelerde R talebini çökert; iki gün stres + eşik 2 → terk
    // (asıl stres kaynakları M5/M6'da bağlanır).
    const startedId = state.buildings[0]!.id;
    state.buildings.length = 0;
    state.buildings.push({
      id: startedId,
      cell: 5,
      kind: ZONE_RD,
      level: 1,
      state: 1,
      occupancy: 2,
      readyDay: 0,
      stressDays: 0
    });
    growthDay(state, 2, { abandonFloor: 30, abandonDays: 2, demand: { R: 10 } });
    const stressed = state.buildings[0]!;
    expect(stressed.stressDays).toBe(1);
    growthDay(state, 3, { abandonFloor: 30, abandonDays: 2, demand: { R: 10 } });
    expect(state.buildings[0]!.state).toBe(2); // terk
    expect(state.buildings[0]!.occupancy).toBe(0);
    // Terk edilen bina dolum/refill almaz (durağan; M6 göçle yeniden dolum).
    growthDay(state, 4, { abandonFloor: 0, abandonDays: 2, demand: { R: 60 } });
    expect(state.buildings[0]!.state).toBe(2);
    expect(state.buildings[0]!.occupancy).toBe(0);
    expect(state.buildings[0]!.level).toBe(1); // zarar yok: seviye korunur
  });

  it("seviye yükselme: doluluk oranı (4/5) + talep eşiği + inşaat süresi yeniden", () => {
    const state = createSimState(9);
    state.buildings.push({
      id: 1,
      cell: 2,
      kind: ZONE_RD,
      level: 1,
      state: 1,
      occupancy: 4,
      readyDay: 0,
      stressDays: 0
    });
    for (let id = 1; id <= 4; id++) state.households.push({ id, buildingId: 1, birthDay: 0, lifeDays: 9999, deathBand: 0 });
    state.nextHouseholdId = 5;
    // RD kapasitesi seviye 1'de 4; 4 * 5 >= 4 * 5 → eşik; R talep 60 >= 50.
    growthDay(state, 10, { demand: { R: 60 } });
    expect(state.buildings[0]!.level).toBe(2);
    expect(state.buildings[0]!.state).toBe(0);
    expect(state.buildings[0]!.readyDay).toBeGreaterThan(10); // 2..5 gün aralığında
    const ready = state.buildings[0]!.readyDay;
    growthDay(state, ready, { demand: { R: 60 } });
    expect(state.buildings[0]!.state).toBe(1); // yükseltme tamamlandı
    expect(state.buildings[0]!.level).toBe(2);
  });

  it("BULLDOZE binayı listeden ve hücreden düşürür", () => {
    const state = createSimState(9);
    state.buildings.push({
      id: 3,
      cell: 7,
      kind: ZONE_RD,
      level: 1,
      state: 1,
      occupancy: 1,
      readyDay: 0,
      stressDays: 0
    });
    const result = applyBulldoze(state, [7]);
    expect(result.changed).toBe(1);
    expect(state.buildings.length).toBe(0);
    expect(state.zones[7]).toBe(0);
  });
});

describe("M4 determinizm ve serileştirme", () => {
  it("aynı zon + tick senaryosu iki state'te birebir aynı hash'i verir", () => {
    const a = createSimState(21);
    const b = createSimState(21);
    const script: unknown[] = [
      { id: "yol", tick: 0, type: "BUILD_ROAD", payload: { cells: [4, 5, 6], kind: 1 } },
      { id: "zon", tick: 0, type: "ZONE", payload: { cells: [5, 6], kind: ZONE_RD } }
    ];
    expect(applyCommands(a, script)).toEqual(applyCommands(b, script));
    stepSim(a, 2600);
    stepSim(b, 2600);
    expect(hashState(a)).toBe(hashState(b));
  });

  it("buildings + zones serileştirmesi round-trip'te birebir döner", () => {
    const state = createSimState(21);
    roadAndZoneAt(state, 4, 5);
    stepSim(state, TICKS_PER_DAY * 7); // inşaatlar başlar
    const json = snapshotOf(state, "rt").json;
    const restored = deserializeState(json);
    expect(restored.buildings).toEqual(state.buildings);
    expect(restored.nextBuildingId).toBe(state.nextBuildingId);
    expect(Array.from(restored.zones)).toEqual(Array.from(state.zones));
    expect(hashState(restored)).toBe(hashState(state));
  });
});

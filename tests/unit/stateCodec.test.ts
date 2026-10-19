import { describe, expect, it } from "vitest";
import { canonicalSerialize, deserializeState, hashState } from "../../src/sim/serialize";
import { createSimState, BUILDING_ACTIVE } from "../../src/sim/state";
import { ZONE_RD } from "../../src/sim-api/commands";

describe("kayıt hydrate doğrulaması", () => {
  it("geçerli güncel kaydı hash'i değişmeden yükler", () => {
    const state = createSimState(42);
    const loaded = deserializeState(canonicalSerialize(state));
    expect(hashState(loaded)).toBe(hashState(state));
  });

  it("eklenen hane şeması olmayan eski kaydı deterministik dönüştürür", () => {
    const state = createSimState(8);
    state.zones[5] = ZONE_RD;
    state.buildings.push({ id: 1, cell: 5, kind: ZONE_RD, level: 1, state: BUILDING_ACTIVE, occupancy: 2, readyDay: 0, stressDays: 0 });
    state.nextBuildingId = 2;
    const legacy = JSON.parse(canonicalSerialize(state)) as Record<string, unknown>;
    delete legacy.households;
    delete legacy.nextHouseholdId;
    delete legacy.rng;
    delete legacy.roads;
    const first = deserializeState(JSON.stringify(legacy));
    const second = deserializeState(JSON.stringify(legacy));
    expect(first.households).toEqual([
      { id: 1, buildingId: 1, birthDay: 0, lifeDays: Number.MAX_SAFE_INTEGER, deathBand: 0 },
      { id: 2, buildingId: 1, birthDay: 0, lifeDays: Number.MAX_SAFE_INTEGER, deathBand: 0 }
    ]);
    expect(first.nextHouseholdId).toBe(3);
    expect([...first.roads]).toEqual(Array(first.tiles * first.tiles).fill(0));
    expect([...first.zones]).toEqual([...state.zones]);
    expect(hashState(first)).toBe(hashState(second));
  });

  it.each([
    ["bozuk JSON", "{"],
    ["gelecek sim alanı", JSON.stringify({ ...JSON.parse(canonicalSerialize(createSimState(2))), schemaVersion: 999 })],
    ["kısa yol haritası", JSON.stringify({ ...JSON.parse(canonicalSerialize(createSimState(2))), roads: "" })],
    ["bellek taşıran harita", JSON.stringify({ ...JSON.parse(canonicalSerialize(createSimState(2))), tiles: 257 })],
    ["geçersiz hız", JSON.stringify({ ...JSON.parse(canonicalSerialize(createSimState(2))), speed: 4 })],
    ["bozuk hane-bina ilişkisi", JSON.stringify({ ...JSON.parse(canonicalSerialize(createSimState(2))), households: [[1, 999, 0, 10, 0]], nextHouseholdId: 2 })]
  ])("%s yüklemesini reddeder", (_label, json) => {
    expect(() => deserializeState(json)).toThrow();
  });

  it("5 MB üstü kaydı JSON parse etmeden reddeder", () => {
    expect(() => deserializeState(" ".repeat(5 * 1024 * 1024 + 1))).toThrow(/size/);
  });
});

import { describe, expect, it } from "vitest";
import { computeDemand } from "../../src/sim/demand";
import { cityProfile } from "../../src/sim/city";
import { economyPeriod } from "../../src/sim/economy";
import { computeHappiness } from "../../src/sim/happiness";
import { createSimState, BUILDING_ACTIVE } from "../../src/sim/state";
import { ZONE_CD, ZONE_RD } from "../../src/sim-api/commands";
import { canonicalSerialize, deserializeState, hashState, snapshotOf } from "../../src/sim/serialize";

describe("M6 hane, talep ve ekonomi", () => {
  it("hane demetlerini nüfus/iş toplulaştırmasına ve snapshot'a taşır", () => {
    const state = createSimState(42);
    state.buildings.push(
      { id: 1, cell: 1, kind: ZONE_RD, level: 1, state: BUILDING_ACTIVE, occupancy: 2, readyDay: 0, stressDays: 0 },
      { id: 2, cell: 2, kind: ZONE_CD, level: 1, state: BUILDING_ACTIVE, occupancy: 0, readyDay: 0, stressDays: 0 }
    );
    state.households.push(
      { id: 1, buildingId: 1, birthDay: 0, lifeDays: 900, deathBand: 3 },
      { id: 2, buildingId: 1, birthDay: 1, lifeDays: 1200, deathBand: 17 }
    );
    const profile = cityProfile(state);
    expect(profile.population).toBe(6);
    expect(profile.households).toBe(2);
    expect(profile.jobsTotal).toBeGreaterThan(0);
    expect(snapshotOf(state, "m6").stats.population).toBe(6);
  });

  it("RCI talebini sınırlar ve her puan faktörünü açıklar", () => {
    const state = createSimState(4);
    const result = computeDemand(state);
    expect([result.R, result.C, result.I, result.O].every((value) => value >= 0 && value <= 100)).toBe(true);
    expect(result.explain.r.factors.length).toBeGreaterThan(0);
    expect(result.explain.i.factors.length).toBe(2);
  });

  it("mutluluğu sözleşmedeki [26,88] aralığında tutar", () => {
    const state = createSimState(5);
    state.garbageBuffer = 10000;
    const score = computeHappiness(state).score;
    expect(score).toBeGreaterThanOrEqual(26);
    expect(score).toBeLessThanOrEqual(88);
  });

  it("dönem bütçesini vergi/bakım kalemleriyle uygular", () => {
    const state = createSimState(6);
    state.buildings.push({ id: 1, cell: 1, kind: ZONE_RD, level: 1, state: BUILDING_ACTIVE, occupancy: 1, readyDay: 0, stressDays: 0 });
    state.serviceBuildings.push({ id: 1, cell: 2, kind: 1 });
    economyPeriod(state, 12);
    expect(state.lastBudget.taxR).toBeGreaterThan(0);
    expect(state.lastBudget.upkeep).toBeGreaterThan(0);
    expect(state.money).toBe(120000 + state.lastBudget.net);
  });

  it("hane ve ekonomi durumu round-trip sonrası aynı hash'i üretir", () => {
    const state = createSimState(7);
    state.zones[2] = ZONE_RD;
    state.buildings.push({ id: 2, cell: 2, kind: ZONE_RD, level: 1, state: BUILDING_ACTIVE, occupancy: 1, readyDay: 0, stressDays: 0 });
    state.nextBuildingId = 3;
    state.households.push({ id: 1, buildingId: 2, birthDay: 3, lifeDays: 900, deathBand: 5 });
    state.nextHouseholdId = 2;
    state.money = 89000;
    const restored = deserializeState(canonicalSerialize(state));
    expect(hashState(restored)).toBe(hashState(state));
  });

  it("snapshot kilometre taşlarını boş şehirde kilitli ve koşul metniyle taşır", () => {
    const state = createSimState(11);
    const snap = snapshotOf(state, "m6-ms-empty");
    expect(snap.explain.milestones.map((item) => item.id)).toEqual(["population", "coverage", "budget"]);
    for (const item of snap.explain.milestones) {
      expect(item.achieved).toBe(false);
      expect(item.condition.length).toBeGreaterThan(0);
      expect(item.factors.length).toBeGreaterThan(0);
    }
    expect(snap.households).toEqual([]);
  });

  it("hane özetini hash'e girmeden snapshot'a taşır ve round-trip hash'i korur", () => {
    const state = createSimState(12);
    state.zones[2] = ZONE_RD;
    state.buildings.push({ id: 2, cell: 2, kind: ZONE_RD, level: 1, state: BUILDING_ACTIVE, occupancy: 1, readyDay: 0, stressDays: 0 });
    state.nextBuildingId = 3;
    state.households.push({ id: 1, buildingId: 2, birthDay: 3, lifeDays: 900, deathBand: 5 });
    state.nextHouseholdId = 2;
    const snap = snapshotOf(state, "m6-ms");
    expect(snap.households).toEqual([{ id: 1, buildingId: 2, birthDay: 3, lifeDays: 900 }]);
    expect(snap.explain.milestones).toHaveLength(3);
    const restored = deserializeState(canonicalSerialize(state));
    expect(hashState(restored)).toBe(hashState(state));
  });
});

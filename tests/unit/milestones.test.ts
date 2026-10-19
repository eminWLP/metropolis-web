import { describe, expect, it } from "vitest";
import { createSimState, BUILDING_ACTIVE } from "../../src/sim/state";
import { cityProfile, type CityProfile } from "../../src/sim/city";
import { computeMilestones } from "../../src/sim/milestones";
import { ZONE_RD } from "../../src/sim-api/commands";

/**
 * FR-PROG-001 kilometre taşları — TESTING §2 sınır değeri disiplini:
 * nüfus 99/100, kapsam tam 1/2 ve altı, bütçe dönem/net/kasa kapıları.
 */
function baseState() {
  const state = createSimState(3);
  state.buildings.push({ id: 1, cell: 1, kind: ZONE_RD, level: 1, state: BUILDING_ACTIVE, occupancy: 1, readyDay: 0, stressDays: 0 });
  state.households.push({ id: 1, buildingId: 1, birthDay: 0, lifeDays: 900, deathBand: 2 });
  return state;
}

function coversOf(
  police: number,
  health: number,
  fire: number,
  education: number,
  park: number
): CityProfile["covers"] {
  return { police, health, fire, education, park };
}

describe("sim kilometre taşları", () => {
  it("nüfus eşiğinde sınır değerleri: 99 kilitli, 100 açar", () => {
    const state = baseState();
    const profile = cityProfile(state);
    const below = computeMilestones(state, { ...profile, population: 99 })[0]!;
    expect(below.achieved).toBe(false);
    expect(below.progress).toBeLessThan(1);
    const atTarget = computeMilestones(state, { ...profile, population: 100 })[0]!;
    expect(atTarget.achieved).toBe(true);
    expect(atTarget.progress).toBe(1);
  });

  it("kapsama tam 1/2 oranını geçirir, altı geçirmez; 0 konutta kilitli kalır", () => {
    const state = baseState();
    const profile = cityProfile(state);
    // 5 hizmetten 2.5'i dolu = tam 1/2 (paylar konut binası oranıdır).
    const exact = computeMilestones(state, { ...profile, households: 10, covers: coversOf(1, 1, 0.5, 0, 0) })[1]!;
    expect(exact.achieved).toBe(true);
    expect(exact.progress).toBe(1);
    const below = computeMilestones(state, { ...profile, households: 10, covers: coversOf(1, 1, 0, 0, 0.4) })[1]!;
    expect(below.achieved).toBe(false);
    expect(below.progress).toBeLessThan(1);
    const noHomes = computeMilestones(state, { ...profile, households: 0, covers: coversOf(1, 1, 1, 1, 1) })[1]!;
    expect(noHomes.achieved).toBe(false);
    expect(noHomes.progress).toBe(0);
    expect(noHomes.condition.length).toBeGreaterThan(0);
  });

  it("bütçe ölçütü dönem, net ve kasa kapılarını ayrı ayrı uygular", () => {
    const state = baseState();
    const profile = cityProfile(state);
    const setBudget = (period: number, net: number): void => {
      state.lastBudget = { ...state.lastBudget, period, net };
    };
    setBudget(0, 0);
    expect(computeMilestones(state, profile)[2]!.achieved).toBe(false);
    setBudget(2, 0);
    expect(computeMilestones(state, profile)[2]!.achieved).toBe(false);
    setBudget(3, 0);
    state.money = 0;
    const achieved = computeMilestones(state, profile)[2]!;
    expect(achieved.achieved).toBe(true);
    expect(achieved.progress).toBe(1);
    setBudget(3, -1);
    expect(computeMilestones(state, profile)[2]!.achieved).toBe(false);
    setBudget(3, 0);
    state.money = -1;
    expect(computeMilestones(state, profile)[2]!.achieved).toBe(false);
  });

  it("her kilometre taşında sıra, etiket, dolu koşul, faktör ve 0..1 ilerleme vardır", () => {
    const state = baseState();
    const milestones = computeMilestones(state, cityProfile(state));
    expect(milestones.map((item) => item.id)).toEqual(["population", "coverage", "budget"]);
    expect(milestones.map((item) => item.label)).toEqual(["Nüfus", "Hizmet kapsaması", "Bütçe istikrarı"]);
    for (const item of milestones) {
      expect(item.condition.length).toBeGreaterThan(0);
      expect(item.factors.length).toBeGreaterThan(0);
      expect(item.progress).toBeGreaterThanOrEqual(0);
      expect(item.progress).toBeLessThanOrEqual(1);
    }
  });
});

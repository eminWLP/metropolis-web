import { fnv1a64Text } from "../core/hash";
import type { CommandRejection } from "../sim-api/commands";
import type { SpeedSetting } from "../sim-api/config";
import type { CityExplain, CityStats, HouseholdSummary } from "../sim-api/explain";
import { refreshInfrastructure } from "./infrastructure";
import { calendarOf } from "./state";
import type { SimState } from "./state";
import { bytesToBase64 } from "./base64";
export { base64ToBytes, bytesToBase64 } from "./base64";
import { cityProfile } from "./city";
import { computeDemand } from "./demand";
import { computeHappiness } from "./happiness";
import { computeMilestones } from "./milestones";

/**
 * Kanonik serileştirme + hash + snapshot (SYSTEM_SPEC §2.4, §14).
 * Anahtar sırası sabit nesne-literal sırasıyla korunur; türetilmiş alanlar
 * (calendar, sürüm sayaçları) hash'e girmez. M6: haneler + kasa + mutluluk +
 * son bütçe kanonikte; `explain`/`stats` snapshot'tadır ve hash'e girmez.
 * Snapshot'ta aktarılabilir ArrayBuffer kullanılır (D-011).
 */

export interface Snapshot {
  readonly id: string;
  readonly tick: number;
  readonly day: number;
  readonly period: number;
  readonly hour: number;
  readonly speed: SpeedSetting;
  /** Harita kenarı; render ve ghost aynı ölçeği kullanır. */
  readonly tiles: number;
  readonly hash: string;
  readonly json: string;
  /** utf8(json) — worker'da transferable olarak gönderilir (kopya düşer). */
  readonly bytes: ArrayBuffer;
  /** Yol haritası kopyası; worker iletisinde transferable (D-011; M3). */
  readonly roads: Uint8Array;
  /** Zon haritası kopyası; worker iletisinde transferable (D-011; M4). */
  readonly zones: Uint8Array;
  /** Yol katmanı sürüm sayacı: hash'e girmez (türetilmiş, tanısal; M3). */
  readonly roadsVersion: number;
  /** Zon katmanı sürüm sayacı: hash'e girmez (M4). */
  readonly zonesVersion: number;
  /** Bina katmanı sürüm sayacı: hash'e girmez (M4). */
  readonly buildingsVersion: number;
  /** Hizmet haritası kopyası: transferable (D-011; M5). */
  readonly serviceCells: Uint8Array;
  /** Türetilmiş şebeke harıtları: transferable (D-011; M5; kanonik şemada da var
   *  — deserialize yeniden hesaplar ve hash tutarlılığı doğrulanır). */
  readonly power: Uint8Array;
  readonly water: Uint8Array;
  /** Şehir çöp tamponu (SYSTEM_SPEC §8; M5). */
  readonly garbageBuffer: number;
  /** Hizmet katmanı sürüm sayacı: hash'e girmez (M5). */
  readonly serviceVersion: number;
  /** Kasa (M6, §10/D-009) ve mutluluk (M6, §9) — kanonik alanların kopyası. */
  readonly money: number;
  readonly happiness: number;
  readonly currentHappiness: number;
  /** Türetilmiş toplulaştırma + açıklama paketi (M6): hash'e girmez. */
  readonly stats: CityStats;
  readonly explain: CityExplain;
  /** Takip paneli için türetilmiş hane özeti (FR-CIT-002): hash'e girmez. */
  readonly households: readonly HouseholdSummary[];
  readonly rejections: CommandRejection[];
  /** Yalnız STEP_N yanıtlarında taşınır; hash'e girmez (tanısal alan). */
  readonly simStepMs?: number;
}

export function canonicalSerialize(state: SimState): string {
  const householdCounts = new Map<number, number>();
  for (const household of state.households) householdCounts.set(household.buildingId, (householdCounts.get(household.buildingId) ?? 0) + 1);
  return JSON.stringify({
    seed: state.seed,
    tick: state.tick,
    speed: state.speed,
    applied: state.applied,
    rng: [state.rng[0], state.rng[1], state.rng[2], state.rng[3]],
    tiles: state.tiles,
    roads: bytesToBase64(state.roads),
    zones: bytesToBase64(state.zones),
    serviceCells: bytesToBase64(state.serviceCells),
    serviceBuildings: state.serviceBuildings.map((service) => [
      service.id,
      service.cell,
      service.kind
    ]),
    nextServiceId: state.nextServiceId,
    garbageBuffer: state.garbageBuffer,
    power: bytesToBase64(state.power),
    water: bytesToBase64(state.water),
    buildings: state.buildings.map((building) => [
      building.id,
      building.cell,
      building.kind,
      building.level,
      building.state,
      householdCounts.has(building.id) ? householdCounts.get(building.id) : building.occupancy,
      building.readyDay,
      building.stressDays
    ]),
    nextBuildingId: state.nextBuildingId,
    households: state.households.map((household) => [
      household.id, household.buildingId, household.birthDay, household.lifeDays, household.deathBand
    ]),
    nextHouseholdId: state.nextHouseholdId,
    money: state.money,
    happiness: state.happiness,
    storedHappiness: state.happiness,
    budget: { ...state.lastBudget },
    pending: state.pending,
    events: state.events
  });
}

export function hashState(state: SimState): string {
  refreshInfrastructure(state); // türetilmiş ağlar hash'ten önce tazelensin
  return fnv1a64Text(canonicalSerialize(state));
}

export function snapshotOf(state: SimState, id: string, rejections: CommandRejection[] = []): Snapshot {
  const cal = calendarOf(state.tick);
  refreshInfrastructure(state); // snapshot taze türetilmiş ağ taşısın
  const json = canonicalSerialize(state);
  const bytes = new TextEncoder().encode(json);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  // Türetilmiş açıklama paketi (§5/§9/§10): tek profil iki puanlayıcı okur.
  const profile = cityProfile(state);
  const demand = computeDemand(state, profile);
  const happiness = computeHappiness(state, profile);
  const stats: CityStats = {
    population: profile.population,
    households: profile.households,
    jobsTotal: profile.jobsTotal,
    jobsFilled: profile.jobsFilled,
    workforce: profile.workforce
  };
  const explain: CityExplain = {
    demand: demand.explain,
    happiness: happiness.factors,
    happinessScore: happiness.score,
    budget: { ...state.lastBudget },
    housing: {
      capacity: profile.housingCapacity,
      occupied: profile.housingOccupied,
      free: profile.housingFree
    },
    utilities: { power: profile.powerShare, water: profile.waterShare },
    services: {
      police: profile.covers.police,
      health: profile.covers.health,
      fire: profile.covers.fire,
      education: profile.covers.education,
      park: profile.covers.park
    },
    milestones: computeMilestones(state, profile)
  };
  return {
    id,
    tick: cal.tick,
    day: cal.day,
    period: cal.period,
    hour: cal.hour,
    speed: state.speed,
    tiles: state.tiles,
    hash: fnv1a64Text(json),
    json,
    bytes: buffer,
    roads: state.roads.slice(),
    zones: state.zones.slice(),
    roadsVersion: state.roadsVersion,
    zonesVersion: state.zonesVersion,
    buildingsVersion: state.buildingsVersion,
    serviceCells: state.serviceCells.slice(),
    power: state.power.slice(),
    water: state.water.slice(),
    serviceVersion: state.serviceVersion,
    garbageBuffer: state.garbageBuffer,
    money: state.money,
    happiness: state.happiness,
    currentHappiness: happiness.score,
    stats,
    explain,
    households: state.households.map((household) => ({
      id: household.id,
      buildingId: household.buildingId,
      birthDay: household.birthDay,
      lifeDays: household.lifeDays
    })),
    rejections
  };
}

export { deserializeState } from "./stateCodec";

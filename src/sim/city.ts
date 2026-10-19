/**
 * Şehir toplulaştırma (M6) — D-008 hane birincil birim, lazy ajan:
 * bireysel davranış üretilmez; burada sadece yürüyen toplulaştırmalar var.
 * Türetilmiş değerlerden hiçbiri hash'e girmez (serialize.ts); talep ve
 * mutluluk bunları config ağırlıklarıyla puanlamak için okur (§5/§9).
 */

import { SERVICE_EDUCATION, SERVICE_FIRE, SERVICE_HEALTH, SERVICE_PARK, SERVICE_POLICE, SERVICE_PLANT, SERVICE_PUMP, type ServiceKind, ZONE_FAMILY, ZONE_I, ZONE_RD, ZONE_RY, type ZoneFamily, type ZoneKind } from "../sim-api/commands";
import { HOUSEHOLD_SIZE, LEVEL_CAPACITIES, MAX_BUILDING_LEVEL, WORKFORCE_SHARE_PERCENT } from "../sim-api/config";
import { BUILDING_ACTIVE, type Building, type SimState } from "./state";
import { isCellCovered, serviceCoverage } from "./infrastructure";

/** 5 hizmet kapsama payı: konut binalarının kaplı oranı (0..1). */
export interface ServiceCoverShares {
  readonly police: number;
  readonly health: number;
  readonly fire: number;
  readonly education: number;
  readonly park: number;
}

export interface CityProfile {
  population: number;
  households: number;
  workforce: number;
  housingCapacity: number;
  housingOccupied: number;
  housingFree: number;
  housingVacancyRate: number;
  jobsTotal: number;
  jobsFilled: number;
  jobsOpen: number;
  jobsFilledRatio: number;
  commercialSlots: number;
  industrySlots: number;
  officeSlots: number;
  fillsCommercial: number;
  fillsIndustrial: number;
  fillsOffice: number;
  powerShare: number;
  waterShare: number;
  covers: ServiceCoverShares;
  eduShare: number;
}

export function capacityOf(kind: ZoneKind, level: number): number {
  const table = LEVEL_CAPACITIES[kind] ?? [];
  return table[Math.min(level, MAX_BUILDING_LEVEL) - 1] ?? 0;
}

function activeBuildings(state: SimState): Building[] {
  return state.buildings.filter((building) => building.state === BUILDING_ACTIVE);
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function coverShares(state: SimState, residents: Building[]): ServiceCoverShares {
  const kinds: readonly ServiceKind[] = [SERVICE_POLICE, SERVICE_HEALTH, SERVICE_FIRE, SERVICE_EDUCATION, SERVICE_PARK];
  let police = 0;
  let health = 0;
  let fire = 0;
  let education = 0;
  let park = 0;
  if (residents.length === 0) {
    return { police: 0, health: 0, fire: 0, education: 0, park: 0 };
  }
  for (const kind of kinds) {
    const coverage = serviceCoverage(state, kind);
    let covered = 0;
    for (const building of residents) {
      if (isCellCovered(coverage, building.cell, state.tiles)) covered += 1;
    }
    const share = covered / residents.length;
    if (kind === SERVICE_POLICE) police = share;
    else if (kind === SERVICE_HEALTH) health = share;
    else if (kind === SERVICE_FIRE) fire = share;
    else if (kind === SERVICE_EDUCATION) education = share;
    else park = share;
  }
  return { police, health, fire, education, park };
}

function utilityShare(state: SimState, readings: Uint8Array, hasProducer: boolean): number {
  // Üretici yokken şehir kısıtsızdır (D-023): eksik şebeke paylaşım 1 sayılır.
  if (!hasProducer) return 1;
  const actives = activeBuildings(state);
  if (actives.length === 0) return 1;
  let served = 0;
  for (const building of actives) {
    if (readings[building.cell] === 1) served += 1;
  }
  return served / actives.length;
}

function hasService(state: SimState, kind: ServiceKind): boolean {
  for (const service of state.serviceBuildings) {
    if (service.kind === kind) return true;
  }
  return false;
}

/** Tek geçiş toplulaştırma; snapshot ve günlük adım aynı fonksiyonu çağırır. */
export function cityProfile(state: SimState): CityProfile {
  const actives = activeBuildings(state);
  const residential = actives.filter((building) => ZONE_FAMILY[building.kind] === "R");

  let housingCapacity = 0;
  let housingOccupied = 0;
  const householdCounts = new Map<number, number>();
  for (const household of state.households) householdCounts.set(household.buildingId, (householdCounts.get(household.buildingId) ?? 0) + 1);
  let commercialSlots = 0;
  let industrySlots = 0;
  let officeSlots = 0;
  for (const building of actives) {
    const capacity = capacityOf(building.kind, building.level);
    if (building.kind === ZONE_RD || building.kind === ZONE_RY) {
      housingCapacity += capacity;
      housingOccupied += householdCounts.has(building.id) ? householdCounts.get(building.id)! : building.occupancy;
    } else if (ZONE_FAMILY[building.kind] === "C") commercialSlots += capacity;
    else if (building.kind === ZONE_I) industrySlots += capacity;
    else officeSlots += capacity;
  }

  const population = housingOccupied * HOUSEHOLD_SIZE;
  const households = housingOccupied;
  const workforce = Math.floor((population * WORKFORCE_SHARE_PERCENT) / 100);

  const jobsTotal = commercialSlots + industrySlots + officeSlots;
  let fillRatio = 0;
  if (jobsTotal > 0) fillRatio = clamp01(workforce / jobsTotal);
  const jobsFilled = Math.floor(jobsTotal * fillRatio);
  let fillsCommercial = 0;
  let fillsIndustrial = 0;
  let fillsOffice = 0;
  if (jobsTotal > 0) {
    fillsCommercial = Math.floor(commercialSlots * fillRatio);
    fillsIndustrial = Math.floor(industrySlots * fillRatio);
    fillsOffice = Math.floor(officeSlots * fillRatio);
  }

  let powerShare = 1;
  let waterShare = 1;
  const plantCount = hasService(state, SERVICE_PLANT);
  const pumpCount = hasService(state, SERVICE_PUMP);
  if (plantCount) powerShare = utilityShare(state, state.power, plantCount);
  if (pumpCount) waterShare = utilityShare(state, state.water, pumpCount);

  const covers = coverShares(state, residential);

  return {
    population,
    households,
    workforce,
    housingCapacity,
    housingOccupied,
    housingFree: Math.max(0, housingCapacity - housingOccupied),
    housingVacancyRate: housingCapacity > 0 ? clamp01((housingCapacity - housingOccupied) / housingCapacity) : 0,
    jobsTotal,
    jobsFilled,
    jobsOpen: jobsTotal - jobsFilled,
    jobsFilledRatio: jobsTotal > 0 ? clamp01(jobsFilled / jobsTotal) : 0,
    commercialSlots,
    industrySlots,
    officeSlots,
    fillsCommercial,
    fillsIndustrial,
    fillsOffice,
    powerShare,
    waterShare,
    covers,
    eduShare: covers.education
  };
}

/** Aile bazlı iş-slot toplulaştırması (demand.ts/happiness ortak okuma). */
export function slotsOfFamily(profile: CityProfile, family: ZoneFamily): number {
  if (family === "C") return profile.commercialSlots;
  if (family === "I") return profile.industrySlots;
  if (family === "O") return profile.officeSlots;
  return 0;
}

export function filledOfFamily(profile: CityProfile, family: ZoneFamily): number {
  if (family === "C") return profile.fillsCommercial;
  if (family === "I") return profile.fillsIndustrial;
  if (family === "O") return profile.fillsOffice;
  return 0;
}

/**
 * Gerçek RCI talebi (M6) — SYSTEM_SPEC §5: D = clamp(Σ round(w×f), 0, 100);
 * tüm ağırlıklar config'tedir (D-010) ve her f explain kaydına düşer
 * (FR-ECO-001). M4'ün SYNTHETIC_DEMAND köprüsü bu dosya ile silinir;
 * growth.ts aile talebini buradan okur.
 * Yerel harcama gücü, ihracat sabit-sınır ve eğitim erişimi ilk bağlarıdır;
 * üretim zinciri (T5) sonraki fazda ağırlık 0 terimlerle genişler.
 */

import {
  ATTRACTIVENESS_BASE,
  DEMAND_WEIGHTS,
  EXPORT_DEMAND,
  GARBAGE_BADGE_THRESHOLD,
  JOB_OPENING_SCALE,
  LABOUR_SCALE,
  SPEND_PER_PERSON,
  COMM_CAP_SPEND,
  COMM_TRADE_SCALE,
  TAX_NEUTRAL_RATE_PERMILLE,
  TAX_RATE_PERMILLE,
  TAX_STRESS_RATE_PERMILLE
} from "../sim-api/config";
import type { DemandExplain, DemandExplainFamily, ExplainFactor } from "../sim-api/explain";
import type { SimState } from "./state";
import { cityProfile, type CityProfile } from "./city";

export interface DemandResult {
  readonly R: number;
  readonly C: number;
  readonly I: number;
  readonly O: number;
  readonly explain: DemandExplain;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function clampDemand(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function factor(name: string, weight: number, value: number): ExplainFactor {
  return { name, weight, value, contribution: Math.round(weight * value) };
}

const SCALE = 100;

/** Konut talebi: iş boşluğu +, konut sıkışıklığı +, çekicilik +;
 *  kirlilik ve vergi baskısı −. */
function residentialDemand(
  state: SimState,
  profile: CityProfile
): DemandExplainFamily {
  const weights = DEMAND_WEIGHTS.R;
  const openRatio = clamp01(
    profile.jobsOpen / Math.max(profile.jobsTotal, JOB_OPENING_SCALE)
  );
  const tightness = 1 - profile.housingVacancyRate;
  const attract = clamp01(
    (ATTRACTIVENESS_BASE + (SCALE - ATTRACTIVENESS_BASE) * serviceMean(profile)) / SCALE
  );
  const pollution = clamp01(state.garbageBuffer / GARBAGE_BADGE_THRESHOLD);
  const taxStress = clamp01(
    (TAX_RATE_PERMILLE.R - TAX_NEUTRAL_RATE_PERMILLE) /
      Math.max(1, TAX_STRESS_RATE_PERMILLE - TAX_NEUTRAL_RATE_PERMILLE)
  );
  const factors: ExplainFactor[] = [
    factor("iş boşluğu oranı", weights.jobs, openRatio),
    {
      name: "konut sıkışıklığı (1−boş konut oranı)",
      weight: weights.vacancy,
      value: tightness,
      contribution: Math.round(weights.vacancy * tightness)
    },
    factor("çekicilik (hizmet + çevre)", weights.attract, attract),
    {
      name: "kirlilik (çöp tamponu)",
      weight: -weights.pollution,
      value: pollution,
      contribution: -Math.round(weights.pollution * pollution)
    },
    {
      name: "vergi baskısı",
      weight: -weights.tax,
      value: taxStress,
      contribution: -Math.round(weights.tax * taxStress)
    }
  ];
  let total = 0;
  for (const item of factors) total += item.contribution;
  return { demand: clampDemand(Math.round(total)), factors };
}

function serviceMean(profile: CityProfile): number {
  const covers = profile.covers;
  return (covers.police + covers.health + covers.fire + covers.education + covers.park) / 5;
}

/** Ticari talep: yerel harcama gücü / ticari harcama kapasitesi oranı (T5). */
function commercialDemand(profile: CityProfile): DemandExplainFamily {
  const weight = DEMAND_WEIGHTS.C.spend;
  const spend = profile.population * SPEND_PER_PERSON;
  const capacity = profile.commercialSlots * COMM_CAP_SPEND;
  const ratio = clamp01(spend / Math.max(1, capacity));
  const item = factor("harcama / kapasite oranı", weight, ratio);
  const total = clampDemand(item.contribution);
  return { demand: total, factors: [item] };
}

/** Sanayi talebi: işgücü oranı + ihracat açığı (dış pazar sabit-sınır). */
function industrialDemand(profile: CityProfile): DemandExplainFamily {
  const weights = DEMAND_WEIGHTS.I;
  const labourRatio = clamp01(
    profile.workforce / Math.max(1, profile.industrySlots + LABOUR_SCALE)
  );
  const exportGap = clamp01(1 - profile.fillsIndustrial / Math.max(1, EXPORT_DEMAND));
  const factors: ExplainFactor[] = [
    factor("işgücü oranı", weights.labour, labourRatio),
    factor("ihracat açığı", weights.export, exportGap)
  ];
  let total = 0;
  for (const item of factors) total += item.contribution;
  return { demand: clampDemand(total), factors };
}

/** Ofis talebi: eğitim erişimi + ticaret hacmi oransal yaklaşıması. */
function officeDemand(profile: CityProfile): DemandExplainFamily {
  const weights = DEMAND_WEIGHTS.O;
  const tradeRatio = clamp01(profile.fillsCommercial / Math.max(1, COMM_TRADE_SCALE));
  const factors: ExplainFactor[] = [
    factor("eğitim erişimi", weights.education, profile.eduShare),
    factor("ticaret hacmi", weights.trade, tradeRatio)
  ];
  let total = 0;
  for (const item of factors) total += item.contribution;
  return { demand: clampDemand(total), factors };
}

/** Gerçek talep; profile verilirse tek BFS setiyle hesaplanır. */
export function computeDemand(
  state: SimState,
  profile?: CityProfile
): DemandResult {
  const resolved = profile ?? cityProfile(state);
  const r = residentialDemand(state, resolved);
  const c = commercialDemand(resolved);
  const i = industrialDemand(resolved);
  const o = officeDemand(resolved);
  return {
    R: r.demand,
    C: c.demand,
    I: i.demand,
    O: o.demand,
    explain: { r, c, i, o }
  };
}

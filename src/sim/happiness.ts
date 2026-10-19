/**
 * Mutluluk (M6) — SYSTEM_SPEC §9: M = 50 + Σ(+kısıt ≤ 38) + Σ(−kısıt ≥ −24)
 * → fiilen aralık [26,88] (T4 bilinçli karar; UI "0-100" iddia etmez).
 * Katsayılar config'ten; her faktör explain kaydına düşer (FR-UI-002/003).
 * Günlük tazeleme adım sırasının sonundadır (step.ts) ve kanonik formdadır.
 */

import {
  GARBAGE_BADGE_THRESHOLD,
  HAPPINESS_NEGATIVE_CAP,
  HAPPINESS_POSITIVE_CAP,
  HAPPINESS_WEIGHTS,
  TAX_NEUTRAL_RATE_PERMILLE,
  TAX_RATE_PERMILLE,
  TAX_STRESS_RATE_PERMILLE
} from "../sim-api/config";
import { type ZoneFamily } from "../sim-api/commands";
import type { ExplainFactor } from "../sim-api/explain";
import type { SimState } from "./state";
import { cityProfile, type CityProfile } from "./city";

export interface HappinessResult {
  readonly score: number;
  readonly factors: readonly ExplainFactor[];
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function positive(factor: ExplainFactor): number {
  return factor.contribution > 0 ? factor.contribution : 0;
}

function negative(factor: ExplainFactor): number {
  return factor.contribution < 0 ? factor.contribution : 0;
}

function taxStressOf(family: ZoneFamily): number {
  return clamp01(
    (TAX_RATE_PERMILLE[family] - TAX_NEUTRAL_RATE_PERMILLE) /
      Math.max(1, TAX_STRESS_RATE_PERMILLE - TAX_NEUTRAL_RATE_PERMILLE)
  );
}

/** Ağırlıkları uygular, kısıtları keser ve kanonik skoru üretir. */
export function computeHappiness(state: SimState, profileIn?: CityProfile): HappinessResult {
  const profile = profileIn ?? cityProfile(state);
  const weights = HAPPINESS_WEIGHTS;
  const covers = profile.covers;
  const servicesMean =
    (covers.police + covers.health + covers.fire + covers.education + covers.park) / 5;
  const pollution = clamp01(state.garbageBuffer / GARBAGE_BADGE_THRESHOLD);
  const taxStress = taxStressOf("R");
  const factors: ExplainFactor[] = [
    {
      name: "istihdam (dolan iş oranı)",
      weight: weights.employment,
      value: profile.jobsFilledRatio,
      contribution: Math.round(weights.employment * profile.jobsFilledRatio)
    },
    {
      name: "şebeke (en zayıf kol)",
      weight: weights.utilities,
      value: Math.min(profile.powerShare, profile.waterShare),
      contribution: Math.round(
        weights.utilities * Math.min(profile.powerShare, profile.waterShare)
      )
    },
    {
      name: "hizmet erişimi (konut ortalaması)",
      weight: weights.services,
      value: servicesMean,
      contribution: Math.round(weights.services * servicesMean)
    },
    {
      name: "yeşil alan (park kapsaması)",
      weight: weights.parks,
      value: covers.park,
      contribution: Math.round(weights.parks * covers.park)
    },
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
  let posSum = 0;
  let negSum = 0;
  for (const item of factors) {
    posSum += positive(item);
    negSum += negative(item);
  }
  const cappedPos = Math.min(posSum, HAPPINESS_POSITIVE_CAP);
  const cappedNeg = Math.max(negSum, -HAPPINESS_NEGATIVE_CAP);
  const raw = 50 + cappedPos + cappedNeg;
  // Fiilen arlık config'ten türetilir: [50−24, 50+38] = [26,88] (§9).
  const floor = 50 - HAPPINESS_NEGATIVE_CAP;
  const ceiling = 50 + HAPPINESS_POSITIVE_CAP;
  const score = Math.max(floor, Math.min(ceiling, raw));
  return { score, factors };
}

/** Kanonik alanı tazeler; adım sırasının sonunda ve deserialize sonrasında çağrılır. */
export function refreshHappiness(state: SimState, profile?: CityProfile): void {
  state.happiness = computeHappiness(state, profile).score;
}

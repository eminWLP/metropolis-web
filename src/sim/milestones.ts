/**
 * Kilometre taşları (FR-PROG-001) — üç kent ilerlemesi ölçütü (SYSTEM_SPEC §13).
 * Hesap saf ve O(1)'dir: mevcut profil/son bütçe verisini okur; sonuç explain
 * paketine türetilmiş alan olarak girer (hash'e ve kanonik kayda girmez).
 * Ölçüt değerleri config'tedir (D-010); koşul metni kilitliyken de görünür kalır.
 */

import {
  MILESTONE_BUDGET_MIN_MONEY,
  MILESTONE_BUDGET_MIN_NET,
  MILESTONE_BUDGET_MIN_PERIOD,
  MILESTONE_COVERAGE_DEN,
  MILESTONE_COVERAGE_NUM,
  MILESTONE_POPULATION_TARGET
} from "../sim-api/config";
import type { ExplainFactor, MilestoneExplain } from "../sim-api/explain";
import type { CityProfile } from "./city";
import type { SimState } from "./state";

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/** Nüfus ölçütü: FR-BLD-001 ilk-100-nüfus eşiğiyle aynı hedefe kilitlenir. */
function populationMilestone(profile: CityProfile): MilestoneExplain {
  const target = MILESTONE_POPULATION_TARGET;
  const progress = clamp01(profile.population / target);
  return {
    id: "population",
    label: "Nüfus",
    achieved: profile.population >= target,
    progress,
    condition: `En az ${target} nüfus (${profile.population}/${target})`,
    factors: [{ name: "nüfus", value: progress, weight: 1, contribution: profile.population }]
  };
}

/** Kapsama ölçütü: 5 hizmetin konut payı ortalaması ≥ 1/2 (mutluluk
 *  servicesMean ile aynı oran); 0 konutta ilerleme kilitli kalır. */
function coverageMilestone(profile: CityProfile): MilestoneExplain {
  const covers = profile.covers;
  const mean = (covers.police + covers.health + covers.fire + covers.education + covers.park) / 5;
  const target = MILESTONE_COVERAGE_NUM / MILESTONE_COVERAGE_DEN;
  const percent = Math.round(target * 100);
  const hasHomes = profile.households > 0;
  const rows: readonly (readonly [string, number])[] = [
    ["polis kapsaması", covers.police],
    ["sağlık kapsaması", covers.health],
    ["itfaiye kapsaması", covers.fire],
    ["eğitim kapsaması", covers.education],
    ["park kapsaması", covers.park]
  ];
  // Her hizmet ortalamaya 1/5 katkı verir: ağırlık 20 puanlık katkı demektir.
  const factors: ExplainFactor[] = rows.map(([name, value]) => ({
    name,
    value,
    weight: 20,
    contribution: Math.round(20 * value)
  }));
  return {
    id: "coverage",
    label: "Hizmet kapsaması",
    achieved: hasHomes && mean >= target,
    progress: hasHomes ? clamp01(mean / target) : 0,
    condition: hasHomes
      ? `En az %${percent} hizmet kapsaması (${Math.round(mean * 100)}%)`
      : `En az %${percent} hizmet kapsaması — henüz konut yok`,
    factors
  };
}

/** Bütçe ölçütü: en az 3 dönem (12 günden) süregelen denge; dönem 0 iken kilitli. */
function budgetMilestone(state: SimState): MilestoneExplain {
  const budget = state.lastBudget;
  const netOk = budget.net >= MILESTONE_BUDGET_MIN_NET;
  const moneyOk = state.money >= MILESTONE_BUDGET_MIN_MONEY;
  const periodProgress = clamp01(budget.period / MILESTONE_BUDGET_MIN_PERIOD);
  return {
    id: "budget",
    label: "Bütçe istikrarı",
    achieved: budget.period >= MILESTONE_BUDGET_MIN_PERIOD && netOk && moneyOk,
    progress: netOk && moneyOk ? periodProgress : 0,
    condition:
      `En az ${MILESTONE_BUDGET_MIN_PERIOD} dönem, net ve kasa eksi değil ` +
      `(dönem ${budget.period}, net ${budget.net}, kasa ${state.money})`,
    factors: [
      { name: "dönem", value: periodProgress, weight: 1, contribution: budget.period },
      { name: "net denge", value: netOk ? 1 : 0, weight: 1, contribution: budget.net },
      { name: "kasa", value: moneyOk ? 1 : 0, weight: 1, contribution: state.money }
    ]
  };
}

/** Sıra sabittir: population, coverage, budget (UI geliştirimi bu sırayı okur). */
export function computeMilestones(state: SimState, profile: CityProfile): readonly MilestoneExplain[] {
  return [populationMilestone(profile), coverageMilestone(profile), budgetMilestone(state)];
}

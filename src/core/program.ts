/**
 * Günlük program (FR-CIT-002) — hane başına deterministik iş/okul/ev seçimi.
 * Çekirdek katmanı: yalnız core içini import eder; ağırlıklar parametre gelir
 * (config erişimi yok — ARCHITECTURE §3). Aynı (hane, gün) çifti her zaman aynı
 * programı üretir; seed zinciri prng mix32 desenindedir ve platformdan bağımsızdır.
 * state.rng ana akışına dokunulmaz: her çağrı kendi izole akışını kurar.
 */

import { nextIntBelow, seedRng } from "./prng";

export type DailyProgramKind = "work" | "school" | "home";

export interface DailyProgramWeights {
  readonly work: number;
  readonly school: number;
  readonly home: number;
}

/** (householdId, day) çiftini sabit çarpımlarla tek u32 seed'e karıştırır. */
function programSeed(householdId: number, day: number): number {
  let seed = 0x9e3779b9;
  seed = Math.imul(seed ^ householdId, 0x85ebca6b) >>> 0;
  seed = Math.imul(seed ^ day, 0xc2b2ae35) >>> 0;
  seed ^= seed >>> 15;
  return seed >>> 0;
}

/** Ağırlıklar bölümünde [0, toplam) aralığından çekilir; eşikler ağırlık sırasına göre uygulanır. */
export function dailyProgram(
  householdId: number,
  day: number,
  weights: DailyProgramWeights
): DailyProgramKind {
  const total = weights.work + weights.school + weights.home;
  if (!(total > 0)) {
    throw new Error("günlük program ağırlık toplamı pozitif olmalı");
  }
  const rng = seedRng(programSeed(householdId, day));
  const draw = nextIntBelow(rng, total);
  if (draw < weights.work) return "work";
  if (draw < weights.work + weights.school) return "school";
  return "home";
}

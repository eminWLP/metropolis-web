/**
 * Ekonomi (M6) — SYSTEM_SPEC §10, D-009 sübvansiyonsuz şeffaf ekonomi:
 * gelir = sector vergileri (RD/RY>tablo, CD, CY, I, O kalemleri), gider =
 * hizmet bakımı + kredi faizi; her kalem son dönem dökümüne düşer.
 * Bütçe DÖNEM başında (her 12 oyun günü, step.ts gün sınırı) hesaplanır;
 * kamusal inşa maliyeti komut İCRA anında tek seferlik tahsil edilir.
 * Borçlanma sınırı: money >= −LOAN_LIMIT; altına inen icra rejected döner.
 */

import { DAYS_PER_PERIOD, LOAN_INTEREST_DIVISOR, LOAN_LIMIT, SERVICE_UPKEEP, TAX_PER_LEVEL } from "../sim-api/config";
import { ZONE_CD, ZONE_CY, ZONE_I, ZONE_O, ZONE_RD, ZONE_RY, type ZoneKind } from "../sim-api/commands";
import { BUILDING_ACTIVE, type SimState } from "./state";

/** İcra anı ceza: bütçe sınırı aşılırsa mutasyon OLMADAN ret döner. */
export function chargeExecution(state: SimState, cost: number): { code: "no_funds"; detail: string } | null {
  if (state.money - cost < -LOAN_LIMIT) {
    return {
      code: "no_funds",
      detail: `bütçe yetersiz: ${cost} > kalan ${state.money + LOAN_LIMIT}`
    };
  }
  state.money -= cost;
  return null;
}

/** Dönem bütçe dökümü: gelir kalemleri (5 sektör) + gider + faiz (D-009). */
export function economyPeriod(state: SimState, day: number): void {
  const taxes: Record<ZoneKind, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  for (const building of state.buildings) {
    if (building.state !== BUILDING_ACTIVE) continue;
    const table = TAX_PER_LEVEL[building.kind];
    taxes[building.kind] += table[Math.min(building.level, table.length) - 1] ?? 0;
  }

  let upkeep = 0;
  for (const service of state.serviceBuildings) {
    upkeep += SERVICE_UPKEEP[service.kind] ?? 0;
  }

  const debt = state.money < 0 ? -state.money : 0;
  const loanInterest = debt > 0 ? Math.floor((debt * DAYS_PER_PERIOD) / LOAN_INTEREST_DIVISOR) : 0;

  const taxR = taxes[ZONE_RD] + taxes[ZONE_RY];
  const taxCd = taxes[ZONE_CD];
  const taxCy = taxes[ZONE_CY];
  const taxI = taxes[ZONE_I];
  const taxO = taxes[ZONE_O];
  const net = taxR + taxCd + taxCy + taxI + taxO - upkeep - loanInterest;
  state.money += net;
  state.lastBudget = {
    period: Math.floor(day / DAYS_PER_PERIOD),
    taxR,
    taxCd,
    taxCy,
    taxI,
    taxO,
    upkeep,
    loanInterest,
    net
  };
}

/** Bütçe dönem sayısı döndü mü? (gün sınırı step.ts'ten geçer) */
export function isPeriodBoundary(day: number): boolean {
  return day % DAYS_PER_PERIOD === 0;
}

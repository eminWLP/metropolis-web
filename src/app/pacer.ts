/**
 * Hız temelli tick bütçeleri (pacer) — zaman çerçevesi sim'de değil;
 * sim yalnız istenen tick sayısını deterministik işler (SYSTEM_SPEC §1).
 * Kesir artıklarını taşır, spiral engel için kare başına üst sınır koyar.
 */

import { TICK_MS, type SpeedSetting } from "../sim-api/config";

export const MAX_TICKS_PER_FRAME = 12;

export interface Pacer {
  stepFor(elapsedMs: number, speed: SpeedSetting): number;
  /** Duraklama/kkadra kaybı sonrası birikmiş atığı boşaltır. */
  reset(): void;
}

export function createPacer(): Pacer {
  let carryMs = 0;
  return {
    stepFor(elapsedMs: number, speed: SpeedSetting): number {
      if (speed === 0 || elapsedMs <= 0) {
        carryMs = 0;
        return 0;
      }
      carryMs += elapsedMs * speed;
      const ticks = Math.min(MAX_TICKS_PER_FRAME, Math.floor(carryMs / TICK_MS));
      carryMs -= ticks * TICK_MS;
      return ticks;
    },
    reset(): void {
      carryMs = 0;
    }
  };
}

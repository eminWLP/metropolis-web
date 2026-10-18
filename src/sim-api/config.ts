/**
 * Sayısal varsayılan yapılandırma (D-010) — M1 değerleri SYSTEM_SPEC §0/§1 ile birebir.
 * Sim bunları okur; ana iş parçacığı aynı sabitleri UI ölçeği için kullanır.
 */

export const TICK_MS = 100;
export const TICKS_PER_HOUR = 37.5;
export const TICKS_PER_DAY = 900;
export const DAYS_PER_PERIOD = 12;

/** M2'de dev harita; gerçek haritaya M4'te kilitlenir (SYSTEM_SPEC §3).
 *  M3'te 8→16 büyütüldü: 8×8 alan yol şebeke modeli için anlamsız küçüktü. */
export const MAP_TILES = 16;

export type SpeedSetting = 0 | 1 | 2 | 3;

/** SECURITY §7: komut kuyruğu taşması hizmet reddi değildir; üst sınır sabittir. */
export const MAX_PENDING_COMMANDS = 256;

/** M3 yol bütçeleri: tek komutta en fazla hücre; kapasite ve tıkanıklık
 *  katsayısı tedbirî değerleridir (M6 işe gidiş ölçeklemesinde veriye sınar —
 *  SYSTEM_SPEC yol satırları yazılınca hizalanır). */
export const MAX_ROAD_CELLS = 512;
export const ROAD_CAPACITY_STREET = 200;
export const ROAD_CAPACITY_BOULEVARD = 700;
export const ROAD_CONGESTION_K = 2;

export interface SimConfigDefaults {
  readonly tickMs: typeof TICK_MS;
  readonly ticksPerHour: typeof TICKS_PER_HOUR;
  readonly ticksPerDay: typeof TICKS_PER_DAY;
  readonly daysPerPeriod: typeof DAYS_PER_PERIOD;
  readonly mapTiles: typeof MAP_TILES;
  readonly maxPendingCommands: typeof MAX_PENDING_COMMANDS;
  readonly maxRoadCells: typeof MAX_ROAD_CELLS;
  readonly roadCapacityStreet: typeof ROAD_CAPACITY_STREET;
  readonly roadCapacityBoulevard: typeof ROAD_CAPACITY_BOULEVARD;
  readonly roadCongestionK: typeof ROAD_CONGESTION_K;
}

export const DEFAULT_CONFIG: SimConfigDefaults = {
  tickMs: TICK_MS,
  ticksPerHour: TICKS_PER_HOUR,
  ticksPerDay: TICKS_PER_DAY,
  daysPerPeriod: DAYS_PER_PERIOD,
  mapTiles: MAP_TILES,
  maxPendingCommands: MAX_PENDING_COMMANDS,
  maxRoadCells: MAX_ROAD_CELLS,
  roadCapacityStreet: ROAD_CAPACITY_STREET,
  roadCapacityBoulevard: ROAD_CAPACITY_BOULEVARD,
  roadCongestionK: ROAD_CONGESTION_K
};

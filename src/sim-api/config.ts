/**
 * Sayısal varsayılan yapılandırma (D-010) — M1 değerleri SYSTEM_SPEC §0/§1 ile birebir.
 * Sim bunları okur; ana iş parçacığı aynı sabitleri UI ölçeği için kullanır.
 */

import {
  SERVICE_FIRE,
  SERVICE_GARBAGE,
  SERVICE_HEALTH,
  SERVICE_PLANT,
  SERVICE_POLICE,
  SERVICE_PUMP,
  SERVICE_EDUCATION,
  SERVICE_PARK,
  type ServiceKind,
  ZONE_CD,
  ZONE_CY,
  ZONE_I,
  ZONE_O,
  ZONE_RD,
  ZONE_RY,
  type ZoneFamily,
  type ZoneKind
} from "./commands";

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

/** M4 zon/büyüme parametreleri (SYSTEM_SPEC §6). Kapasiteler ve talep değerleri
 *  tedbirîdir: M6 gerçek hane/talep modeli veriyle hizalar (D-010: hepsi config). */
export const MAX_ZONE_CELLS = 2048;
/** M4 yapay talep (satır: aile → D). FR-BLD-001 gerçek haneler M6'da. */
export const SYNTHETIC_DEMAND: Readonly<Record<ZoneFamily, number>> = {
  R: 60,
  C: 40,
  I: 70,
  O: 30
};
/** Günlük büyüme limiti: k = min(5, floor(D/20)); D <= 20 → büyüme yok. */
export const GROWTH_DAILY_MAX = 5;
export const GROWTH_DEMAND_DIVISOR = 20;
export const GROWTH_MIN_DEMAND = 20;
/** İnşaat süresi: 2..5 oyun günü (PRNG int; SYSTEM_SPEC §6). */
export const CONSTRUCTION_DAYS_MIN = 2;
export const CONSTRUCTION_DAYS_SPAN = 4;
export const MAX_BUILDING_LEVEL = 3;
/** Kapasite (hane) zon türü ve seviyeye göre: tablo index = seviye-1. */
export const LEVEL_CAPACITIES: Readonly<Record<ZoneKind, readonly number[]>> = {
  [ZONE_RD]: [4, 8, 12],
  [ZONE_RY]: [10, 24, 48],
  [ZONE_CD]: [4, 8, 12],
  [ZONE_CY]: [14, 36, 72],
  [ZONE_I]: [6, 12, 20],
  [ZONE_O]: [10, 24, 44]
};
/** Doluluk günlük artışı: etkin binada aile talebi eşik üstündeyken +1 hane. */
export const HOUSEHOLD_FILL_PER_DAY = 1;
/** Seviye yükselme: doluluk oranı (4/5) + talep eşiği; süre = inşaat aralığı. */
export const LEVEL_UP_OCCUPANCY_NUM = 4;
export const LEVEL_UP_OCCUPANCY_DEN = 5;
export const LEVEL_UP_MIN_DEMAND = 50;
/** Terk: aile talebi bu değer ALTINDAYKEN stres sayacı artar; eşik gün/dolu.
 *  0 = M4'te kapalı (gerçek stres kaynakları M5/M6'da yaşam akışına bağlanır). */
export const ABANDON_DEMAND_FLOOR = 0;
export const ABANDON_DAYS_THRESHOLD = 8;

/** M5 hizmet/altyapı parametreleri (SYSTEM_SPEC §7/§8). Kapasite/yarıçap
 *  değerleri tedbiridir: M6 ölçeklemesinde veriyle hizalanır (D-010).
 *  Yerleşme/bakım maliyetleri M6'da kasaya bağlanır; M5'te kayıt amaçlıdır. */
export const SERVICE_COST: Readonly<Record<ServiceKind, number>> = {
  [SERVICE_POLICE]: 3200,
  [SERVICE_HEALTH]: 4800,
  [SERVICE_FIRE]: 3600,
  [SERVICE_EDUCATION]: 4200,
  [SERVICE_PARK]: 1600,
  [SERVICE_PLANT]: 9000,
  [SERVICE_PUMP]: 6400,
  [SERVICE_GARBAGE]: 5200
};
export const SERVICE_UPKEEP: Readonly<Record<ServiceKind, number>> = {
  [SERVICE_POLICE]: 60,
  [SERVICE_HEALTH]: 90,
  [SERVICE_FIRE]: 70,
  [SERVICE_EDUCATION]: 80,
  [SERVICE_PARK]: 30,
  [SERVICE_PLANT]: 240,
  [SERVICE_PUMP]: 180,
  [SERVICE_GARBAGE]: 120
};
/** Kapsama izokronu: yol-adımı (BFS derinliği); yalnız cover türlerinde. */
export const SERVICE_COVER_RADIUS: Readonly<Record<ServiceKind, number>> = {
  [SERVICE_POLICE]: 3,
  [SERVICE_HEALTH]: 4,
  [SERVICE_FIRE]: 3,
  [SERVICE_EDUCATION]: 4,
  [SERVICE_PARK]: 2,
  [SERVICE_PLANT]: 0,
  [SERVICE_PUMP]: 0,
  [SERVICE_GARBAGE]: 3
};
/** Elektrik/su: üretici başına kapasite ve etkin bina başına yük (/aynı gün
 *  toplamında karşılaştırılır; kesim ağırlık sırası sim'de belirlenir). */
export const POWER_PLANT_CAPACITY = 60;
export const WATER_PUMP_CAPACITY = 60;
export const ELEC_LOAD: Readonly<Record<ZoneFamily, number>> = { R: 1, C: 2, I: 5, O: 3 };
export const WATER_LOAD: Readonly<Record<ZoneFamily, number>> = { R: 1, C: 1, I: 4, O: 2 };
/** Kesinti önceliği: küçük kod daha erken kesilir (SYSTEM_SPEC §8 ağırlık-sıra;
 *  konut en dayanıklı kabul edilir: R en sonda). */
export const OUTAGE_PRIORITY: Readonly<Record<ZoneFamily, number>> = { O: 0, I: 1, C: 2, R: 3 };
/** Çöp: etkin bina başına üretim / depo başına günlük toplama; taşma rozet
 *  eşiği birikim tamponunda (M6'da çevre cezası §5'e bağlanır). */
export const GARBAGE_PER_BUILDING: Readonly<Record<ZoneFamily, number>> = { R: 1, C: 2, I: 6, O: 1 };
export const GARBAGE_DEPOT_CAPACITY = 40;
export const GARBAGE_BADGE_THRESHOLD = 120;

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

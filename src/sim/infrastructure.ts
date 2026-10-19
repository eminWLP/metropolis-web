/**
 * Altyapı şebekeleri (M5) — SYSTEM_SPEC §8.
 * Elektrik/su: üretici (santral/pompa) hücrenin yol-ceplerinden yol ağı
 * üzerinden BFS ile taşınır; tüketici hücreler komşu şarj yoluna bakar.
 * Arz < talep olduğunda kesinti ağırlık-sıralıdır: önce yüksek ağırlığı
 * düşük olan tüketici kesilir (OUTAGE_PRIORITY), aynı öncelikte id artan.
 * Üretici yoksa şehir varsayılan şebeke varsayılır (kısıtlama devre dışı) —
 * bu M4 akışının bozulmaması ve M6 ekonomisinin gerçek üretici mantığını
 * getirmesine dek bilinçli MVP genişletmesidir (D-023).
 * Kapsama izokronu (FR-SVC-001) yol-adımı BFS'iyle tür başına hesaplanır;
 * türetiliştir ve kanonik hash'e girmez (hizmet etkileri M6'da bağlanır).
 */

import {
  ELEC_LOAD,
  GARBAGE_DEPOT_CAPACITY,
  GARBAGE_PER_BUILDING,
  OUTAGE_PRIORITY,
  POWER_PLANT_CAPACITY,
  SERVICE_COVER_RADIUS,
  WATER_LOAD,
  WATER_PUMP_CAPACITY
} from "../sim-api/config";
import {
  SERVICE_PLANT,
  SERVICE_PUMP,
  SERVICE_GARBAGE,
  ZONE_FAMILY,
  type ServiceKind,
  type ZoneFamily
} from "../sim-api/commands";
import { BUILDING_ABANDONED, BUILDING_ACTIVE } from "./state";
import type { SimState } from "./state";

/** 4-komşu ofsetleri: sabit dolaşım sırası (determinizm için kilitli). */
const NEIGHBORS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1]
];

/** Hücrenin 4-komşusu şarjlı YOL mu? (tüketici girişi; bina şarjı yol sayılmaz) */
function hasPoweredRoadNeighbor(
  roads: Uint8Array,
  grid: Uint8Array,
  cell: number,
  tiles: number
): boolean {
  const x = cell % tiles;
  const y = (cell / tiles) | 0;
  for (const [dx, dy] of NEIGHBORS) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= tiles || ny >= tiles) continue;
    const next = ny * tiles + nx;
    if (roads[next] !== 0 && grid[next] === 1) return true;
  }
  return false;
}

/** Üretici (santral/pompa) hücresinden yol ağını şarj eder (BFS, sınırsız). */
function chargeRoads(
  roads: Uint8Array,
  grid: Uint8Array,
  seedCell: number,
  tiles: number
): void {
  const queue: number[] = [];
  const x = seedCell % tiles;
  const y = (seedCell / tiles) | 0;
  for (const [dx, dy] of NEIGHBORS) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= tiles || ny >= tiles) continue;
    const next = ny * tiles + nx;
    if (roads[next] !== 0 && grid[next] === 0) {
      grid[next] = 1;
      queue.push(next);
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head]!;
    const cx = current % tiles;
    const cy = (current / tiles) | 0;
    for (const [dx, dy] of NEIGHBORS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= tiles || ny >= tiles) continue;
      const next = ny * tiles + nx;
      if (roads[next] !== 0 && grid[next] === 0) {
        grid[next] = 1;
        queue.push(next);
      }
    }
  }
}

interface ConsumerRow {
  readonly cell: number;
  readonly load: number;
  readonly priority: number;
  readonly id: number;
}

/** Tüketici satırları: yalnız üretici varken çağrılır; şebekeye bağlanmayan
 *  tüketici listeye girmez → hücresi kesintili kalır (rozet kaynağı app'te). */
function consumerRows(
  state: SimState,
  familyLoads: Readonly<Record<ZoneFamily, number>>,
  grids: Uint8Array
): ConsumerRow[] {
  const tiles = state.tiles;
  const rows: ConsumerRow[] = [];
  for (const building of state.buildings) {
    if (building.state === BUILDING_ABANDONED) continue; // terk edilen tüketici değil
    const family = ZONE_FAMILY[building.kind];
    rows.push({
      cell: building.cell,
      load: familyLoads[family],
      priority: OUTAGE_PRIORITY[family],
      id: building.id
    });
  }
  for (const service of state.serviceBuildings) {
    if (isProducer(service.kind)) continue; // üreticiler tüketici değildir
    rows.push({ cell: service.cell, load: 1, priority: -1, id: service.id });
  }
  const eligible: ConsumerRow[] = [];
  for (const row of rows) {
    if (!hasPoweredRoadNeighbor(state.roads, grids, row.cell, tiles)) continue;
    eligible.push(row);
  }
  return eligible;
}

function isProducer(kind: ServiceKind): boolean {
  return kind === SERVICE_PLANT || kind === SERVICE_PUMP;
}

/** Tüketici hücrelerini kapasiteye göre şarj eder; arz yetmezse ağırlık-sıra. */
function allocate(
  grid: Uint8Array,
  capacity: number,
  rows: readonly ConsumerRow[]
): void {
  let demand = 0;
  for (const row of rows) demand += row.load;
  if (demand <= capacity) {
    for (const row of rows) grid[row.cell] = 1;
    return;
  }
  const ordered = [...rows].sort((a, b) =>
    a.priority !== b.priority ? a.priority - b.priority : a.id - b.id
  );
  let budget = capacity;
  for (const row of ordered) {
    if (row.load <= budget) {
      grid[row.cell] = 1;
      budget -= row.load;
    }
  }
}

/** Elektrik/su şebekelerini türetilmiş haritalara yeniden kurar (idempotent). */
export function refreshInfrastructure(state: SimState): void {
  const plantCount = state.serviceBuildings.filter(
    (service) => service.kind === SERVICE_PLANT
  ).length;
  const pumpCount = state.serviceBuildings.filter(
    (service) => service.kind === SERVICE_PUMP
  ).length;
  state.power.fill(0);
  state.water.fill(0);
  if (plantCount === 0 && pumpCount === 0) return; // D-023: üretici yoksa kısıt yok

  if (plantCount > 0) {
    for (const service of state.serviceBuildings) {
      if (service.kind === SERVICE_PLANT) {
        chargeRoads(state.roads, state.power, service.cell, state.tiles);
      }
    }
    const rows = consumerRows(state, ELEC_LOAD, state.power);
    for (const service of state.serviceBuildings) {
      if (service.kind === SERVICE_PLANT) state.power[service.cell] = 1; // kaynak
    }
    allocate(state.power, plantCount * POWER_PLANT_CAPACITY, rows);
  }
  if (pumpCount > 0) {
    for (const service of state.serviceBuildings) {
      if (service.kind === SERVICE_PUMP) {
        chargeRoads(state.roads, state.water, service.cell, state.tiles);
      }
    }
    const rows = consumerRows(state, WATER_LOAD, state.water);
    for (const service of state.serviceBuildings) {
      if (service.kind === SERVICE_PUMP) state.water[service.cell] = 1;
    }
    allocate(state.water, pumpCount * WATER_PUMP_CAPACITY, rows);
  }
}

/** Kapsama izokronu (FR-SVC-001): yol-adımı BFS; hücre değeri = kaplandımı
 *  yol-adımı (0 şarjlı yol, kapsama içinde olan tüm yollar). Building hücresi
 *  kaplı sayılır: 4-komşu kaplı yol varsa (bina cepleri yollardan beslenir). */
export function serviceCoverage(state: SimState, kind: ServiceKind): Uint8Array {
  const tiles = state.tiles;
  const radius = SERVICE_COVER_RADIUS[kind];
  const coverage = new Uint8Array(tiles * tiles);
  if (radius === 0) return coverage;
  const seeds: number[] = [];
  for (const service of state.serviceBuildings) {
    if (service.kind !== kind) continue;
    const x = service.cell % tiles;
    const y = (service.cell / tiles) | 0;
    for (const [dx, dy] of NEIGHBORS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= tiles || ny >= tiles) continue;
      const road = ny * tiles + nx;
      if (state.roads[road] !== 0 && coverage[road] === 0) {
        coverage[road] = 1;
        seeds.push(road);
      }
    }
  }
  let depth = 1;
  let frontier = seeds;
  while (frontier.length > 0 && depth < radius) {
    const next: number[] = [];
    for (const current of frontier) {
      const cx = current % tiles;
      const cy = (current / tiles) | 0;
      for (const [dx, dy] of NEIGHBORS) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= tiles || ny >= tiles) continue;
        const cell = ny * tiles + nx;
        if (state.roads[cell] !== 0 && coverage[cell] === 0) {
          coverage[cell] = depth + 1;
          next.push(cell);
        }
      }
    }
    frontier = next;
    depth += 1;
  }
  return coverage;
}

/** Bina hücresi türün kapsamında mı? (4-komşu kaplı yol) */
export function isCellCovered(
  coverage: Uint8Array,
  cell: number,
  tiles: number
): boolean {
  const x = cell % tiles;
  const y = (cell / tiles) | 0;
  for (const [dx, dy] of NEIGHBORS) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= tiles || ny >= tiles) continue;
    if ((coverage[ny * tiles + nx] ?? 0) > 0) return true;
  }
  return false;
}

/** Günlük çöp pasoğu: üretim (etkin bina) - toplama (depo kapasitesi). */
export function applyGarbageDay(state: SimState): void {
  let production = 0;
  for (const building of state.buildings) {
    if (building.state !== BUILDING_ACTIVE) continue;
    production += GARBAGE_PER_BUILDING[ZONE_FAMILY[building.kind]];
  }
  const depotCount = state.serviceBuildings.filter(
    (service) => service.kind === SERVICE_GARBAGE
  ).length;
  const capacity = depotCount * GARBAGE_DEPOT_CAPACITY;
  state.garbageBuffer = Math.max(0, state.garbageBuffer + production - capacity);
}

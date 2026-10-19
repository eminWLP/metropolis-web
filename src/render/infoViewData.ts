import {
  SERVICE_EDUCATION,
  SERVICE_FIRE,
  SERVICE_HEALTH,
  SERVICE_PARK,
  SERVICE_PLANT,
  SERVICE_POLICE,
  SERVICE_PUMP
} from "../sim-api/commands";
import {
  LAND_VALUE_BASE,
  LAND_VALUE_POWER_BONUS,
  LAND_VALUE_ROAD_ACCESS,
  LAND_VALUE_SERVICE_BONUS,
  LAND_VALUE_SERVICE_RADIUS,
  LAND_VALUE_WATER_BONUS
} from "../sim-api/config";

export type InfoViewKind = "power" | "water" | "landValue";
export type UtilityViewKind = Exclude<InfoViewKind, "landValue">;
const VALUE_SERVICE_CODES = new Set<number>([SERVICE_POLICE, SERVICE_HEALTH, SERVICE_FIRE, SERVICE_EDUCATION, SERVICE_PARK]);

export interface UtilityCells {
  readonly sourceAvailable: boolean;
  readonly served: number[];
  readonly unserved: number[];
}

/** Görsel katman için şebeke kaynak ve hizmet hücrelerini sim kuralıyla sınıflar. */
export function utilityCells(
  view: UtilityViewKind,
  roads: Uint8Array,
  zones: Uint8Array,
  serviceCells: Uint8Array,
  power: Uint8Array,
  water: Uint8Array
): UtilityCells {
  const sourceKind = view === "power" ? SERVICE_PLANT : SERVICE_PUMP;
  const sourceAvailable = serviceCells.includes(sourceKind);
  const served: number[] = [];
  const unserved: number[] = [];
  if (!sourceAvailable) return { sourceAvailable, served, unserved };

  const grid = view === "power" ? power : water;
  const size = Math.min(roads.length, zones.length, serviceCells.length, grid.length);
  for (let cell = 0; cell < size; cell++) {
    if (roads[cell] === 0 && zones[cell] === 0 && serviceCells[cell] === 0) continue;
    if (grid[cell] === 1) served.push(cell);
    else unserved.push(cell);
  }
  return { sourceAvailable, served, unserved };
}

/** M7 gösterge formülü D-028; yerel erişimden türetilir, şehir ekonomisini etkilemez. */
export function landValueCells(
  tiles: number,
  roads: Uint8Array,
  serviceCells: Uint8Array,
  power: Uint8Array,
  water: Uint8Array
): Uint8Array {
  const size = tiles * tiles;
  const values = new Uint8Array(size);
  const hasPlant = serviceCells.includes(SERVICE_PLANT);
  const hasPump = serviceCells.includes(SERVICE_PUMP);
  for (let cell = 0; cell < size; cell++) {
    const x = cell % tiles;
    const y = Math.floor(cell / tiles);
    let value = LAND_VALUE_BASE;
    if (hasRoadNeighbor(roads, x, y, tiles)) value += LAND_VALUE_ROAD_ACCESS;
    if (hasPlant && power[cell] === 1) value += LAND_VALUE_POWER_BONUS;
    if (hasPump && water[cell] === 1) value += LAND_VALUE_WATER_BONUS;
    value += nearbyServiceKinds(serviceCells, x, y, tiles) * LAND_VALUE_SERVICE_BONUS;
    values[cell] = Math.min(100, value);
  }
  return values;
}

function hasRoadNeighbor(roads: Uint8Array, x: number, y: number, tiles: number): boolean {
  if (x > 0 && roads[y * tiles + x - 1] !== 0) return true;
  if (x + 1 < tiles && roads[y * tiles + x + 1] !== 0) return true;
  if (y > 0 && roads[(y - 1) * tiles + x] !== 0) return true;
  return y + 1 < tiles && roads[(y + 1) * tiles + x] !== 0;
}

function nearbyServiceKinds(serviceCells: Uint8Array, x: number, y: number, tiles: number): number {
  let found = 0;
  const radius = LAND_VALUE_SERVICE_RADIUS;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > radius) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= tiles || ny >= tiles) continue;
      const kind = serviceCells[ny * tiles + nx] ?? 0;
      if (VALUE_SERVICE_CODES.has(kind)) found |= 1 << (kind - 1);
    }
  }
  let count = 0;
  while (found !== 0) {
    count += found & 1;
    found >>>= 1;
  }
  return count;
}

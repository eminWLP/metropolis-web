import { MAP_TILES, MAX_EVENTS, MAX_PENDING_COMMANDS, START_MONEY } from "../sim-api/config";
import { validateCommand } from "../core/rules";
import { seedRng } from "../core/prng";
import type { Command } from "../sim-api/commands";
import type { Building, Household, ServiceBuilding, SimEvent, SimState } from "./state";
import { base64ToBytes } from "./base64";

const MAX_SAVE_BYTES = 5 * 1024 * 1024;
const MAX_MAP_TILES = 256;
const EVENT_KINDS: readonly SimEvent["kind"][] = [
  "SPEED_SET", "ROAD_BUILT", "ROAD_CLEARED", "ZONE_SET", "ZONE_CLEARED", "BULLDOZED",
  "BUILDING_STARTED", "BUILDING_COMPLETED", "BUILDING_LEVEL_UP", "BUILDING_ABANDONED",
  "SERVICE_BUILT", "SERVICE_REMOVED", "HOUSEHOLD_MOVED_IN", "HOUSEHOLD_DEATH", "COMMAND_REJECTED"
];
const SAVE_KEYS = new Set([
  "seed", "tick", "speed", "applied", "rng", "tiles", "roads", "zones", "serviceCells",
  "serviceBuildings", "nextServiceId", "garbageBuffer", "power", "water", "buildings",
  "nextBuildingId", "households", "nextHouseholdId", "money", "happiness", "storedHappiness", "infrastructureState",
  "budget", "pending", "events"
]);

interface SavedState {
  readonly seed: number;
  readonly tick: number;
  readonly speed: 0 | 1 | 2 | 3;
  readonly applied: number;
  readonly rng?: number[];
  readonly tiles?: number;
  readonly roads?: string;
  readonly zones?: string;
  readonly serviceCells?: string;
  readonly serviceBuildings?: number[][];
  readonly nextServiceId?: number;
  readonly garbageBuffer?: number;
  readonly power?: string;
  readonly water?: string;
  readonly infrastructureState?: boolean;
  readonly buildings?: number[][];
  readonly nextBuildingId?: number;
  readonly households?: number[][];
  readonly nextHouseholdId?: number;
  readonly money?: number;
  readonly happiness?: number;
  readonly storedHappiness?: number;
  readonly budget?: Partial<SimState["lastBudget"]>;
  readonly pending: SimState["pending"];
  readonly events: SimEvent[];
}

function fail(path: string, reason: string): never {
  throw new Error(`Kayıt geçersiz (${path}): ${reason}`);
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) fail(path, "nesne olmalı");
  return value as Record<string, unknown>;
}

function integer(value: unknown, path: string, min: number, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) fail(path, "tam sayı aralık dışında");
  return value;
}

function rows(value: unknown, path: string, width: number, maximum: number): number[][] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > maximum) fail(path, "dizi boyutu geçersiz");
  return value.map((row, index) => {
    if (!Array.isArray(row) || row.length !== width) fail(`${path}[${index}]`, `${width} alanlı demet olmalı`);
    return row.map((item, column) => integer(item, `${path}[${index}][${column}]`, 0));
  });
}

function uniqueIds(values: readonly number[], path: string): void {
  const seen = new Set<number>();
  for (const id of values) {
    if (id < 1 || seen.has(id)) fail(path, "kimlikler pozitif ve benzersiz olmalı");
    seen.add(id);
  }
}

function readBuildings(rowsData: number[][], cells: Uint8Array): Building[] {
  const result = rowsData.map((row, index) => {
    const [id, cell, kind, level, state, occupancy, readyDay, stressDays] = row;
    if (id! < 1 || cell! >= cells.length || kind! < 1 || kind! > 6 || level! < 1 || level! > 3 || state! > 2) fail(`buildings[${index}]`, "alan aralık dışında");
    return { id: id!, cell: cell!, kind: kind! as Building["kind"], level: level!, state: state! as Building["state"], occupancy: occupancy!, readyDay: readyDay!, stressDays: stressDays! };
  });
  uniqueIds(result.map((row) => row.id), "buildings.id");
  if (new Set(result.map((row) => row.cell)).size !== result.length) fail("buildings.cell", "hücreler benzersiz olmalı");
  return result;
}

function readServices(rowsData: number[][], cells: Uint8Array): ServiceBuilding[] {
  const result = rowsData.map((row, index) => {
    const [id, cell, kind] = row;
    if (id! < 1 || cell! >= cells.length || kind! < 1 || kind! > 8) fail(`serviceBuildings[${index}]`, "alan aralık dışında");
    return { id: id!, cell: cell!, kind: kind! as ServiceBuilding["kind"] };
  });
  uniqueIds(result.map((row) => row.id), "serviceBuildings.id");
  if (new Set(result.map((row) => row.cell)).size !== result.length) fail("serviceBuildings.cell", "hücreler benzersiz olmalı");
  return result;
}

function readHouseholds(rowsData: number[][], buildings: readonly Building[]): Household[] {
  const buildingIds = new Set(buildings.map((building) => building.id));
  const result = rowsData.map((row, index) => {
    const [id, buildingId, birthDay, lifeDays, deathBand] = row;
    if (id! < 1 || !buildingIds.has(buildingId!) || lifeDays! < 1 || deathBand! > 23) fail(`households[${index}]`, "alan aralık dışında veya bina bulunamadı");
    return { id: id!, buildingId: buildingId!, birthDay: birthDay!, lifeDays: lifeDays!, deathBand: deathBand! };
  });
  uniqueIds(result.map((row) => row.id), "households.id");
  const occupancy = new Map<number, number>();
  for (const household of result) occupancy.set(household.buildingId, (occupancy.get(household.buildingId) ?? 0) + 1);
  for (const building of buildings) {
    if (occupancy.get(building.id) !== undefined && occupancy.get(building.id) !== building.occupancy) fail("households", "hane sayısı bina doluluğuyla uyuşmuyor");
  }
  return result;
}

function decodeMap(value: unknown, path: string, size: number, optional = false): Uint8Array {
  if (optional && value === undefined) return new Uint8Array(size);
  if (typeof value !== "string") fail(path, "base64 metni olmalı");
  const decoded = base64ToBytes(value);
  if (decoded.length !== size) fail(path, `harita uzunluğu ${size} olmalı`);
  return decoded;
}

function readEvents(value: unknown): SimEvent[] {
  if (!Array.isArray(value) || value.length > MAX_EVENTS) fail("events", "dizi boyutu geçersiz");
  return value.map((entry, index) => {
    const event = record(entry, `events[${index}]`);
    if (typeof event.kind !== "string" || !EVENT_KINDS.includes(event.kind as SimEvent["kind"]) || typeof event.detail !== "string" || event.detail.length > 4096) fail(`events[${index}]`, "olay şekli geçersiz");
    return { tick: integer(event.tick, `events[${index}].tick`, 0), kind: event.kind as SimEvent["kind"], detail: event.detail };
  });
}

/** Güvenilmeyen kayıt önce doğrulanır; eski kanonik sürümlerde yalnız eklenen alanlar migrate edilir. */
export function deserializeState(json: string): SimState {
  if (typeof json !== "string" || new TextEncoder().encode(json).byteLength > MAX_SAVE_BYTES) fail("size", `kayıt ${MAX_SAVE_BYTES} bayttan küçük olmalı`);
  let parsed: unknown;
  try { parsed = JSON.parse(json) as unknown; } catch { return fail("json", "JSON çözümlenemedi"); }
  const raw = record(parsed, "root");
  for (const key of Object.keys(raw)) if (!SAVE_KEYS.has(key)) fail(key, "bilinmeyen kayıt alanı veya desteklenmeyen şema sürümü");
  if (raw.infrastructureState !== undefined && typeof raw.infrastructureState !== "boolean") fail("infrastructureState", "boolean olmalı");
  const saved = raw as unknown as SavedState;
  const seed = integer(saved.seed, "seed", 0, 0xffffffff);
  const tick = integer(saved.tick, "tick", 0);
  const speed = integer(saved.speed, "speed", 0, 3) as SavedState["speed"];
  const applied = integer(saved.applied, "applied", 0);
  const tiles = saved.tiles === undefined ? MAP_TILES : integer(saved.tiles, "tiles", 1, MAX_MAP_TILES);
  const size = tiles * tiles;
  const roads = decodeMap(saved.roads, "roads", size, true);
  const zones = decodeMap(saved.zones, "zones", size, true);
  const serviceCells = decodeMap(saved.serviceCells, "serviceCells", size, true);
  const power = decodeMap(saved.power, "power", size, true);
  const water = decodeMap(saved.water, "water", size, true);
  for (const [name, map, max] of [["roads", roads, 2], ["zones", zones, 6], ["serviceCells", serviceCells, 8], ["power", power, 1], ["water", water, 1]] as const) {
    if (map.some((value) => value > max)) fail(name, "bilinmeyen hücre kodu");
  }
  const buildingRows = rows(saved.buildings, "buildings", 8, size);
  const buildings = readBuildings(buildingRows, roads);
  const serviceRows = rows(saved.serviceBuildings, "serviceBuildings", 3, size);
  const serviceBuildings = readServices(serviceRows, roads);
  for (const service of serviceBuildings) if (serviceCells[service.cell] !== service.kind) fail("serviceBuildings", "tesis demeti hücre haritasıyla uyuşmuyor");
  for (let cell = 0; cell < serviceCells.length; cell++) {
    if (serviceCells[cell] !== 0 && !serviceBuildings.some((service) => service.cell === cell && service.kind === serviceCells[cell])) fail("serviceCells", "hücrede tesis demeti bulunamadı");
  }
  const householdRows = saved.households === undefined ? [] : rows(saved.households, "households", 5, size * 64);
  const households = readHouseholds(householdRows, buildings);
  if (saved.households === undefined) {
    let nextId = 1;
    for (const building of buildings) for (let index = 0; index < building.occupancy; index++) households.push({ id: nextId++, buildingId: building.id, birthDay: 0, lifeDays: Number.MAX_SAFE_INTEGER, deathBand: 0 });
  } else {
    const populationByBuilding = new Map<number, number>();
    for (const household of households) populationByBuilding.set(household.buildingId, (populationByBuilding.get(household.buildingId) ?? 0) + 1);
    if (buildings.some((building) => (populationByBuilding.get(building.id) ?? 0) !== building.occupancy)) fail("households", "hane sayısı bina doluluğuyla uyuşmuyor");
  }
  for (const building of buildings) if (zones[building.cell] !== building.kind) fail("buildings", "bina zon haritasıyla uyuşmuyor");
  if (households.length > size * 64) fail("households", "hane sayısı harita sınırını aşıyor");
  const rng = saved.rng === undefined ? seedRng(seed) : saved.rng;
  if (!Array.isArray(rng) || rng.length !== 4) fail("rng", "4 sayı bekleniyor");
  for (let index = 0; index < 4; index++) integer(rng[index], `rng[${index}]`, 0, 0xffffffff);
  if (rng.every((part) => part === 0)) fail("rng", "durum sıfır olamaz");
  if (!Array.isArray(saved.pending) || saved.pending.length > MAX_PENDING_COMMANDS) fail("pending", "kuyruk boyutu geçersiz");
  const pending = saved.pending.map((command, index) => {
    const validated = validateCommand(command, { cellCount: size, maxRoadCells: 512, maxZoneCells: 2048 });
    if (!validated.ok) fail(`pending[${index}]`, validated.detail);
    return validated.command;
  });
  const commandIds = new Set<string>();
  for (const command of pending) {
    if (commandIds.has(command.id)) fail("pending", "komut kimlikleri benzersiz olmalı");
    commandIds.add(command.id);
  }
  const events = readEvents(saved.events);
  const budgetRaw = saved.budget === undefined ? {} : record(saved.budget, "budget");
  const budgetKeys = ["period", "taxR", "taxCd", "taxCy", "taxI", "taxO", "upkeep", "loanInterest", "net"] as const;
  const budgetValues = budgetKeys.map((key) => integer(budgetRaw[key] ?? 0, `budget.${key}`, key === "net" ? -Number.MAX_SAFE_INTEGER : 0));
  const budget: SimState["lastBudget"] = {
    period: budgetValues[0]!, taxR: budgetValues[1]!, taxCd: budgetValues[2]!, taxCy: budgetValues[3]!,
    taxI: budgetValues[4]!, taxO: budgetValues[5]!, upkeep: budgetValues[6]!, loanInterest: budgetValues[7]!, net: budgetValues[8]!
  };
  const money = integer(saved.money ?? START_MONEY, "money", -Number.MAX_SAFE_INTEGER);
  const happiness = integer(saved.storedHappiness ?? saved.happiness ?? 50, "storedHappiness", 26, 88);
  const state: SimState = {
    seed, tiles, tick, speed, rng: [rng[0]!, rng[1]!, rng[2]!, rng[3]!],
    roads, zones, buildings,
    nextBuildingId: integer(saved.nextBuildingId ?? Math.max(1, ...buildings.map((row) => row.id + 1)), "nextBuildingId", Math.max(1, ...buildings.map((row) => row.id + 1))),
    serviceCells, serviceBuildings,
    nextServiceId: integer(saved.nextServiceId ?? Math.max(1, ...serviceBuildings.map((row) => row.id + 1)), "nextServiceId", Math.max(1, ...serviceBuildings.map((row) => row.id + 1))),
    garbageBuffer: integer(saved.garbageBuffer ?? 0, "garbageBuffer", 0), power, water,
    households,
    nextHouseholdId: integer(saved.nextHouseholdId ?? Math.max(1, ...households.map((row) => row.id + 1)), "nextHouseholdId", Math.max(1, ...households.map((row) => row.id + 1))),
    money, happiness, lastBudget: budget,
    roadsVersion: 0, zonesVersion: 0, buildingsVersion: 0, serviceVersion: 0,
    pending, applied, events
  };
  return tiles < MAP_TILES ? expandMap(state, MAP_TILES) : state;
}

function expandMap(state: SimState, tiles: number): SimState {
  const offset = Math.floor((tiles - state.tiles) / 2);
  const remapCell = (cell: number): number => {
    const x = cell % state.tiles + offset;
    const y = Math.floor(cell / state.tiles) + offset;
    return y * tiles + x;
  };
  const expandGrid = (source: Uint8Array): Uint8Array => {
    const target = new Uint8Array(tiles * tiles);
    for (let y = 0; y < state.tiles; y++) {
      const sourceStart = y * state.tiles;
      const targetStart = (y + offset) * tiles + offset;
      target.set(source.subarray(sourceStart, sourceStart + state.tiles), targetStart);
    }
    return target;
  };
  const pending = state.pending.map((command): Command => {
    const payload = command.payload;
    if (!("cells" in payload)) return command;
    return { ...command, payload: { ...payload, cells: payload.cells.map(remapCell) } } as Command;
  });
  return {
    ...state,
    tiles,
    roads: expandGrid(state.roads),
    zones: expandGrid(state.zones),
    serviceCells: expandGrid(state.serviceCells),
    power: expandGrid(state.power),
    water: expandGrid(state.water),
    buildings: state.buildings.map((building) => ({ ...building, cell: remapCell(building.cell) })),
    serviceBuildings: state.serviceBuildings.map((service) => ({ ...service, cell: remapCell(service.cell) })),
    pending
  };
}

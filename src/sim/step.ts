/**
 * Adım motoru (M1) — tick sırası SYSTEM_SPEC §1'in ilk dört satırına uyum:
 * komut kuyruğu → zaman ilerlemesi. M2'ye ağ/sistem sırası eklenir; bu dosya
 * bölünmeden büyütülmemeli (satır bütçesi AGENTS §4).
 */

import { validateCommand, cellsRoadFronted, type CommandBounds, type ValidatedCommand } from "../core/rules";
import { ROAD_NONE } from "../sim-api/commands";
import type { CommandRejection } from "../sim-api/commands";
import { MAX_EVENTS, MAX_PENDING_COMMANDS, MAX_ROAD_CELLS, MAX_ZONE_CELLS, ROAD_COST_PER_CELL, SERVICE_COST, TICKS_PER_DAY } from "../sim-api/config";
import { growthDay } from "./growth";
import { applyBulldoze, applyClearZone, applyZone } from "./zones";
import { applyBuildService } from "./services";
import { applyGarbageDay, refreshInfrastructure } from "./infrastructure";
import { expireHouseholds } from "./households";
import { chargeExecution, economyPeriod, isPeriodBoundary } from "./economy";
import { refreshHappiness } from "./happiness";
import type { SimEvent, SimState } from "./state";

export interface EnqueueResult {
  readonly accepted: number;
  readonly rejections: CommandRejection[];
}

/** Komutların fizik sınırları; harita kenarı durumdan, kalan sabittir. */
function boundsOf(state: SimState): CommandBounds {
  return {
    cellCount: state.tiles * state.tiles,
    maxRoadCells: MAX_ROAD_CELLS,
    maxZoneCells: MAX_ZONE_CELLS
  };
}

/** Komutları kuyruğa alır; sim nihai doğrulamayı adım başında yeniden yapar.
 *  Ret edilen her komut ayrıca olay günlüğüne düşer (explain geçmişi korunur). */
export function applyCommands(state: SimState, inputs: unknown[]): EnqueueResult {
  const rejections: CommandRejection[] = [];
  let accepted = 0;
  for (const input of inputs) {
    const room = state.pending.length < MAX_PENDING_COMMANDS;
    if (!room) {
      rejections.push(rejectOf(input, "bad_shape", "komut kuyruğu dolu (256)"));
      logRejection(state, "bad_shape", "komut kuyruğu dolu (256)");
      continue;
    }
    const validated = validateCommand(input, boundsOf(state));
    if (!validated.ok) {
      rejections.push({
        commandId: validated.commandId,
        code: validated.code,
        detail: validated.detail
      });
      logRejection(state, validated.code, `${validated.commandId}: ${validated.detail}`);
      continue;
    }
    if (validated.command.type === "ZONE" || validated.command.type === "BUILD_SERVICE") {
      // Zon/hizmet yalnız yol-cepli hücrede kurulur (SYSTEM_SPEC §6/§7);
      // FR-ROAD-005 no_road_access kodu burada kullanıcıya anında döner
      // (ret kuyruğa girmez).
      const cells = validated.command.payload.cells;
      if (!cellsRoadFronted(state.roads, cells, state.tiles)) {
        rejections.push({
          commandId: validated.command.id,
          code: "no_road_access",
          detail: `hücre=${cells[0]!} yol-cepi yok`
        });
        logRejection(state, "no_road_access", `${validated.command.id}: hücre=${cells[0]!} yol-cepi yok`);
        continue;
      }
    }
    state.pending.push(validated.command);
    accepted++;
  }
  return { accepted, rejections };
}

function logRejection(state: SimState, code: CommandRejection["code"], detail: string): void {
  pushEvent(state, "COMMAND_REJECTED", `${code} ${detail}`);
}

function rejectOf(input: unknown, code: CommandRejection["code"], detail: string): CommandRejection {
  const id = typeof input === "object" && input !== null && typeof (input as { id?: unknown }).id === "string"
    ? (input as { id: string }).id
    : "?";
  return { commandId: id, code, detail };
}

/** ticks kadar sabit adım ilerletir; sim yalnız burada mutasyona uğrar. */
export function stepSim(state: SimState, ticks: number): void {
  for (let i = 0; i < ticks; i++) {
    const queue = state.pending;
    state.pending = [];
    for (const command of queue) {
      const revalidated = validateCommand(command, boundsOf(state));
      if (!revalidated.ok) {
        pushEvent(state, "COMMAND_REJECTED", `${revalidated.commandId}: ${revalidated.code} ${revalidated.detail}`);
        continue;
      }
      executeCommand(state, revalidated.command);
    }
    const prevDay = Math.floor(state.tick / TICKS_PER_DAY);
    state.tick += 1;
    const nextDay = Math.floor(state.tick / TICKS_PER_DAY);
    if (nextDay !== prevDay) {
      // Sistem sırası (SYSTEM_SPEC §1, §6, §9, §10): taze şebeke → dönem
      // bütçesi (12 günde bir) → ölüm taraması → bina yaşam döngüsü (gerçek
      // talep + hane dolumu) → çöp pasoğu → mutluluk tazesi (gün sınırları).
      if (isPeriodBoundary(nextDay)) {
        economyPeriod(state, nextDay);
      }
      expireHouseholds(state, nextDay);
      growthDay(state, nextDay);
      applyGarbageDay(state);
      refreshHappiness(state);
      refreshInfrastructure(state);
    }
    // Komut anındaki mutasyonlardan sonra türetilmiş ağlar tazelensin.
    refreshInfrastructure(state);
  }
}

function executeCommand(state: SimState, command: ValidatedCommand): void {
  switch (command.type) {
    case "SET_SPEED":
      state.speed = command.payload.speed;
      pushEvent(state, "SPEED_SET", `hız=${command.payload.speed}`);
      state.applied += 1;
      break;
    case "BUILD_ROAD": {
      const cells = command.payload.cells;
      if (cells.every((cell) => state.roads[cell] === command.payload.kind)) {
        state.applied += 1;
        pushEvent(state, "ROAD_BUILT", `cells=${cells.length} changed=0 kind=${command.payload.kind}`);
        break;
      }
      const debt = chargeFor(state, command.id, ROAD_COST_PER_CELL[command.payload.kind] * cells.length);
      if (debt !== null) {
        pushEvent(state, "COMMAND_REJECTED", `${debt.commandId}: ${debt.code} ${debt.detail}`);
        break;
      }
      let changed = 0;
      for (const cell of cells) {
        if (state.roads[cell] !== command.payload.kind) {
          state.roads[cell] = command.payload.kind;
          changed += 1;
        }
      }
      pushEvent(state, "ROAD_BUILT", `cells=${cells.length} changed=${changed} kind=${command.payload.kind}`);
      if (changed > 0) {
        state.roadsVersion += 1;
      }
      state.applied += 1;
      break;
    }
    case "REMOVE_ROAD": {
      const cells = command.payload.cells;
      let cleared = 0;
      for (const cell of cells) {
        if (state.roads[cell] !== ROAD_NONE) {
          state.roads[cell] = ROAD_NONE;
          cleared += 1;
        }
      }
      pushEvent(state, "ROAD_CLEARED", `cells=${cells.length} cleared=${cleared}`);
      if (cleared > 0) {
        state.roadsVersion += 1;
      }
      state.applied += 1;
      break;
    }
    case "ZONE": {
      // Sim nihai politika: yolla araya giren değişiklik olsa da ret eşliyor.
      const result = applyZone(state, command.payload.cells, command.payload.kind);
      if (result.rejection !== null) {
        pushEvent(state, "COMMAND_REJECTED", `${command.id}: ${result.rejection.code} ${result.rejection.detail}`);
        break;
      }
      pushEvent(state, "ZONE_SET", `cells=${command.payload.cells.length} changed=${result.changed} kind=${command.payload.kind}`);
      state.applied += 1;
      break;
    }
    case "CLEAR_ZONE": {
      const result = applyClearZone(state, command.payload.cells);
      if (result.rejection !== null) {
        pushEvent(state, "COMMAND_REJECTED", `${command.id}: ${result.rejection.code} ${result.rejection.detail}`);
        break;
      }
      pushEvent(state, "ZONE_CLEARED", `cells=${command.payload.cells.length} cleared=${result.changed}`);
      state.applied += 1;
      break;
    }
    case "BULLDOZE": {
      const result = applyBulldoze(state, command.payload.cells);
      pushEvent(state, "BULLDOZED", `cells=${command.payload.cells.length} touched=${result.changed}`);
      state.applied += 1;
      break;
    }
    case "BUILD_SERVICE": {
      const debt = chargeFor(state, command.id, SERVICE_COST[command.payload.kind]);
      if (debt !== null) {
        pushEvent(state, "COMMAND_REJECTED", `${debt.commandId}: ${debt.code} ${debt.detail}`);
        break;
      }
      const result = applyBuildService(state, command.payload.cells, command.payload.kind);
      if (result.rejection !== null) {
        pushEvent(state, "COMMAND_REJECTED", `${command.id}: ${result.rejection.code} ${result.rejection.detail}`);
        break;
      }
      state.applied += 1;
      break;
    }
  }
}

function pushEvent(state: SimState, kind: SimEvent["kind"], detail: string): void {
  state.events.push({ tick: state.tick, kind, detail });
  // Olay günlüğü deterministik budanır: kanonik kayıt büyümesi üst sınırlıdır
  // (MAX_EVENTS; en eski olaylar düşer).
  if (state.events.length > MAX_EVENTS) {
    state.events.splice(0, state.events.length - MAX_EVENTS);
  }
}

/** İcra anı kamusal maliyet tahsisi (§10); kasa sınırı aşılırsa ret döner. */
function chargeFor(state: SimState, commandId: string, cost: number): CommandRejection | null {
  const debt = chargeExecution(state, cost);
  if (debt === null) return null;
  return { commandId, code: "no_funds", detail: debt.detail };
}

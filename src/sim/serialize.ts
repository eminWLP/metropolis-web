import { fnv1a64Text } from "../core/hash";
import type { CommandRejection } from "../sim-api/commands";
import { MAP_TILES, type SpeedSetting } from "../sim-api/config";
import { refreshInfrastructure } from "./infrastructure";
import { calendarOf } from "./state";
import type { Building, ServiceBuilding, SimState } from "./state";

/**
 * Kanonik serileştirme + hash + snapshot (SYSTEM_SPEC §2.4, §14).
 * Anahtar sırası sabit nesne-literal sırasıyla korunur; türetilmiş alanlar
 * (calendar, sürüm sayaçları) hash'e girmez. Yol (M3) ve zon (M4) tabloları
 * kanonik formda base64 metindir (Uint8Array JSON'da deterministik değildir);
 * binalar M4'te sabit alan sıralı sayı demetleridir. M5: hizmet haritası +
 * binaları + çöp tamponu kanonikte; türetilmiş şebeke haritaları (power/water)
 * da hash'e girer (§8 "yerel ağlar hash'e girer") — deserialize bunları
 * yeniden hesaplar ve birebir tutarlılık round-trip testiyle sınanır.
 * Snapshot'ta aktarılabilir ArrayBuffer kullanılır (D-011).
 */

export interface Snapshot {
  readonly id: string;
  readonly tick: number;
  readonly day: number;
  readonly period: number;
  readonly hour: number;
  readonly speed: SpeedSetting;
  /** Harita kenarı; render ve ghost aynı ölçeği kullanır. */
  readonly tiles: number;
  readonly hash: string;
  readonly json: string;
  /** utf8(json) — worker'da transferable olarak gönderilir (kopya düşer). */
  readonly bytes: ArrayBuffer;
  /** Yol haritası kopyası; worker iletisinde transferable (D-011; M3). */
  readonly roads: Uint8Array;
  /** Zon haritası kopyası; worker iletisinde transferable (D-011; M4). */
  readonly zones: Uint8Array;
  /** Yol katmanı sürüm sayacı: hash'e girmez (türetilmiş, tanısal; M3). */
  readonly roadsVersion: number;
  /** Zon katmanı sürüm sayacı: hash'e girmez (M4). */
  readonly zonesVersion: number;
  /** Bina katmanı sürüm sayacı: hash'e girmez (M4). */
  readonly buildingsVersion: number;
  /** Hizmet haritası kopyası: transferable (D-011; M5). */
  readonly serviceCells: Uint8Array;
  /** Türetilmiş şebeke harıtları: transferable (D-011; M5; kanonik şemada da var
   *  — deserialize yeniden hesaplar ve hash tutarlılığı doğrulanır). */
  readonly power: Uint8Array;
  readonly water: Uint8Array;
  /** Şehir çöp tamponu (SYSTEM_SPEC §8; M5). */
  readonly garbageBuffer: number;
  /** Hizmet katmanı sürüm sayacı: hash'e girmez (M5). */
  readonly serviceVersion: number;
  readonly rejections: CommandRejection[];
  /** Yalnız STEP_N yanıtlarında taşınır; hash'e girmez (tanısal alan). */
  readonly simStepMs?: number;
}

const B64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

const B64_REVERSE: Int8Array = (() => {
  const table = new Int8Array(128).fill(-1);
  for (let i = 0; i < B64_ALPHABET.length; i++) {
    table[B64_ALPHABET.charCodeAt(i)] = i;
  }
  return table;
})();

/** Kanonik base64: tablolu codec, pad yalnız sonda; btoa'ya güvenmez. */
export function bytesToBase64(bytes: Uint8Array): string {
  let text = "";
  const fullTriples = bytes.length - (bytes.length % 3);
  for (let i = 0; i < fullTriples; i += 3) {
    const triple = (bytes[i]! << 16) | (bytes[i + 1]! << 8) | bytes[i + 2]!;
    text +=
      B64_ALPHABET.charAt((triple >>> 18) & 63) +
      B64_ALPHABET.charAt((triple >>> 12) & 63) +
      B64_ALPHABET.charAt((triple >>> 6) & 63) +
      B64_ALPHABET.charAt(triple & 63);
  }
  const rest = bytes.length - fullTriples;
  if (rest === 1) {
    const triple = bytes[fullTriples]! << 16;
    text += B64_ALPHABET.charAt((triple >>> 18) & 63) + B64_ALPHABET.charAt((triple >>> 12) & 63) + "==";
  } else if (rest === 2) {
    const triple = (bytes[fullTriples]! << 16) | (bytes[fullTriples + 1]! << 8);
    text +=
      B64_ALPHABET.charAt((triple >>> 18) & 63) +
      B64_ALPHABET.charAt((triple >>> 12) & 63) +
      B64_ALPHABET.charAt((triple >>> 6) & 63) +
      "=";
  }
  return text;
}

function b64Sextet(code: number): number {
  return code < 128 ? B64_REVERSE[code]! : -1;
}

/** Katı base64: 4'ün katı uzunluk, dolgu yalnız sonda, geçersiz karakter reddi. */
export function base64ToBytes(text: string): Uint8Array {
  if (text.length % 4 !== 0) {
    throw new Error(`base64 uzunluğu 4'ün katı olmalı: ${text.length}`);
  }
  const padCount = text.endsWith("==") ? 2 : text.endsWith("=") ? 1 : 0;
  const bytes = new Uint8Array((text.length / 4) * 3 - padCount);
  let write = 0;
  for (let i = 0; i < text.length; i += 4) {
    const isLastQuad = i + 4 === text.length;
    const c0 = b64Sextet(text.charCodeAt(i));
    const c1 = b64Sextet(text.charCodeAt(i + 1));
    const c2 = b64Sextet(text.charCodeAt(i + 2));
    const c3 = b64Sextet(text.charCodeAt(i + 3));
    if (c0 < 0 || c1 < 0 || (!isLastQuad && (c2 < 0 || c3 < 0))) {
      throw new Error(`base64 geçersiz karakter: ${text.slice(i, i + 4)}`);
    }
    const triple =
      ((c0 & 63) << 18) | ((c1 & 63) << 12) | ((c2 < 0 ? 0 : c2) << 6) | (c3 < 0 ? 0 : c3);
    if (write < bytes.length) bytes[write++] = (triple >>> 16) & 255;
    if (write < bytes.length) bytes[write++] = (triple >>> 8) & 255;
    if (write < bytes.length) bytes[write++] = triple & 255;
  }
  return bytes;
}

export function canonicalSerialize(state: SimState): string {
  return JSON.stringify({
    seed: state.seed,
    tick: state.tick,
    speed: state.speed,
    applied: state.applied,
    rng: [state.rng[0], state.rng[1], state.rng[2], state.rng[3]],
    tiles: state.tiles,
    roads: bytesToBase64(state.roads),
    zones: bytesToBase64(state.zones),
    serviceCells: bytesToBase64(state.serviceCells),
    serviceBuildings: state.serviceBuildings.map((service) => [
      service.id,
      service.cell,
      service.kind
    ]),
    nextServiceId: state.nextServiceId,
    garbageBuffer: state.garbageBuffer,
    power: bytesToBase64(state.power),
    water: bytesToBase64(state.water),
    buildings: state.buildings.map((building) => [
      building.id,
      building.cell,
      building.kind,
      building.level,
      building.state,
      building.occupancy,
      building.readyDay,
      building.stressDays
    ]),
    nextBuildingId: state.nextBuildingId,
    pending: state.pending,
    events: state.events
  });
}

export function hashState(state: SimState): string {
  refreshInfrastructure(state); // türetilmiş ağlar hash'ten önce tazelensin
  return fnv1a64Text(canonicalSerialize(state));
}

export function snapshotOf(state: SimState, id: string, rejections: CommandRejection[] = []): Snapshot {
  const cal = calendarOf(state.tick);
  refreshInfrastructure(state); // snapshot taze türetilmiş ağ taşısın
  const json = canonicalSerialize(state);
  const bytes = new TextEncoder().encode(json);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return {
    id,
    tick: cal.tick,
    day: cal.day,
    period: cal.period,
    hour: cal.hour,
    speed: state.speed,
    tiles: state.tiles,
    hash: fnv1a64Text(json),
    json,
    bytes: buffer,
    roads: state.roads.slice(),
    zones: state.zones.slice(),
    roadsVersion: state.roadsVersion,
    zonesVersion: state.zonesVersion,
    buildingsVersion: state.buildingsVersion,
    serviceCells: state.serviceCells.slice(),
    power: state.power.slice(),
    water: state.water.slice(),
    serviceVersion: state.serviceVersion,
    garbageBuffer: state.garbageBuffer,
    rejections
  };
}

export function deserializeState(json: string): SimState {
  const parsed = JSON.parse(json) as {
    seed: number;
    tick: number;
    speed: 0 | 1 | 2 | 3;
    applied: number;
    rng?: number[];
    tiles?: number;
    roads?: string;
    zones?: string;
    serviceCells?: string;
    serviceBuildings?: number[][];
    nextServiceId?: number;
    garbageBuffer?: number;
    power?: string;
    water?: string;
    buildings?: number[][];
    nextBuildingId?: number;
    pending: [];
    events: [];
  };
  // Anahtar sırası canonicalSerialize ile aynı olmalı (hash tutarlılığı).
  // tiles/roads M3'ten beri, zones/buildings M4'ten beri, hizmet/altyapı M5'ten
  // beri serileştirmenin parçası; eski kayıtlarda yoksa varsayılan harita ve
  // boş diziler kullanılır (yeni kayıtla düzelir — eski kayıt uyumu sınanmıştır).
  const tiles =
    typeof parsed.tiles === "number" && Number.isInteger(parsed.tiles) && parsed.tiles > 0
      ? parsed.tiles
      : MAP_TILES;
  const buildings: Building[] = [];
  if (Array.isArray(parsed.buildings)) {
    for (const row of parsed.buildings) {
      buildings.push({
        id: row[0] ?? 0,
        cell: row[1] ?? 0,
        kind: (row[2] ?? 1) as unknown as Building["kind"],
        level: row[3] ?? 1,
        state: (row[4] ?? 0) as unknown as Building["state"],
        occupancy: row[5] ?? 0,
        readyDay: row[6] ?? 0,
        stressDays: row[7] ?? 0
      });
    }
  }
  const serviceBuildings: ServiceBuilding[] = [];
  if (Array.isArray(parsed.serviceBuildings)) {
    for (const row of parsed.serviceBuildings) {
      serviceBuildings.push({
        id: row[0] ?? 0,
        cell: row[1] ?? 0,
        kind: (row[2] ?? 1) as unknown as ServiceBuilding["kind"]
      });
    }
  }
  const state: SimState = {
    seed: parsed.seed,
    tiles,
    tick: parsed.tick,
    speed: parsed.speed,
    rng: [
      parsed.rng?.[0] ?? 0,
      parsed.rng?.[1] ?? 0,
      parsed.rng?.[2] ?? 0,
      parsed.rng?.[3] ?? 0
    ],
    roads: base64ToBytes(typeof parsed.roads === "string" ? parsed.roads : ""),
    zones: base64ToBytes(typeof parsed.zones === "string" ? parsed.zones : ""),
    buildings,
    nextBuildingId: typeof parsed.nextBuildingId === "number" ? parsed.nextBuildingId : 1,
    serviceCells:
      typeof parsed.serviceCells === "string"
        ? base64ToBytes(parsed.serviceCells)
        : new Uint8Array(tiles * tiles),
    serviceBuildings,
    nextServiceId: typeof parsed.nextServiceId === "number" ? parsed.nextServiceId : 1,
    garbageBuffer: typeof parsed.garbageBuffer === "number" ? parsed.garbageBuffer : 0,
    power: new Uint8Array(tiles * tiles),
    water: new Uint8Array(tiles * tiles),
    // Sayaçlar serileştirmenin parçası değildir; yüklemede 0'dan başlar (render
    // -1 başlangıcıyla ilk derlemeyi yine yapar, sürüm çakışması söz konusu değil).
    roadsVersion: 0,
    zonesVersion: 0,
    buildingsVersion: 0,
    serviceVersion: 0,
    pending: parsed.pending,
    applied: parsed.applied,
    events: parsed.events
  };
  // Türetilmiş şebekeler yeniden hesaplanır; kanonik formdaki power/water ile
  // birebir aynı çıkmalıdır (round-trip testi bu iddiayı sınar — §8 hash'e girer).
  refreshInfrastructure(state);
  return state;
}

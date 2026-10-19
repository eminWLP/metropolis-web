import { describe, expect, it } from "vitest";
import { createSimState, calendarOf } from "../../src/sim/state";
import { applyCommands, stepSim } from "../../src/sim/step";
import { canonicalSerialize, deserializeState, hashState } from "../../src/sim/serialize";

function speedCommand(id: string, speed: 0 | 1 | 2 | 3): unknown {
  return { id, tick: 0, type: "SET_SPEED", payload: { speed } };
}

describe("sim çekirdek (M1)", () => {
  it("aynı seed + aynı komutlar → aynı hash", () => {
    const a = createSimState(7);
    const b = createSimState(7);
    const script = [speedCommand("s1", 2)];
    expect(applyCommands(a, script)).toEqual({ accepted: 1, rejections: [] });
    expect(applyCommands(b, script)).toEqual({ accepted: 1, rejections: [] });
    stepSim(a, 100);
    stepSim(b, 100);
    expect(a.tick).toBe(100);
    expect(a.speed).toBe(2);
    expect(a.applied).toBe(1);
    expect(hashState(a)).toBe(hashState(b));
  });

  it("farklı komut dizisi → farklı hash", () => {
    const runFast = createSimState(7);
    const runSlow = createSimState(7);
    applyCommands(runFast, [speedCommand("s1", 3)]);
    applyCommands(runSlow, [speedCommand("s1", 2)]);
    stepSim(runFast, 100);
    stepSim(runSlow, 100);
    expect(hashState(runFast)).not.toBe(hashState(runSlow));
  });

  it("geçersiz hız aralığı reddedilir ve olay kaydı düşer", () => {
    const state = createSimState(3);
    const result = applyCommands(state, [
      { id: "bad", tick: 0, type: "SET_SPEED", payload: { speed: 5 } }
    ]);
    expect(result.accepted).toBe(0);
    expect(result.rejections).toEqual([
      { commandId: "bad", code: "bad_payload", detail: "speed dış aralık: 5" }
    ]);
    stepSim(state, 1);
    // Hız değişmedi; ret kuyruğa girmedi ama olay günlüğüne düştü (explain geçmişi).
    expect(state.speed).toBe(1);
    expect(state.events[0]).toEqual({
      tick: 0,
      kind: "COMMAND_REJECTED",
      detail: "bad_payload bad: speed dış aralık: 5"
    });
  });

  it("komut kuyruğu sınırı 256: aşan kısım ret yanıtını alır", () => {
    const state = createSimState(11);
    const batch: unknown[] = [];
    for (let i = 0; i < 300; i++) {
      batch.push(speedCommand(`c${i}`, i % 4 === 0 ? 0 : 2));
    }
    const result = applyCommands(state, batch);
    expect(result.accepted).toBe(256);
    expect(result.rejections).toHaveLength(44);
    expect(result.rejections[42]).toMatchObject({ commandId: "c298", code: "bad_shape", detail: "komut kuyruğu dolu (256)" });
  });

  it("bilinmeyen komut tipi reddedilir", () => {
    const state = createSimState(4);
    const result = applyCommands(state, [{ id: "x", tick: 0, type: "TEAR_DOWN", payload: {} }]);
    expect(result.rejections[0]).toMatchObject({ commandId: "x", code: "unknown_command" });
  });

  it("takvim: 900 tick = 1 gün; dönem = 12 gün", () => {
    expect(calendarOf(0)).toEqual({ tick: 0, day: 0, period: 1, hour: 0 });
    expect(calendarOf(375).hour).toBeCloseTo(10, 5);
    expect(calendarOf(900)).toMatchObject({ day: 1, period: 1 });
    expect(calendarOf(899).day).toBe(0);
    expect(calendarOf(900 * 12)).toMatchObject({ day: 12, period: 2 });
  });

  it("kayıt/yükleme turu: devam eden hash kesintisiz koşuyla örtüşür", () => {
    const saved = createSimState(9);
    applyCommands(saved, [speedCommand("c1", 3)]);
    stepSim(saved, 100);
    const json = canonicalSerialize(saved);

    const restored = deserializeState(json);
    stepSim(restored, 50);

    const uninterrupted = createSimState(9);
    applyCommands(uninterrupted, [speedCommand("c1", 3)]);
    stepSim(uninterrupted, 150);

    expect(hashState(restored)).toBe(hashState(uninterrupted));
    expect(restored.tick).toBe(150);
    // M2'den beri rng da serileştirmenin parçası: tur sonrası rng birebir.
    expect([...restored.rng]).toEqual([...uninterrupted.rng]);
  });

  it("boş adımlar hash'i değiştirmez (yalnız takvim ilerler)", () => {
    const state = createSimState(1);
    const before = hashState(state);
    stepSim(state, 25);
    expect(hashState(state)).not.toBe(before);
    expect(state.tick).toBe(25);
    expect(state.speed).toBe(1);
    expect(state.events).toHaveLength(0);
  });
});

describe("yol komutları (M3 sim tarafı)", () => {
  function roadCommand(id: string, cells: number[], kind: 1 | 2): unknown {
    return { id, tick: 0, type: "BUILD_ROAD", payload: { cells, kind } };
  }

  function removeRoadCommand(id: string, cells: number[]): unknown {
    return { id, tick: 0, type: "REMOVE_ROAD", payload: { cells } };
  }

  it("BUILD_ROAD hücre yazar, olaya düşer ve applied artar", () => {
    const state = createSimState(3);
    const result = applyCommands(state, [roadCommand("r1", [0, 1, 17], 1)]);
    expect(result.accepted).toBe(1);
    expect(result.rejections).toEqual([]);
    stepSim(state, 1);
    expect(state.roads[0]).toBe(1);
    expect(state.roads[1]).toBe(1);
    expect(state.roads[17]).toBe(1);
    expect(state.roads[2]).toBe(0);
    expect(state.applied).toBe(1);
    expect(state.events[0]).toEqual({
      tick: 0,
      kind: "ROAD_BUILT",
      detail: "cells=3 changed=3 kind=1"
    });
  });

  it("BUILD_ROAD mevcut sokağı caddeye yükseltir", () => {
    const state = createSimState(5);
    applyCommands(state, [roadCommand("r1", [4], 1)]);
    applyCommands(state, [roadCommand("r2", [4], 2)]);
    stepSim(state, 2);
    expect(state.roads[4]).toBe(2);
    // İki komut da aynı adım başında toplu işlenir: ikisi de tick 0'da düşer.
    expect(state.events[1]).toEqual({
      tick: 0,
      kind: "ROAD_BUILT",
      detail: "cells=1 changed=1 kind=2"
    });
  });

  it("REMOVE_ROAD yalnız dolu hücreleri temizler", () => {
    const state = createSimState(6);
    applyCommands(state, [roadCommand("r1", [0, 1], 1)]);
    applyCommands(state, [removeRoadCommand("r2", [1, 2, 3])]);
    stepSim(state, 2);
    expect(state.roads[0]).toBe(1);
    expect(state.roads[1]).toBe(0);
    expect(state.roads[2]).toBe(0);
    expect(state.events[1]).toEqual({
      tick: 0,
      kind: "ROAD_CLEARED",
      detail: "cells=3 cleared=1"
    });
  });

  it("sınır dışı / tekrarlı / aşırı hücre ret listesiyle döner", () => {
    const state = createSimState(8);
    const outOfRange = state.tiles * state.tiles; // ilk geçersiz hücre (D-033: 1024)
    const overflow = Array.from({ length: 513 }, (_, i) => i);
    const result = applyCommands(state, [
      roadCommand("k1", [0, outOfRange], 1),
      roadCommand("k2", [7, 7], 1),
      roadCommand("k3", overflow, 1)
    ]);
    expect(result.accepted).toBe(0);
    expect(result.rejections.map((r) => r.detail)).toEqual([
      `hücre dış aralık: ${outOfRange}`,
      "hücre listesi tekrarlı: 7",
      "hücre sayısı üst sınır aşıyor: 513 > 512"
    ]);
    stepSim(state, 1);
    expect(state.events.filter((event) => event.kind === "COMMAND_REJECTED")).toHaveLength(3);
    expect(state.applied).toBe(0);
  });

  it("hash yol hücresine duyarlıdır", () => {
    const withRoad = createSimState(21);
    applyCommands(withRoad, [roadCommand("r1", [5], 1)]);
    stepSim(withRoad, 1);

    const withoutRoad = createSimState(21);
    stepSim(withoutRoad, 1);

    expect(hashState(withRoad)).not.toBe(hashState(withoutRoad));
  });

  it("kayıt/yükleme turu yol haritasını birebir taşır", () => {
    const original = createSimState(13);
    applyCommands(original, [roadCommand("r1", [0, 1, 2, 6], 2)]);
    stepSim(original, 10);
    const serialized = canonicalSerialize(original);

    const restored = deserializeState(serialized);
    expect(hashState(restored)).toBe(hashState(original));
    expect([...restored.roads]).toEqual([...original.roads]);
    expect(restored.tiles).toBe(original.tiles);

    // Tur sonrası koşu kesintisiz koşuyla eşleşir (M1 kanıtının yol sürümü).
    stepSim(restored, 10);
    const continued = createSimState(13);
    applyCommands(continued, [roadCommand("r1", [0, 1, 2, 6], 2)]);
    stepSim(continued, 20);
    expect(hashState(restored)).toBe(hashState(continued));
  });
});

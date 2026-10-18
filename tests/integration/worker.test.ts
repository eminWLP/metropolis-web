import { describe, expect, it } from "vitest";
import { handleMessage } from "../../src/worker/simWorker";
import type { Snapshot } from "../../src/sim/serialize";

interface CapturedMessage {
  readonly message: Snapshot;
  readonly transfer: ArrayBuffer[];
}

function capture(): {
  inbox: CapturedMessage[];
  post: (message: Snapshot, transfer?: ArrayBuffer[]) => void;
} {
  const inbox: CapturedMessage[] = [];
  const post = (message: Snapshot, transfer?: ArrayBuffer[]): void => {
    inbox.push({ message, transfer: transfer ?? [] });
  };
  return { inbox, post };
}

function speedCommand(id: string, speed: 0 | 1 | 2 | 3): unknown {
  return { id, tick: 0, type: "SET_SPEED", payload: { speed } };
}

describe("sim worker mesaj akışı", () => {
  it("INIT olmadan STEP_N hata fırlatır", () => {
    expect(() => handleMessage({ kind: "STEP_N", id: "s0", ticks: 1 }, () => {})).toThrow(/INIT/);
  });

  it("INIT snapshot üretir: tick 0, hash 16 hane, yol dizisi boş (M3)", () => {
    const { inbox, post } = capture();
    handleMessage({ kind: "INIT", id: "r1", seed: 42 }, post);
    expect(inbox).toHaveLength(1);
    const snap = inbox[0]!.message;
    expect(snap.id).toBe("r1");
    expect(snap.tick).toBe(0);
    expect(snap.hash).toHaveLength(16);
    expect(snap.bytes.byteLength).toBeGreaterThan(0);
    expect(snap.tiles).toBe(16);
    expect(snap.roads.length).toBe(16 * 16);
  });

  it("ENQUEUE kuyruğa alır; STEP_N tick ilerletir ve buffer transfer edilir (D-011)", () => {
    const { inbox, post } = capture();
    handleMessage({ kind: "INIT", id: "r1", seed: 5 }, post);
    handleMessage({ kind: "ENQUEUE", id: "r2", commands: [speedCommand("c1", 0)] }, post);
    handleMessage({ kind: "STEP_N", id: "r3", ticks: 60 }, post);
    expect(inbox).toHaveLength(3);

    // ENQUEUE yanıtı: kuyruğa alınmış hali — sim henüz ilerlemedi.
    const enqueued = inbox[1]!.message;
    expect(enqueued.tick).toBe(0);
    expect(enqueued.speed).toBe(1);

    // STEP_N yanıtı: komut simcide işlendi.
    const advanced = inbox[2]!.message;
    expect(advanced.tick).toBe(60);
    expect(advanced.speed).toBe(0);
    expect(advanced.simStepMs).toBeGreaterThanOrEqual(0);

    // Transfer listesindeki buffer'lar mesaj gövdesindeki ile aynı referans:
    // gerçek worker'da bu bufferlar kopyasız taşınır (json bytes + yol + zon +
    // hizmet + türetilmiş şebeke; M5 ile 6 transferable).
    const transfer = inbox[2]!.transfer;
    expect(transfer).toHaveLength(6);
    expect(transfer).toContain(advanced.bytes);
    expect(transfer).toContain(advanced.roads.buffer);
    expect(transfer).toContain(advanced.zones.buffer);
    expect(transfer).toContain(advanced.serviceCells.buffer);
    expect(transfer).toContain(advanced.power.buffer);
    expect(transfer).toContain(advanced.water.buffer);
  });

  it("BUILD_ROAD worker akışında yolu yazar ve snapshot roads taşır (M3)", () => {
    const { inbox, post } = capture();
    handleMessage({ kind: "INIT", id: "r1", seed: 5 }, post);
    handleMessage(
      {
        kind: "ENQUEUE",
        id: "r2",
        commands: [{ id: "rd1", tick: 0, type: "BUILD_ROAD", payload: { cells: [0, 1, 2], kind: 2 } }]
      },
      post
    );
    handleMessage({ kind: "STEP_N", id: "r3", ticks: 1 }, post);
    const advanced = inbox[2]!.message;
    expect(advanced.roads[0]).toBe(2);
    expect(advanced.roads[1]).toBe(2);
    expect(advanced.roads[2]).toBe(2);
    expect(advanced.roads[3]).toBe(0);
    expect(advanced.hash).toHaveLength(16);
    const transfer = inbox[2]!.transfer;
    expect(transfer).toContain(advanced.roads.buffer);
  });

  it("geçersiz komut ret listesiyle yanıtlanır", () => {
    const { inbox, post } = capture();
    handleMessage({ kind: "INIT", id: "r1", seed: 8 }, post);
    handleMessage(
      { kind: "ENQUEUE", id: "r2", commands: [{ id: "bad", tick: 0, type: "SET_SPEED", payload: { speed: 9 } }] },
      post
    );
    expect(inbox[1]!.message.rejections).toEqual([
      { commandId: "bad", code: "bad_payload", detail: "speed dış aralık: 9" }
    ]);
  });

  it("yeni INIT durumu sıfırlar (worker tek sim barındırır)", () => {
    const { inbox, post } = capture();
    handleMessage({ kind: "INIT", id: "a", seed: 3 }, post);
    handleMessage({ kind: "STEP_N", id: "b", ticks: 300 }, post);
    handleMessage({ kind: "INIT", id: "c", seed: 4 }, post);
    const snap = inbox[2]!.message;
    expect(snap.tick).toBe(0);
    const seedInState = JSON.parse(snap.json) as { seed: number };
    expect(seedInState.seed).toBe(4);
  });
});

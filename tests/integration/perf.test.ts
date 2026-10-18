import { describe, expect, it } from "vitest";
import { createSimState } from "../../src/sim/state";
import { stepSim } from "../../src/sim/step";
import { hashState, snapshotOf } from "../../src/sim/serialize";

describe("M1 performans bütçeleri (TESTING §7, D-011)", () => {
  it("sim adım yükü ≤1 ms/tick bütçesinde (ölçülmüş)", () => {
    const warm = createSimState(1);
    stepSim(warm, 500);

    const state = createSimState(42);
    const ticks = 5000;
    const start = performance.now();
    for (let i = 0; i < ticks; i += 50) {
      stepSim(state, 50);
    }
    const totalMs = performance.now() - start;
    const perTick = totalMs / ticks;
    console.log(`PERF sim-step: ${perTick.toFixed(5)} ms/tick (toplam ${totalMs.toFixed(1)} ms / ${ticks} tick)`);
    expect(perTick).toBeLessThan(1);
  });

  it("snapshot üretimi + hash ana iş parçacığı bütçesinde (≤1 ms, D-011)", () => {
    const state = createSimState(7);
    stepSim(state, 100);
    snapshotOf(state, "warm");

    const samples = 200;
    const start = performance.now();
    for (let i = 0; i < samples; i++) {
      const snap = snapshotOf(state, `s${i}`);
      if (snap.bytes.byteLength === 0) {
        throw new Error("beklenmedik boş snapshot");
      }
    }
    const perCall = (performance.now() - start) / samples;
    console.log(`PERF snapshot+bytes: ${perCall.toFixed(4)} ms/çağrı (${samples} örnek)`);

    const hashSamples = 100;
    const hashStart = performance.now();
    for (let i = 0; i < hashSamples; i++) {
      hashState(state);
    }
    const hashMs = (performance.now() - hashStart) / hashSamples;
    console.log(`PERF hash: ${hashMs.toFixed(4)} ms/çağrı`);

    expect(perCall).toBeLessThan(1);
    expect(hashMs).toBeLessThan(1);
  });
});

/**
 * Sim Worker giriş noktası (M1).
 * handleMessage saf işletim verir; modül testlerde doğrudan import edilir;
 * `self.onmessage` bağlamı yalnız gerçek worker'da bağlanır.
 * Snapshot'ta Transferable ArrayBuffer kullanılır (D-011).
 */

import { createSimState, type SimState } from "../sim/state";
import { applyCommands, stepSim } from "../sim/step";
import { snapshotOf } from "../sim/serialize";
import type { Snapshot } from "../sim/serialize";
import { deserializeState } from "../sim/serialize";

export type WorkerRequest =
  | { readonly kind: "INIT"; readonly id: string; readonly seed: number }
  | { readonly kind: "SYNC"; readonly id: string; readonly state: string }
  | { readonly kind: "ENQUEUE"; readonly id: string; readonly commands: unknown[] }
  | { readonly kind: "STEP_N"; readonly id: string; readonly ticks: number };

type Post = (message: Snapshot, transfer?: ArrayBuffer[]) => void;

let state: SimState | null = null;

export function handleMessage(request: WorkerRequest, post: Post): void {
  switch (request.kind) {
    case "INIT": {
      if (!Number.isInteger(request.seed)) {
        throw new Error("INIT: seed tam sayı olmalı");
      }
      state = createSimState(request.seed);
      const snap = snapshotOf(state, request.id);
      post(snap, [
  snap.bytes,
  snap.roads.buffer as ArrayBuffer,
  snap.zones.buffer as ArrayBuffer,
  snap.serviceCells.buffer as ArrayBuffer,
  snap.power.buffer as ArrayBuffer,
  snap.water.buffer as ArrayBuffer
]);
      break;
    }
    case "SYNC": {
      state = deserializeState(request.state);
      const snap = snapshotOf(state, request.id);
      post(snap, [snap.bytes, snap.roads.buffer as ArrayBuffer, snap.zones.buffer as ArrayBuffer,
        snap.serviceCells.buffer as ArrayBuffer, snap.power.buffer as ArrayBuffer, snap.water.buffer as ArrayBuffer]);
      break;
    }
    case "ENQUEUE": {
      const sim = requireSim(request.id);
      const result = applyCommands(sim, request.commands);
      const snap = snapshotOf(sim, request.id, result.rejections);
      post(snap, [
  snap.bytes,
  snap.roads.buffer as ArrayBuffer,
  snap.zones.buffer as ArrayBuffer,
  snap.serviceCells.buffer as ArrayBuffer,
  snap.power.buffer as ArrayBuffer,
  snap.water.buffer as ArrayBuffer
]);
      break;
    }
    case "STEP_N": {
      const sim = requireSim(request.id);
      const ticks = Math.max(0, Math.floor(request.ticks));
      const start = performance.now();
      stepSim(sim, ticks);
      const elapsedMs = performance.now() - start;
      const snap = snapshotOf(sim, request.id);
      post({ ...snap, simStepMs: elapsedMs }, [
        snap.bytes,
        snap.roads.buffer as ArrayBuffer,
        snap.zones.buffer as ArrayBuffer,
        snap.serviceCells.buffer as ArrayBuffer,
        snap.power.buffer as ArrayBuffer,
        snap.water.buffer as ArrayBuffer
      ]);
      break;
    }
  }
}

function requireSim(id: string): SimState {
  if (state === null) {
    throw new Error(`INIT bekleniyor: ${id} isteği uygulanamadı`);
  }
  return state;
}

/* Gerçek worker bağlamı: test ortamında `self` yok, bu yüzden korumalı.
   self.postMessage DOM'da Window imzasıyla tiplendiği için örtüşen dar tip yazıldı. */
type WorkerScope = {
  onmessage: ((event: { readonly data: WorkerRequest }) => void) | null;
  postMessage: (message: unknown, transfer?: ArrayBuffer[]) => void;
};

const workerScope: WorkerScope | undefined =
  typeof self !== "undefined" ? (self as unknown as WorkerScope) : undefined;

if (workerScope !== undefined) {
  workerScope.onmessage = (event) => {
    handleMessage(event.data, (message, transfer) => {
      workerScope.postMessage(message, transfer ?? []);
    });
  };
}

/**
 * SimClient (M1) — ana iş parçacığı ile sim worker arasındaki tek arabirim.
 * İstek/yanıt eşleşmesi id alanıyla yapılır; snapshot ana iş parçacığında
 * okunur (M1 çıkış ölçütü). Snapshot hash doğrulaması M2'de buraya eklenir.
 */

import type { Snapshot } from "../sim/serialize";
import type { WorkerRequest } from "./simWorker";

export type SimSnapshot = Snapshot;

export class SimClient {
  private readonly worker: Worker;
  private readonly pending = new Map<string, { resolve: (snapshot: SimSnapshot) => void; reject: (error: Error) => void }>();
  private seq = 0;

  constructor() {
    this.worker = new Worker(new URL("./simWorker.ts", import.meta.url), { type: "module" });
    this.worker.onmessage = (event: MessageEvent) => {
      const snapshot = event.data as SimSnapshot;
      const waiter = this.pending.get(snapshot.id);
      if (waiter !== undefined) {
        this.pending.delete(snapshot.id);
        waiter.resolve(snapshot);
      }
    };
    this.worker.onerror = (event) => {
      event.preventDefault();
      const error = new Error(event.message || "Sim işçisi hata verdi");
      for (const waiter of this.pending.values()) waiter.reject(error);
      this.pending.clear();
    };
  }

  init(seed: number): Promise<SimSnapshot> {
    return this.request({ kind: "INIT", id: this.nextId(), seed });
  }

  sync(state: string): Promise<SimSnapshot> {
    return this.request({ kind: "SYNC", id: this.nextId(), state });
  }

  enqueue(commands: unknown[]): Promise<SimSnapshot> {
    return this.request({ kind: "ENQUEUE", id: this.nextId(), commands });
  }

  advance(ticks: number): Promise<SimSnapshot> {
    return this.request({ kind: "STEP_N", id: this.nextId(), ticks });
  }

  dispose(): void {
    this.worker.terminate();
  }

  private nextId(): string {
    this.seq += 1;
    return `req-${this.seq}`;
  }

  private request(request: WorkerRequest): Promise<SimSnapshot> {
    return new Promise((resolve, reject) => {
      this.pending.set(request.id, { resolve, reject });
      try { this.worker.postMessage(request); }
      catch (error) {
        this.pending.delete(request.id);
        reject(error instanceof Error ? error : new Error("Sim isteği gönderilemedi"));
      }
    });
  }
}

import { describe, expect, it } from "vitest";
import {
  AUTOSAVE_SLOT,
  SAVE_SLOT_IDS,
  describeSaveValue,
  isSaveSlotId,
  parseCitySave
} from "../../src/persistence/citySave";
import { SLOT_LABELS, SLOT_ORDER } from "../../src/ui/savePanel";
import { canonicalSerialize, deserializeState, hashState } from "../../src/sim/serialize";
import { createSimState } from "../../src/sim/state";

const FORMAT = "metropolis-city-save";

describe("şehir kayıt zarfı (envelope v2 + sürüm matrisi)", () => {
  it("v1 zarfını güncel sürüme migrate eder ve durum hash'i birebir korunur", () => {
    const original = createSimState(42);
    const state = canonicalSerialize(original);
    const parsed = parseCitySave(JSON.stringify({ format: FORMAT, version: 1, state }));
    expect(parsed.version).toBe(2);
    expect(parsed.savedAt).toBeNull();
    expect(parsed.state).toBe(state);
    expect(hashState(deserializeState(parsed.state))).toBe(hashState(original));
  });

  it("v2 zarfını zaman damgasıyla olduğu gibi okur", () => {
    const state = canonicalSerialize(createSimState(7));
    const parsed = parseCitySave(JSON.stringify({ format: FORMAT, version: 2, state, savedAt: 1761000000000 }));
    expect(parsed).toEqual({ format: FORMAT, version: 2, state, savedAt: 1761000000000 });
  });

  it.each([
    "{",
    JSON.stringify([]),
    JSON.stringify({ format: "other", version: 1, state: "{}" }),
    JSON.stringify({ format: FORMAT, version: 3, state: "{}" }),
    JSON.stringify({ format: FORMAT, version: 0, state: "{}" }),
    JSON.stringify({ format: FORMAT, version: 1.5, state: "{}" }),
    JSON.stringify({ format: FORMAT, version: "2", state: "{}" }),
    JSON.stringify({ format: FORMAT, version: 2, state: "{}" }),
    JSON.stringify({ format: FORMAT, version: 2, state: "{}", savedAt: "dun" }),
    JSON.stringify({ format: FORMAT, version: 1, state: 5 })
  ])("desteklenmeyen zarfı reddeder", (raw) => {
    expect(() => parseCitySave(raw)).toThrow();
  });
});

describe("kayıt yuvaları", () => {
  it("isSaveSlotId yalnız bilinen yuvaları kabul eder", () => {
    for (const id of ["autosave", "slot-1", "slot-2", "slot-3"]) expect(isSaveSlotId(id)).toBe(true);
    for (const id of ["", "slot-4", "slot-01", "AUTOSAVE", " slot-1", "slot-1 ", "slot-1/x", "../../autosave"]) {
      expect(isSaveSlotId(id)).toBe(false);
    }
  });

  it("ui yuva sırası/etiketleri persistence listesiyle kaynasızdır", () => {
    expect([...SLOT_ORDER]).toEqual([...SAVE_SLOT_IDS]);
    for (const id of SAVE_SLOT_IDS) expect(SLOT_LABELS[id]).toBeTruthy();
    expect(SLOT_LABELS[AUTOSAVE_SLOT]).toBe("Otomatik kayıt");
  });

  it("depodaki ham değerleri yuva listelemesi için sınıflandırır", () => {
    expect(describeSaveValue({ format: FORMAT, version: 2, state: "{}", savedAt: 123 }))
      .toEqual({ savedAt: 123, corrupt: false });
    expect(describeSaveValue({ format: FORMAT, version: 1, state: "{}" }))
      .toEqual({ savedAt: null, corrupt: false });
    expect(describeSaveValue("{").corrupt).toBe(true);
    expect(describeSaveValue(null).corrupt).toBe(true);
    expect(describeSaveValue(5).corrupt).toBe(true);
    expect(describeSaveValue(undefined).corrupt).toBe(true);
    expect(describeSaveValue({ format: "other", version: 1, state: "{}" }).corrupt).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { parseCitySave } from "../../src/app/citySave";
import { canonicalSerialize, deserializeState, hashState } from "../../src/sim/serialize";
import { createSimState } from "../../src/sim/state";

describe("şehir kayıt dosyası", () => {
  it("desteklenen envelope içinden kanonik durumu okur", () => {
    const original = createSimState(42);
    const state = canonicalSerialize(original);
    const raw = JSON.stringify({ format: "metropolis-city-save", version: 1, state });
    const parsed = parseCitySave(raw);
    expect(parsed.state).toBe(state);
    expect(hashState(deserializeState(parsed.state))).toBe(hashState(original));
  });

  it.each([
    "{",
    JSON.stringify([]),
    JSON.stringify({ format: "other", version: 1, state: "{}" }),
    JSON.stringify({ format: "metropolis-city-save", version: 2, state: "{}" }),
    JSON.stringify({ format: "metropolis-city-save", version: 1, state: 5 })
  ])("geçersiz envelope'u reddeder", (raw) => {
    expect(() => parseCitySave(raw)).toThrow();
  });
});

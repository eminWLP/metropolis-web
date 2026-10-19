import { describe, expect, it } from "vitest";
import { base64ToBytes, bytesToBase64 } from "../../src/sim/base64";

describe("sim base64 codec", () => {
  it.each([[[]], [[0]], [[0, 1]], [[0, 1, 255]], [[1, 2, 3, 4, 5]]])("round-trips bytes %j", (values) => {
    const bytes = new Uint8Array(values);
    expect([...base64ToBytes(bytesToBase64(bytes))]).toEqual(values);
  });

  it.each(["A===", "AA=A", "AA", "%%%="]) ("rejects malformed input %s", (text) => {
    expect(() => base64ToBytes(text)).toThrow();
  });
});

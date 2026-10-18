import { describe, expect, it } from "vitest";
import { validateCommand, type CommandBounds } from "../../src/core/rules";

/** Denetimler harita boyutundan bağımsızdır: 8×8 test haritası, hücre üst sınırı 8. */
const BOUNDS: CommandBounds = { cellCount: 64, maxRoadCells: 8, maxZoneCells: 16 };

describe("paylaşımlı saf doğrulama — SET_SPEED (M1 kalıt)", () => {
  it("geçerli komutu onaylar", () => {
    const result = validateCommand({ id: "a", tick: 3, type: "SET_SPEED", payload: { speed: 2 } }, BOUNDS);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.command.type).toBe("SET_SPEED");
      expect(result.command.payload).toEqual({ speed: 2 });
    }
  });

  it("aralık dışı hızı reddeder (detail birebir korunur)", () => {
    const result = validateCommand({ id: "bad", tick: 0, type: "SET_SPEED", payload: { speed: 5 } });
    expect(result).toEqual({
      ok: false,
      commandId: "bad",
      code: "bad_payload",
      detail: "speed dış aralık: 5"
    });
  });
});

describe("paylaşımlı saf doğrulama — yol komutları (M3)", () => {
  function buildRoad(cells: number[], kind: number): unknown {
    return { id: "r", tick: 0, type: "BUILD_ROAD", payload: { cells, kind } };
  }

  it("sınırsız çağrıda BUILD_ROAD reddedilir (harita sınırı bilgisi şart)", () => {
    const result = validateCommand(buildRoad([0, 1], 1), undefined);
    expect(result).toMatchObject({ ok: false, code: "bad_payload", detail: "harita sınırları iletilmedi" });
  });

  it("geçerli BUILD_ROAD hücreleri ve türü korur", () => {
    const result = validateCommand(buildRoad([0, 17, 63], 2), BOUNDS);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.command.type).toBe("BUILD_ROAD");
      expect(result.command.payload).toEqual({ cells: [0, 17, 63], kind: 2 });
    }
  });

  it("harita dışı hücre reddedilir", () => {
    const result = validateCommand(buildRoad([0, 999], 1), BOUNDS);
    expect(result).toMatchObject({ ok: false, code: "bad_payload", detail: "hücre dış aralık: 999" });
  });

  it("tekrarlı hücre reddedilir", () => {
    const result = validateCommand(buildRoad([7, 7], 1), BOUNDS);
    expect(result).toMatchObject({ ok: false, code: "bad_payload", detail: "hücre listesi tekrarlı: 7" });
  });

  it("boş hücre listesi reddedilir", () => {
    const result = validateCommand(buildRoad([], 1), BOUNDS);
    expect(result).toMatchObject({ ok: false, code: "bad_payload", detail: "hücre listesi boş" });
  });

  it("hücre listesi değilse reddedilir", () => {
    const result = validateCommand(buildRoad("0-1" as unknown as number[], 1), BOUNDS);
    expect(result).toMatchObject({ ok: false, code: "bad_payload", detail: "hücre listesi dizi değil" });
  });

  it("hücre üst sınırı aşıldığında reddedilir", () => {
    const tooMany = Array.from({ length: 9 }, (_, i) => i);
    const result = validateCommand(buildRoad(tooMany, 1), BOUNDS);
    expect(result).toMatchObject({
      ok: false,
      code: "bad_payload",
      detail: "hücre sayısı üst sınır aşıyor: 9 > 8"
    });
  });

  it("geçersiz yol türü reddedilir", () => {
    const result = validateCommand(buildRoad([0], 3), BOUNDS);
    expect(result).toMatchObject({ ok: false, code: "bad_payload", detail: "kind dış aralık: 3" });
  });

  it("geçerli REMOVE_ROAD onaylanır (kind gerektirmez)", () => {
    const result = validateCommand({ id: "d", tick: 1, type: "REMOVE_ROAD", payload: { cells: [5, 6] } }, BOUNDS);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.command.type).toBe("REMOVE_ROAD");
      expect(result.command.payload).toEqual({ cells: [5, 6] });
    }
  });

  // --- BUILD_SERVICE (M5): tek hücre + kind 1..8 + sınırlar ---

  it("geçerli BUILD_SERVICE onaylanır", () => {
    const result = validateCommand(
      { id: "s", tick: 1, type: "BUILD_SERVICE", payload: { cells: [24], kind: 6 } },
      BOUNDS
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.command.type).toBe("BUILD_SERVICE");
      expect(result.command.payload).toEqual({ cells: [24], kind: 6 });
    }
  });

  it("BUILD_SERVICE çok hücreli payload reddedilir", () => {
    const result = validateCommand(
      { id: "s", tick: 1, type: "BUILD_SERVICE", payload: { cells: [24, 25], kind: 1 } },
      BOUNDS
    );
    expect(result).toMatchObject({
      ok: false,
      code: "bad_payload",
      detail: "hizmet yerleşimi tek hücre gerektirir: 2"
    });
  });

  it("BUILD_SERVICE kind dış aralık reddedilir (0 ve 9)", () => {
    for (const kind of [0, 9]) {
      const result = validateCommand(
        { id: "s", tick: 1, type: "BUILD_SERVICE", payload: { cells: [24], kind } },
        BOUNDS
      );
      expect(result).toMatchObject({
        ok: false,
        code: "bad_payload",
        detail: `hizmet kind dış aralık: ${kind}`
      });
    }
  });

  it("BUILD_SERVICE harita dışı hücre reddedilir", () => {
    const result = validateCommand(
      { id: "s", tick: 1, type: "BUILD_SERVICE", payload: { cells: [999], kind: 1 } },
      BOUNDS
    );
    expect(result).toMatchObject({
      ok: false,
      code: "bad_payload",
      detail: "hücre dış aralık: 999"
    });
  });

  it("bilinmeyen komut tipi unknown_command döner", () => {
    const result = validateCommand({ id: "x", tick: 0, type: "NUKE_CITY", payload: {} });
    expect(result).toMatchObject({ ok: false, code: "unknown_command" });
  });
});

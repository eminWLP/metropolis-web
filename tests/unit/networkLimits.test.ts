import { describe, expect, it } from "vitest";
import { MAX_NETWORK_PACKET_BYTES, parseClientPacket } from "../../src/sim-api/networkProtocol";
import { MAP_TILES, MAX_ROAD_CELLS, MAX_ZONE_CELLS } from "../../src/sim-api/config";
import { validateCommand, type CommandBounds } from "../../src/core/rules";

/**
 * Ağ paket sınırı denetimi (SECURITY "inbound" kuralı + D-033 harita 32×32).
 * Sunucu `gameServer` 8 KiB üstü istemci mesajını bağlantı politikasıyla kapatır;
 * bu yüzden haritada üretilmesi mümkün EN BÜYÜK geçerli komut sınırın altında
 * kalmak zorunda — aksi halde sunucu geçerli oyuncu eylemini cezalandırır.
 * 16×16'da 4 KiB yeten paket, 32×32'de tam harita zon komutunu taşırır.
 */

const BOUNDS: CommandBounds = {
  cellCount: MAP_TILES * MAP_TILES,
  maxRoadCells: MAX_ROAD_CELLS,
  maxZoneCells: MAX_ZONE_CELLS
};

/** İstemcinin gerçek gönderdiği biçim: sunucu id/tick'i kendisi enjekte eder
 *  (roomManager.submitCommand); requestId sınırı 64 karakter (networkProtocol). */
function submitPacket(type: "CLEAR_ZONE" | "BUILD_ROAD", cells: readonly number[]): string {
  const payload = type === "BUILD_ROAD" ? { cells, kind: 1 } : { cells };
  return JSON.stringify({
    type: "command.submit",
    requestId: "r".repeat(64),
    command: { type, payload }
  });
}

describe("ağ paket sınırı (MAX_NETWORK_PACKET_BYTES)", () => {
  it("tam harita CLEAR_ZONE komutu sınırın altında kalır ve doğrulanır", () => {
    const cells = Array.from({ length: MAP_TILES * MAP_TILES }, (_, index) => index);
    const packet = submitPacket("CLEAR_ZONE", cells);
    const bytes = Buffer.byteLength(packet, "utf8");
    expect(bytes).toBeLessThanOrEqual(MAX_NETWORK_PACKET_BYTES);
    // Boyut artışı gerçek: 4 KiB sınırı bu paketi keserdi (D-033 öncesi belge iddiası).
    expect(bytes).toBeGreaterThan(4096);
    expect(parseClientPacket(packet).packet).not.toBeNull();

    const command = { id: "net-1", tick: 0, type: "CLEAR_ZONE", payload: { cells } };
    expect(validateCommand(command, BOUNDS).ok).toBe(true);
  });

  it("en büyük BUILD_ROAD komutu sınırın altında kalır ve doğrulanır", () => {
    // En yüksek haneli 512 benzersiz hücre: paketin üst sınırını zorlar.
    const first = MAP_TILES * MAP_TILES - MAX_ROAD_CELLS;
    const cells = Array.from({ length: MAX_ROAD_CELLS }, (_, index) => first + index);
    const packet = submitPacket("BUILD_ROAD", cells);
    expect(Buffer.byteLength(packet, "utf8")).toBeLessThanOrEqual(MAX_NETWORK_PACKET_BYTES);
    expect(parseClientPacket(packet).packet).not.toBeNull();

    const command = { id: "net-1", tick: 0, type: "BUILD_ROAD", payload: { cells, kind: 1 } };
    expect(validateCommand(command, BOUNDS).ok).toBe(true);
  });
});

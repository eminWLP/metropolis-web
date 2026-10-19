import { describe, expect, it } from "vitest";
import { SERVICE_PARK, SERVICE_PLANT, SERVICE_PUMP } from "../../src/sim-api/commands";
import { landValueCells, utilityCells } from "../../src/render/infoViewData";

describe("altyapı bilgi görünümü hücreleri", () => {
  it("üretici yokken kısıt yok mesajı için boş katman üretir", () => {
    const result = utilityCells("power", Uint8Array.of(1, 0), Uint8Array.of(1, 0), Uint8Array.of(0, 0), Uint8Array.of(0, 0), Uint8Array.of(0, 0));
    expect(result).toEqual({ sourceAvailable: false, served: [], unserved: [] });
  });

  it("elektrik kaynağıyla yol, zon ve hizmet hücrelerini bağlılık durumuna göre ayırır", () => {
    const result = utilityCells(
      "power",
      Uint8Array.of(1, 1, 0, 0),
      Uint8Array.of(0, 1, 1, 0),
      Uint8Array.of(SERVICE_PLANT, 0, 0, 0),
      Uint8Array.of(1, 0, 0, 0),
      Uint8Array.of(0, 0, 0, 0)
    );
    expect(result).toEqual({ sourceAvailable: true, served: [0], unserved: [1, 2] });
  });

  it("su görünümünde su pompası ve su haritası kullanılır", () => {
    const water = utilityCells(
      "water",
      Uint8Array.of(1, 1),
      Uint8Array.of(0, 1),
      Uint8Array.of(SERVICE_PUMP, 0),
      Uint8Array.of(1, 1),
      Uint8Array.of(1, 0)
    );
    const withoutPump = utilityCells(
      "water",
      Uint8Array.of(1, 0),
      Uint8Array.of(0, 0),
      Uint8Array.of(SERVICE_PLANT, 0),
      Uint8Array.of(1, 0),
      Uint8Array.of(0, 0)
    );
    expect(water).toEqual({ sourceAvailable: true, served: [0], unserved: [1] });
    expect(withoutPump.sourceAvailable).toBe(false);
  });
});

describe("özgün arazi değeri görünümü", () => {
  it("kaynaklar yokken taban ve yol erişimi değerini üretir; kesinti cezası uydurmaz", () => {
    const values = landValueCells(
      2,
      Uint8Array.of(0, 1, 0, 0),
      Uint8Array.of(0, 0, 0, 0),
      Uint8Array.of(0, 0, 0, 0),
      Uint8Array.of(0, 0, 0, 0)
    );
    expect([...values]).toEqual([45, 25, 25, 45]);
  });

  it("yol, verilen elektrik/su ve farklı hizmet yakınlığını açık puanlarla toplar", () => {
    const services = new Uint8Array(9);
    services[8] = SERVICE_PLANT;
    services[7] = SERVICE_PUMP;
    services[4] = SERVICE_PARK;
    const power = new Uint8Array(9);
    const water = new Uint8Array(9);
    power[0] = 1;
    water[0] = 1;
    const values = landValueCells(3, Uint8Array.of(0, 1, 0, 0, 0, 0, 0, 0, 0), services, power, water);
    expect(values[0]).toBe(80);
    expect([...values].every((value) => value <= 100)).toBe(true);
  });
});

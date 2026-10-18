import { describe, expect, it } from "vitest";
import { createSimState } from "../../src/sim/state";
import { applyCommands, stepSim } from "../../src/sim/step";
import { hashState } from "../../src/sim/serialize";

/**
 * ALTIN-SEED testi — M1 çıkış ölçütü (ROADMAP M1, NFR-DET-001).
 * Aynı seed + aynı komut dizisi → aynı hash. Sabit ilk doğrulama koşusunun
 * GERÇEK çıktısından kilitlenir; değişmesi determinizm ihlalidir ve gerekçe
 * kaydedilmeden güncellenmez.
 */
const GOLDEN_SEED = 42;
/** İlk doğrulama koşusunun GERÇEK çıktısı (2026-10-18, M1): 33ac916964e5046d.
 *  Güncellendi (2026-10-18, M2 ön-şartı): rng durumu serileştirmeye eklendi
 *  (INTERFACES §3; kasıtlı şema değişikliği, gerekçe kayıtlı) → 9ac0b540665fff31.
 *  Güncellendi (2026-10-18, M3): yol şeması serileştirmeye eklendi — tiles ve
 *  roads (base64, boş 16×16 dizide bile alan) anahtar sırasına girdi (INTERFACES
 *  §3; kasıtlı şema değişikliği, gerekçe kayıtlı) → 935b792161b4b222.
 *  Güncellendi (2026-10-18, M4): zon/bina şeması serileştirmeye eklendi — zones
 *  (base64), buildings (sabit alan sıralı demet) ve nextBuildingId anahtar
 *  sırasına girdi (INTERFACES §3; kasıtlı şema değişikliği, gerekçe kayıtlı;
 *  iki bağımsız koşu birebir aynı değeri üretti) → 207867983b7eb2f7.
 *  Güncellendi (2026-10-18, M5): hizmet/altyapı şeması eklendi — serviceCells
 *  (base64), serviceBuildings (demet), nextServiceId, garbageBuffer ve türetilmiş
 *  power/water şebeke haritaları (SYSTEM_SPEC §8 "yerel ağlar hash'e girer";
 *  boş haritada da alan) anahtar sırasına girdi (INTERFACES §3; kasıtlı şema
 *  değişikliği, gerekçe kayıtlı; iki bağımsız koşu birebir aynı değeri üretti)
 *  → 0dc32e7aeb4d7bca. */
const GOLDEN_HASH = "0dc32e7aeb4d7bca";

describe("altın-seed determinizm (M1 çıkış kanıtı)", () => {
  function scriptedRun(speed: 0 | 1 | 2 | 3): string {
    const state = createSimState(GOLDEN_SEED);
    applyCommands(state, [
      { id: "g1", tick: 0, type: "SET_SPEED", payload: { speed } }
    ]);
    stepSim(state, 900); // 1 oyun günü
    return hashState(state);
  }

  it("seed 42 + komut senaryosu kilitli hash'i üretir", () => {
    expect(scriptedRun(2)).toBe(GOLDEN_HASH);
  });

  it("aynı senaryo ardışık iki koşuda birebir aynı hash'i verir", () => {
    expect(scriptedRun(2)).toBe(scriptedRun(2));
  });

  it("hash komut içeriğine duyarlıdır (yanlışlıkla sabitlendiği gizlenemez)", () => {
    expect(scriptedRun(3)).not.toBe(scriptedRun(2));
  });
});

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
 *  → 0dc32e7aeb4d7bca.
 *  Güncellendi (2026-10-19, M6): haneler, kimlik sayacı, kasa, günlük mutluluk,
 *  son dönem bütçesi ve olay çıktısı kanonik şemaya girdi (INTERFACES §3;
 *  oyun-durumu round-trip gereksinimi; storedHappiness durumu ayrı kayda girdi;
 *  tekrar koşuları birebir) → d46a3cf640575f65.
 *  Güncellendi (2026-10-19, D-033): MAP_TILES 16 → 32 — kanonik şemaya giren
 *  tiles değeri ve roads base64 uzunluğu değişti (kasıtlı harita kararı,
 *  sahibin onayı; D-021'i günceller). Kök neden sınaması: yalnız MAP_TILES=16'ya
 *  çevrildiğinde eski kilit d46a3cf640575f65 birebir geçti → değişimin tek
 *  kaynağı harita boyutu; iki bağımsız süreç aynı yeni değeri üretti)
 *  → f9c13ee90dc3de77. */
const GOLDEN_HASH = "f9c13ee90dc3de77";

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

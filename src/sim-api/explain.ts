/**
 * Explain sözleşmesi (M6) — FR-UI-002/003: sim, türetilmiş metrik açıklamalarını
 * üretir; HUD "neden" bileşeni yalnız okur. Bu tipler sim içi olmayan paylaşımlı
 * sim-api yüzeyidir (dependency-cruiser app←sim kuralına uyar).
 * Tüm sayfa alanları türetilmiştir: hash'e girmez, kanonik kayıta girmez.
 */

/** Tek faktör satırı: ağırlık girdisi ve tampanmış katkı (T-aritmetiği). */
export interface ExplainFactor {
  readonly name: string;
  /** 0..1 normalize girdi (ya da alan anlamlı ham değerde metinle açıklanır). */
  readonly value: number;
  /** Config ağırlığı; etken kapılsaydı uygulanacak çarpan. */
  readonly weight: number;
  /** round(weight × value) ya da ham katkı; explain toplam = bileşen puanı. */
  readonly contribution: number;
}

/** Aile talebi açıklaması: puan + faktör listesi (INTERFACES §3; SYSTEM_SPEC §5). */
export interface DemandExplainFamily {
  readonly demand: number;
  readonly factors: readonly ExplainFactor[];
}

export interface DemandExplain {
  readonly r: DemandExplainFamily;
  readonly c: DemandExplainFamily;
  readonly i: DemandExplainFamily;
  readonly o: DemandExplainFamily;
}

/** Şehir toplulaştırma istatistikleri (D-008 hane birincil; lazy ajan). */
export interface CityStats {
  /** Kişi: Σ doluluk × HOUSEHOLD_SIZE. */
  readonly population: number;
  readonly households: number;
  readonly jobsTotal: number;
  readonly jobsFilled: number;
  readonly workforce: number;
}

/** Son dönem bütçe dökümü (D-009 kalem kalem; SYSTEM_SPEC §10). */
export interface BudgetBreakdown {
  /** Dönem sayısı (1 tabanlı); 0 = henüz bütçe dönemi döndü. */
  readonly period: number;
  readonly taxR: number;
  readonly taxCd: number;
  readonly taxCy: number;
  readonly taxI: number;
  readonly taxO: number;
  readonly upkeep: number;
  readonly loanInterest: number;
  readonly net: number;
}

/** Snapshot'a taşınan türetilmiş açıklama paketi. */
export interface CityExplain {
  readonly demand: DemandExplain;
  readonly happiness: readonly ExplainFactor[];
  readonly happinessScore: number;
  readonly budget: BudgetBreakdown;
  readonly housing: { readonly capacity: number; readonly occupied: number; readonly free: number };
  readonly utilities: { readonly power: number; readonly water: number };
  readonly services: { readonly police: number; readonly health: number; readonly fire: number; readonly education: number; readonly park: number };
  readonly milestones: readonly MilestoneExplain[];
}

/** Tek kilometre taşı (FR-PROG-001; SYSTEM_SPEC §13): koşul metni her zaman
 *  görünür — kilitliyken de —; ilerleme 0..1; faktörler hesap girdisini açıklar. */
export interface MilestoneExplain {
  readonly id: "population" | "coverage" | "budget";
  /** Türkçe UI etiketi. */
  readonly label: string;
  readonly achieved: boolean;
  readonly progress: number;
  readonly condition: string;
  readonly factors: readonly ExplainFactor[];
}

/** Takip edilen vatandaş paneli için türetilmiş hane özeti (FR-CIT-002):
 *  snapshot'a taşınır, hash'e ve kanonik kayda girmez. */
export interface HouseholdSummary {
  readonly id: number;
  readonly buildingId: number;
  readonly birthDay: number;
  readonly lifeDays: number;
}

import { describe, expect, it } from "vitest";
import {
  BUTTON_BG,
  BUTTON_TEXT,
  INFO_VIEW_COLORS,
  PANEL_BG,
  PANEL_TEXT,
  PANEL_TEXT_MUTED,
  SWATCH_BORDER,
  contrastRatio,
  hexToRgb,
  relativeLuminance,
  rgbDistance,
  rgbToHex,
  simulateCvd,
  type CvdKind
} from "../../src/render/infoPalette";

/**
 * FR-INFO-002 / DESIGN_LANGUAGE §7 / NFR-A11Y-001 denetimi:
 * - metin kontrastı ≥4,5:1 (TESTING §5),
 * - legend ayırt edilebilirliği ≥3:1 (WCAG 1.4.11; koyu uçlar açık sınır zinciriyle görünür),
 * - ısı haritası rampası ve ikili renkler renk körlüğü benzetiminde ayırt edilebilir.
 * Eşikler ölçümle belirlendi (ölçülen en düşük değerler yorum satırlarında).
 */

const CVD_KINDS: readonly CvdKind[] = ["protanopia", "deuteranopia", "tritanopia"];
const ALPHA_94_PANEL = 0.94;

/** Aynı görünümde (aynı legend'de) yan yana gelen renk çiftleri. */
const SAME_VIEW_PAIRS: ReadonlyArray<readonly [string, string]> = [
  [INFO_VIEW_COLORS.powerServed, INFO_VIEW_COLORS.unserved],
  [INFO_VIEW_COLORS.waterServed, INFO_VIEW_COLORS.unserved],
  [INFO_VIEW_COLORS.powerServed, INFO_VIEW_COLORS.waterServed]
];

const LEGEND_COLORS: readonly string[] = [
  INFO_VIEW_COLORS.powerServed,
  INFO_VIEW_COLORS.waterServed,
  INFO_VIEW_COLORS.unserved,
  ...INFO_VIEW_COLORS.landValue
];

/** Yarı saydam panelın beyaz zemindeki en kötü kompoziti (ölçülen: #191c28). */
function worstCasePanelBg(): string {
  const [r, g, b] = hexToRgb(PANEL_BG);
  return rgbToHex(
    r * ALPHA_94_PANEL + 255 * (1 - ALPHA_94_PANEL),
    g * ALPHA_94_PANEL + 255 * (1 - ALPHA_94_PANEL),
    b * ALPHA_94_PANEL + 255 * (1 - ALPHA_94_PANEL)
  );
}

describe("info paleti — kontrast denetimi (NFR-A11Y-001)", () => {
  it("kontrast formülü bilinen uç değerleri verir", () => {
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 0);
    expect(contrastRatio("#808080", "#808080")).toBeCloseTo(1, 5);
    expect(hexToRgb("#28c4a8")).toEqual([40, 196, 168]);
    expect(() => hexToRgb("#fff")).toThrow();
  });

  it.each([
    ["panel metni / panel zemini", PANEL_TEXT, PANEL_BG],
    ["panel metni / en kötü kompozit", PANEL_TEXT, worstCasePanelBg()],
    ["soluk metin / panel zemini", PANEL_TEXT_MUTED, PANEL_BG],
    ["soluk metin / en kötü kompozit", PANEL_TEXT_MUTED, worstCasePanelBg()],
    ["düğme metni / düğme zemini", BUTTON_TEXT, BUTTON_BG]
  ])("%s ≥4,5:1", (_name, text, background) => {
    // Ölçülen en düşük değer: soluk metin / en kötü kompozit = 10,08.
    expect(contrastRatio(text, background)).toBeGreaterThanOrEqual(4.5);
  });

  it("legend her rengi zeminden ya da sınırdan ayırt edilebilir (≥3:1)", () => {
    // Ölçülen en düşük "max" değeri: #365c8d = 3,25; sınır/zemin = 9,14.
    expect(contrastRatio(SWATCH_BORDER, PANEL_BG)).toBeGreaterThanOrEqual(3);
    for (const color of LEGEND_COLORS) {
      const best = Math.max(contrastRatio(color, PANEL_BG), contrastRatio(color, SWATCH_BORDER));
      expect(best, color).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("info paleti — renk körlüğü benzetimi (FR-INFO-002)", () => {
  it("aynı görünümdeki ikili renkler normal ve üç dichromasi altında ayırt edilebilir", () => {
    // Kural: RGB mesafesi ≥40 VEYA parlaklık farkı ≥0,05.
    // Ölçülen asgari değerler: mesafede 85,2 (deuteranopia, elektrik/kırmızı),
    // tritanopside elektrik/su mesafesi 20,1 iken ΔL 0,0852 ile parlaklık yolundan geçer.
    for (const [a, b] of SAME_VIEW_PAIRS) {
      for (const kind of CVD_KINDS) {
        const simulated: readonly [string, string] = [simulateCvd(a, kind), simulateCvd(b, kind)];
        const distance = rgbDistance(simulated[0], simulated[1]);
        const deltaL = Math.abs(relativeLuminance(simulated[0]) - relativeLuminance(simulated[1]));
        expect(
          distance >= 40 || deltaL >= 0.05,
          `${kind}: ${a} vs ${b} (dist=${distance.toFixed(1)}, dL=${deltaL.toFixed(4)})`
        ).toBe(true);
      }
    }
  });

  it("arazi değeri rampası üç dichromasi altında da sıra korur ve adımlar ayrışır", () => {
    for (const kind of CVD_KINDS) {
      const ramp = INFO_VIEW_COLORS.landValue.map((color) => simulateCvd(color, kind));
      // Ölçülen en düşük komşu mesafe: tritanopside 37,2; normal görüşte 38,1.
      for (let index = 1; index < ramp.length; index++) {
        expect(rgbDistance(ramp[index - 1]!, ramp[index]!), `${kind} adım ${index}`).toBeGreaterThanOrEqual(30);
        expect(relativeLuminance(ramp[index]!), `${kind} sıra ${index}`).toBeGreaterThan(relativeLuminance(ramp[index - 1]!));
      }
    }
  });

  it("palet değerleri tasarım kilidiyle değişmez (değişiklik bilinçli yapılır)", () => {
    expect(INFO_VIEW_COLORS).toEqual({
      powerServed: "#28c4a8",
      waterServed: "#4b9ff5",
      unserved: "#e4545d",
      landValue: ["#46327e", "#365c8d", "#277f8e", "#4da36a", "#b8bd52"]
    });
  });
});

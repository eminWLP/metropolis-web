/**
 * Bilgi görünümü renkleri ve erişilebilirlik matematiğinin tek doğruluk kaynağı.
 * Legend (`ui/infoViewPanel`) ve zemin katmanı (`render/infoOverlay`) bu modülü paylaşır;
 * renk değişikliği tek yerde yapılır. Zorunluluklar: FR-INFO-002 (legend + renk körlüğü
 * benzetimi), NFR-A11Y-001 / DESIGN_LANGUAGE §7 (kontrast ≥4,5:1).
 */

/** HUD panel zemini: rgba(10,14,26,.94) ≈ opak #0a0e1a (kontrast hesabı bu referansla yapılır). */
export const PANEL_BG = "#0a0e1a";
export const PANEL_TEXT = "#d8e6ff";
export const PANEL_TEXT_MUTED = "#b9c9df";
export const BUTTON_BG = "#20354f";
export const BUTTON_TEXT = "#eff6ff";
/** Koyu rampa uçlarını karanlık zeminden ayıran legend sınırlı (WCAG 1.4.11 zinciri). */
export const SWATCH_BORDER = "#9fb4d6";

export const INFO_VIEW_COLORS = {
  powerServed: "#28c4a8",
  waterServed: "#4b9ff5",
  unserved: "#e4545d",
  landValue: ["#46327e", "#365c8d", "#277f8e", "#4da36a", "#b8bd52"] as readonly string[]
} as const;

export type CvdKind = "protanopia" | "deuteranopia" | "tritanopia";
export type Rgb = readonly [number, number, number];

/**
 * Machado dichromasi matrisleri, şiddet 1.0 (doğrusal RGB uygulanır).
 * Kaynak: Machado, Oliveira & Fernandes (2009) / Machado (2010) ön-hesaplı seti;
 * sayılar colour-science/colour `colour/blindness/datasets/machado2010.py`'dan (BSD-3) alınmıştır.
 */
const CVD_MATRICES: Readonly<Record<CvdKind, readonly number[]>> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039]
};

export function hexToRgb(hex: string): Rgb {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (match === null) throw new Error(`Geçersiz renk değeri: ${hex}`);
  const value = Number.parseInt(match[1]!, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (channel: number): number => Math.max(0, Math.min(255, Math.round(channel)));
  return `#${[clamp(r), clamp(g), clamp(b)].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

/** WCAG 2.x bağıl parlaklık; sRGB kanalları önce lineerleştirilir. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

/** WCAG kontrast oranı (1..21). Metin için ≥4,5:1 (NFR-A11Y-001); grafik sınırı ≥3:1 (WCAG 1.4.11). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [light, dark] = la >= lb ? [la, lb] : [lb, la];
  return (light + 0.05) / (dark + 0.05);
}

/** Renk körlüğü (dichromacy) benzetimi; matris doğrusal RGB'ye uygulanır ve sRGB'ye geri kodlanır. */
export function simulateCvd(hex: string, kind: CvdKind): string {
  const [r, g, b] = hexToRgb(hex);
  const matrix = CVD_MATRICES[kind];
  const lr = linearize(r);
  const lg = linearize(g);
  const lb = linearize(b);
  return rgbToHex(
    delinearize(matrix[0]! * lr + matrix[1]! * lg + matrix[2]! * lb),
    delinearize(matrix[3]! * lr + matrix[4]! * lg + matrix[5]! * lb),
    delinearize(matrix[6]! * lr + matrix[7]! * lg + matrix[8]! * lb)
  );
}

/** İki renk arasındaki RGB Öklid uzaklığı (0..441); legend adımlarının ayırt edilirliği ölçümü. */
export function rgbDistance(a: string, b: string): number {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return Math.hypot(ar - br, ag - bg, ab - bb);
}

function linearize(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function delinearize(linear: number): number {
  const c = Math.max(0, Math.min(1, linear));
  const srgb = c <= 0.0031308 ? c * 12.92 : 1.055 * (c ** (1 / 2.4)) - 0.055;
  return srgb * 255;
}

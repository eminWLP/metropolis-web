import { BUTTON_BG, BUTTON_TEXT, INFO_VIEW_COLORS, PANEL_BG, PANEL_TEXT, PANEL_TEXT_MUTED, SWATCH_BORDER, hexToRgb } from "../render/infoPalette";
import type { InfoViewKind } from "../render/infoViewData";

export interface InfoViewPanel {
  readonly element: HTMLElement;
  setState(view: InfoViewKind | null, sourceAvailable: boolean): void;
}

/** Elektrik/su görünümü ve metin legend'i; durumu sim snapshot'ından beslenir. */
export function createInfoViewPanel(parent: HTMLElement, select: (view: InfoViewKind | null) => void): InfoViewPanel {
  const panel = document.createElement("section");
  panel.setAttribute("aria-label", "Bilgi görünümleri");
  panel.style.cssText = `position:absolute;left:12px;bottom:12px;z-index:24;display:grid;gap:7px;padding:10px 12px;background:rgba(${hexToRgb(PANEL_BG).join(",")},.94);color:${PANEL_TEXT};border:1px solid rgba(140,170,220,.35);border-radius:8px;font:12px/1.4 system-ui`;
  const heading = document.createElement("strong");
  heading.textContent = "Bilgi görünümü";
  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;gap:6px";
  const power = button("Elektrik");
  const water = button("Su");
  const landValue = button("Arazi değeri");
  const close = button("Kapat");
  actions.append(power, water, landValue, close);
  const legend = document.createElement("div");
  legend.setAttribute("aria-label", "Harita açıklaması");
  legend.style.cssText = "display:grid;gap:3px";
  updateLegend(null);
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  status.style.cssText = `margin:0;color:${PANEL_TEXT_MUTED}`;
  status.textContent = "Bir görünüm seç";
  panel.append(heading, actions, legend, status);
  parent.appendChild(panel);

  power.addEventListener("click", () => select("power"));
  water.addEventListener("click", () => select("water"));
  landValue.addEventListener("click", () => select("landValue"));
  close.addEventListener("click", () => select(null));
  return {
    element: panel,
    setState(view, sourceAvailable): void {
      power.setAttribute("aria-pressed", String(view === "power"));
      water.setAttribute("aria-pressed", String(view === "water"));
      landValue.setAttribute("aria-pressed", String(view === "landValue"));
      updateLegend(view);
      if (view === null) status.textContent = "Bir görünüm seç";
      else if (view === "landValue") status.textContent = "Arazi değeri 25–100 · yol, altyapı ve hizmet yakınlığı";
      else if (!sourceAvailable) status.textContent = view === "power"
        ? "Santral yok; simde elektrik kısıtı uygulanmıyor"
        : "Su pompası yok; simde su kısıtı uygulanmıyor";
      else status.textContent = view === "power" ? "Elektrik görünümü açık · turkuaz: bağlı" : "Su görünümü açık · mavi: bağlı";
    }
  };

  function updateLegend(view: InfoViewKind | null): void {
    if (view === "landValue") {
      const bands = ["0–19: çok düşük", "20–39: düşük", "40–59: orta", "60–79: yüksek", "80–100: çok yüksek"];
      legend.replaceChildren(...INFO_VIEW_COLORS.landValue.map((color, index) => legendItem(color, bands[index]!)));
      return;
    }
    if (view === "power") {
      legend.replaceChildren(
        legendItem(INFO_VIEW_COLORS.powerServed, "Bağlı elektrik"),
        legendItem(INFO_VIEW_COLORS.unserved, "Bağlantı veya kapasite yok")
      );
      return;
    }
    if (view === "water") {
      legend.replaceChildren(
        legendItem(INFO_VIEW_COLORS.waterServed, "Bağlı su"),
        legendItem(INFO_VIEW_COLORS.unserved, "Bağlantı veya kapasite yok")
      );
      return;
    }
    legend.replaceChildren(
      legendItem(INFO_VIEW_COLORS.powerServed, "Elektrik: bağlı"),
      legendItem(INFO_VIEW_COLORS.waterServed, "Su: bağlı")
    );
  }
}

function button(label: string): HTMLButtonElement {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.setAttribute("aria-pressed", "false");
  element.style.cssText = `min-height:34px;padding:6px 10px;background:${BUTTON_BG};color:${BUTTON_TEXT};border:1px solid #6680a1;border-radius:5px;cursor:pointer`;
  return element;
}

function legendItem(color: string, label: string): HTMLDivElement {
  const row = document.createElement("div");
  row.style.cssText = "display:flex;align-items:center;gap:7px";
  const swatch = document.createElement("span");
  swatch.setAttribute("aria-hidden", "true");
  // Sınırsız koyu uçlar karanlık zeminde kaybolur; açık sınır WCAG 1.4.11 ayırt edilebilirlik zincirini kurar.
  swatch.style.cssText = `width:11px;height:11px;border-radius:2px;background:${color};border:1px solid ${SWATCH_BORDER}`;
  const text = document.createElement("span");
  text.textContent = label;
  text.style.color = PANEL_TEXT;
  row.append(swatch, text);
  return row;
}

import type { InfoViewKind } from "../render/infoViewData";

export interface InfoViewPanel {
  readonly element: HTMLElement;
  setState(view: InfoViewKind | null, sourceAvailable: boolean): void;
}

/** Elektrik/su görünümü ve metin legend'i; durumu sim snapshot'ından beslenir. */
export function createInfoViewPanel(parent: HTMLElement, select: (view: InfoViewKind | null) => void): InfoViewPanel {
  const panel = document.createElement("section");
  panel.setAttribute("aria-label", "Bilgi görünümleri");
  panel.style.cssText = "position:absolute;left:12px;bottom:12px;z-index:24;display:grid;gap:7px;padding:10px 12px;background:rgba(10,14,26,.94);color:#d8e6ff;border:1px solid rgba(140,170,220,.35);border-radius:8px;font:12px/1.4 system-ui";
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
  status.style.cssText = "margin:0;color:#b9c9df";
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
      legend.replaceChildren(
        legendItem("#46327e", "0–19: çok düşük"),
        legendItem("#365c8d", "20–39: düşük"),
        legendItem("#277f8e", "40–59: orta"),
        legendItem("#4da36a", "60–79: yüksek"),
        legendItem("#b8bd52", "80–100: çok yüksek")
      );
      return;
    }
    if (view === "power") {
      legend.replaceChildren(legendItem("#28c4a8", "Bağlı elektrik"), legendItem("#e4545d", "Bağlantı veya kapasite yok"));
      return;
    }
    if (view === "water") {
      legend.replaceChildren(legendItem("#4b9ff5", "Bağlı su"), legendItem("#e4545d", "Bağlantı veya kapasite yok"));
      return;
    }
    legend.replaceChildren(legendItem("#28c4a8", "Elektrik: bağlı"), legendItem("#4b9ff5", "Su: bağlı"));
  }
}

function button(label: string): HTMLButtonElement {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.setAttribute("aria-pressed", "false");
  element.style.cssText = "min-height:34px;padding:6px 10px;background:#20354f;color:#eff6ff;border:1px solid #6680a1;border-radius:5px;cursor:pointer";
  return element;
}

function legendItem(color: string, label: string): HTMLDivElement {
  const row = document.createElement("div");
  row.style.cssText = "display:flex;align-items:center;gap:7px";
  const swatch = document.createElement("span");
  swatch.setAttribute("aria-hidden", "true");
  swatch.style.cssText = `width:11px;height:11px;border-radius:2px;background:${color}`;
  const text = document.createElement("span");
  text.textContent = label;
  row.append(swatch, text);
  return row;
}

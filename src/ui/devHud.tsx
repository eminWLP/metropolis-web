/**
 * Geliştirici HUD (NFR-OBS-001) — D-007 uyarınca Preact + @preact/signals.
 * Sinyaller ana iş parçacığından beslenir; bileşen yalnız okur. Emoji yok;
 * metin yalnız textContent/JSX metin düğümleridir (ağdan gelen metin ASLA
 * innerHTML ile basılmaz — Metropol Online kuralının karşılığı).
 */

import { render } from "preact";
import { signal } from "@preact/signals";

export interface DevHudValues {
  readonly tick: number;
  readonly day: number;
  readonly period: number;
  readonly hour: number;
  readonly speed: number;
  readonly fps: number;
  readonly frameMs: number;
  readonly simMs: number;
}

export interface DevHud {
  readonly element: HTMLDivElement;
  update(values: DevHudValues): void;
  /** Etkin yol aracı (M3 fare komutları): K sokak, B cadde, X sil. */
  setTool(label: string): void;
  /** Ghost doğrulama/ipucu satırı (FR-UI-001: "neden" metni buradan). */
  setHint(hint: string): void;
  /** M5 altyapı çip satırı: elektrik/su/çöp durumu. */
  setInfra(text: string): void;
  dispose(): void;
}

const dialValues = signal<DevHudValues>({
  tick: 0,
  day: 0,
  period: 1,
  hour: 0,
  speed: 0,
  fps: 0,
  frameMs: 0,
  simMs: 0
});
const toolLine = signal("");
const hintLine = signal("");
const infraLine = signal("");

const HUD_CSS =
  "position:absolute;top:12px;left:12px;padding:10px 12px;border-radius:8px;" +
  "background:rgba(10,14,26,0.82);color:#d8e6ff;font:12px/1.7 Consolas,monospace;" +
  "white-space:pre;pointer-events:none;z-index:10;border:1px solid rgba(140,170,220,0.18)";

function Hud() {
  const values = dialValues.value;
  return (
    <pre class="hud-block">
      {`tick ${values.tick} · saat ${clock(values.hour)}\n` +
        `gün ${values.day + 1} · dönem ${values.period}\n` +
        `hız ×${values.speed}\n` +
        `fps ${values.fps.toFixed(1)} · kare ${values.frameMs.toFixed(2)} ms\n` +
        `sim adım ${values.simMs.toFixed(4)} ms\n`}
      <span class="hud-tool">{toolLine.value}</span>
      {"\n"}
      <span class="hud-infra">{infraLine.value}</span>
      {"\n"}
      {/* İpucu satırı durum live region'ıdır: ret/kabul mesajları ekran
          okuyucuya polite duyuruyla ulaşır (NFR-A11Y-001). */}
      <span class="hud-hint" role="status">{hintLine.value}</span>
    </pre>
  );
}

function clock(hour: number): string {
  const clockHour = Math.floor(hour);
  const clockMinute = Math.floor(((hour - clockHour) * 60) % 60);
  return `${twoDigits(clockHour)}:${twoDigits(clockMinute)}`;
}

function twoDigits(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

export function createDevHud(parent: HTMLElement): DevHud {
  const element = document.createElement("div");
  element.style.cssText = HUD_CSS;
  parent.appendChild(element);

  const styleTag = document.createElement("style");
  styleTag.textContent =
    ".hud-block{margin:0}" +
    ".hud-tool{display:block;color:#9fd0ff;min-height:1.7em}" +
    ".hud-infra{display:block;color:#ffd98c;min-height:1.7em}" +
    ".hud-hint{display:block;color:#c8d4b8;min-height:1.7em}";
  element.appendChild(styleTag);

  const mount = document.createElement("div");
  element.appendChild(mount);
  render(<Hud />, mount);

  return {
    element,
    update(values: DevHudValues): void {
      dialValues.value = values;
    },
    setTool(label: string): void {
      toolLine.value = label;
    },
    setHint(hint: string): void {
      hintLine.value = hint;
    },
    setInfra(text: string): void {
      infraLine.value = text;
    },
    dispose(): void {
      render(null, mount);
      element.remove();
    }
  };
}

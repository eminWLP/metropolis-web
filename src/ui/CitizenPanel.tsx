/**
 * C15 takip edilen vatandaş günlüğü (FR-CIT-002): seçilen hane için kimlik
 * satırı, günün programı ve son 7 günün program kaydı. Tüm içerik snapshot'tan
 * türetilir; sim durumuna yazılmaz (D-006). Program hesabı core saf modülünden
 * gelir (src/core/program.ts); ağırlıklar sim-api config'tedir.
 * Hane satırı yoksa (taşınma/ölüm) seçim korunur ve son bilinen kimlikten
 * "son kayıt" olarak türetmeye devam edilir.
 */

import { render } from "preact";
import type { JSX } from "preact";
import { DAILY_PROGRAM_WEIGHTS } from "../sim-api/config";
import { dailyProgram, type DailyProgramKind } from "../core/program";
import type { ExplainFactor, HouseholdSummary } from "../sim-api/explain";
import { factorLine } from "./Explain";
import "./CitizenPanel.css";

const TRACKED_KEY = "metropolis.citizen.tracked.v1";

const PROGRAM_LABELS: Readonly<Record<DailyProgramKind, string>> = {
  work: "çalış",
  school: "okul",
  home: "ev"
};

/** Snapshot'ın bu panelin ihtiyaç duyduğu dar yüzeyi (SimSnapshot yapısal olarak uyar). */
export interface CitizenSnapshotView {
  readonly day: number;
  readonly households: readonly HouseholdSummary[];
}

export interface CitizenPanelController {
  update(snapshot: CitizenSnapshotView): void;
}

interface CitizenProps {
  readonly snapshot: CitizenSnapshotView | null;
  readonly trackedId: number | null;
  readonly lastKnown: HouseholdSummary | null;
  readonly onSelect: (value: string) => void;
}

/** Olasılık satırı ExplainFactor biçimi: toplam ağırlığa normalize pay. */
function probabilityFactors(): ExplainFactor[] {
  const weights = DAILY_PROGRAM_WEIGHTS;
  const total = weights.work + weights.school + weights.home;
  const row = (name: string, weight: number): ExplainFactor => ({
    name,
    value: weight / total,
    weight: 100,
    contribution: Math.round((100 * weight) / total)
  });
  return [row("iş olasılığı", weights.work), row("okul olasılığı", weights.school), row("ev olasılığı", weights.home)];
}

function programOf(householdId: number, day: number): string {
  return PROGRAM_LABELS[dailyProgram(householdId, day, DAILY_PROGRAM_WEIGHTS)];
}

function CitizenPanel(props: CitizenProps): JSX.Element {
  const snapshot = props.snapshot;
  const households = snapshot?.households ?? [];
  const trackedId = props.trackedId;
  const tracked = trackedId === null ? undefined : households.find((household) => household.id === trackedId);
  const summary = tracked ?? (trackedId === null ? null : props.lastKnown);
  const options: JSX.Element[] = [
    <option key="none" value="">Hane seçilmedi</option>,
    ...households.map((household) => (
      <option key={household.id} value={String(household.id)}>
        Hane {household.id} · bina {household.buildingId}
      </option>
    ))
  ];
  // Satır listeden düştüyse seçili kimlik listede görünmeye devam eder (son kayıt).
  if (trackedId !== null && tracked === undefined) {
    options.push(<option key="stale" value={String(trackedId)}>Hane {trackedId} (son kayıt)</option>);
  }

  let body: JSX.Element;
  if (trackedId === null) {
    body = <p class="citizen-empty" aria-live="polite">Vatandaş seçilmedi — listeden bir hane seçin</p>;
  } else if (summary === null) {
    body = <p class="citizen-empty" aria-live="polite">Seçilen hane bu şehirde henüz kayıtta değil</p>;
  } else {
    const day = snapshot?.day ?? 0;
    // Günler satır varken ya da ömür sınırı geçilmemişken türetilmeye devam eder.
    const derivable = tracked !== undefined || day <= summary.birthDay + summary.lifeDays;
    const firstDay = Math.max(summary.birthDay, day - 6);
    const dayRows: JSX.Element[] = [];
    if (derivable) {
      for (let current = firstDay; current <= day; current++) {
        dayRows.push(<li key={current}>Gün {current + 1}: {programOf(summary.id, current)}</li>);
      }
    }
    body = (
      <>
        <p>
          Hane {summary.id} · Bina {summary.buildingId} · Doğum günü {summary.birthDay}
          {tracked === undefined ? " · son kayıt" : ""}
        </p>
        <p>Bugün (gün {day + 1}): {programOf(summary.id, day)}</p>
        {dayRows.length > 0 ? <ul>{dayRows}</ul> : null}
        <h3>Program olasılıkları</h3>
        <ul>{probabilityFactors().map((item) => <li key={item.name}>{factorLine(item)}</li>)}</ul>
      </>
    );
  }

  return (
    <section class="citizen-panel" style={{ pointerEvents: "auto" }} role="region" aria-label="Takip edilen vatandaş">
      <strong class="citizen-title">Takip edilen vatandaş</strong>
      <select
        class="citizen-select"
        aria-label="Takip edilen vatandaş"
        value={trackedId === null ? "" : String(trackedId)}
        onChange={(event) => props.onSelect(event.currentTarget.value)}
      >
        {options}
      </select>
      {body}
    </section>
  );
}

/** DOM select değeri güvenilmez girdidir (SECURITY §9): yalnız pozitif tam sayı kabul edilir. */
function parseTracked(value: string): number | null {
  if (value === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : null;
}

function readTracked(): number | null {
  try {
    return parseTracked(window.localStorage.getItem(TRACKED_KEY) ?? "");
  } catch {
    return null;
  }
}

function writeTracked(id: number | null): void {
  try {
    if (id === null) window.localStorage.removeItem(TRACKED_KEY);
    else window.localStorage.setItem(TRACKED_KEY, String(id));
  } catch {
    /* Gizlilik kipinde seçim yalnız bu oturumda yaşar. */
  }
}

/** Paneli kurar; seçim localStorage'da saklanır ve her snapshot'ta tazelenir. */
export function createCitizenPanel(parent: HTMLElement): CitizenPanelController {
  const mount = document.createElement("div");
  parent.appendChild(mount);
  let trackedId: number | null = readTracked();
  let lastKnown: HouseholdSummary | null = null;
  let snapshot: CitizenSnapshotView | null = null;

  function draw(): void {
    render(
      <CitizenPanel
        snapshot={snapshot}
        trackedId={trackedId}
        lastKnown={lastKnown}
        onSelect={(value) => {
          trackedId = parseTracked(value);
          writeTracked(trackedId);
          draw();
        }}
      />,
      mount
    );
  }

  draw();
  return {
    update(next): void {
      snapshot = next;
      if (trackedId !== null) {
        const found = next.households.find((household) => household.id === trackedId);
        if (found !== undefined) lastKnown = found;
      }
      draw();
    }
  };
}

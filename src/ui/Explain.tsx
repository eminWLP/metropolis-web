import type { JSX } from "preact";
import type { CityExplain, CityStats, ExplainFactor } from "../sim-api/explain";
import "./Explain.css";

export interface ExplainProps {
  readonly stats: CityStats;
  readonly explain: CityExplain;
  readonly money: number;
  readonly happiness: number;
}

export function factorLine(item: ExplainFactor): string {
  const value = Number.isFinite(item.value) ? item.value.toFixed(2) : "0.00";
  return `${item.name}: ${value} × ${item.weight} = ${item.contribution}`;
}

export default function Explain({ stats, explain, money, happiness }: ExplainProps): JSX.Element {
  return (
    <section class="explain-panel" style={{ pointerEvents: "auto" }} role="region" aria-label="Şehir durumu ve nedenleri">
      <details open={false}>
        <summary class="explain-header">Şehir durumu · Nüfus {stats.population} · Kasa {money}</summary>
        <p>Hane {stats.households} · İş {stats.jobsFilled}/{stats.jobsTotal} · Mutluluk {happiness} (26–88)</p>
        <div class="explain-grid">
        <section><h3>Talep</h3>{(["r", "c", "i", "o"] as const).map((family) => {
          const row = explain.demand[family];
          return <details key={family}><summary>{family.toUpperCase()} {row.demand}/100</summary><ul>{row.factors.map((item) => <li key={item.name}>{factorLine(item)}</li>)}</ul></details>;
        })}</section>
        <section><h3>Mutluluk {explain.happinessScore}</h3><ul>{explain.happiness.map((item) => <li key={item.name}>{factorLine(item)}</li>)}</ul></section>
        <section><h3>Dönem bütçesi {explain.budget.net >= 0 ? "+" : ""}{explain.budget.net}</h3>
          <p>Vergi: konut {explain.budget.taxR}, ticaret {explain.budget.taxCd + explain.budget.taxCy}, sanayi {explain.budget.taxI}, ofis {explain.budget.taxO}</p>
          <p>Bakım {explain.budget.upkeep} · Faiz {explain.budget.loanInterest}</p>
        </section>
        <section><h3>Gelişim</h3>{explain.milestones.map((item) => (
          <details key={item.id}>
            <summary class="explain-header">{item.label} · {item.achieved ? "ulaşıldı" : "—"} · {Math.round(item.progress * 100)}% · {item.condition}</summary>
            <ul>{item.factors.map((factor) => <li key={factor.name}>{factorLine(factor)}</li>)}</ul>
          </details>
        ))}</section>
        </div>
      </details>
    </section>
  );
}

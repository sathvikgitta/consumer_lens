"use client";

import { COHORTS, LENSES } from "../lib/cohorts.js";
import { CLUSTER_TAXONOMY } from "../lib/clusters.js";

const OUTCOMES = [
  { id: "adopter", label: "Would adopt", color: "#34d399" },
  { id: "curious", label: "Curious", color: "#7c8cff" },
  { id: "skeptic", label: "Skeptic", color: "#fbbf24" },
  { id: "balked", label: "Balked", color: "#fb923c" },
  { id: "gave-up", label: "Gave up", color: "#f87171" },
];

const COLOR_BY = [
  { id: "cohort", label: "Cohort" },
  { id: "lens", label: "Lens" },
  { id: "outcome", label: "Outcome" },
  { id: "cluster", label: "Meaning" },
];

export default function PopulationPanel({ joined, colorBy, onColorBy, onSelect, selectedId }) {
  const colorFn = makeColorFn(colorBy);

  // legend built from what's actually present
  const legendMap = new Map();
  for (const r of joined) {
    const key = keyOf(r, colorBy);
    const c = colorFn(r);
    if (!legendMap.has(key)) legendMap.set(key, { key, color: c, n: 0 });
    legendMap.get(key).n++;
  }
  const legend = [...legendMap.values()].sort((a, b) => b.n - a.n);

  return (
    <div>
      <div className="colorby-row">
        <span style={{ color: "var(--text-faint)", fontSize: 12.5, marginRight: 4 }}>Colour by:</span>
        {COLOR_BY.map((cb) => (
          <button key={cb.id} className={`tab ${colorBy === cb.id ? "active" : ""}`} onClick={() => onColorBy(cb.id)}>
            {cb.label}
          </button>
        ))}
        <span style={{ color: "var(--text-faint)", fontSize: 12.5, alignSelf: "center" }}>
          Click any dot to open that consumer's full dossier.
        </span>
      </div>

      <div className="legend">
        {legend.map((l) => (
          <span className="legend-item" key={l.key}>
            <span className="swatch" style={{ background: l.color }} />
            {l.key} <span className="n">×{l.n}</span>
          </span>
        ))}
      </div>

      <div className="dot-grid">
        {COHORTS.filter((c) => joined.some((r) => r.agent.cohortId === c.id)).map((cohort) => {
          const members = joined.filter((r) => r.agent.cohortId === cohort.id);
          return (
            <div key={cohort.id}>
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
                <span className="swatch" style={{ width: 9, height: 9, borderRadius: "50%", background: cohort.color }} />
                {cohort.label}
                <span style={{ color: "var(--text-faint)", fontWeight: 400, fontSize: 12 }}>×{members.length}</span>
              </div>
              <div className="dot-field">
                {members.map((r) => (
                  <span
                    key={r.agentId}
                    className={`dot ${selectedId === r.agentId ? "selected" : ""}`}
                    title={`${r.agent.name}, ${r.agent.age} — ${r.agent.occupation}\n${lensLabel(r.agent.lens)} · ${r.outcome} · ${r.clusterLabel}\nintent ${r.scores.adoptionIntent} · trust ${r.scores.trust} · understood ${r.scores.comprehension}`}
                    style={{ background: colorFn(r) }}
                    onClick={() => onSelect(r)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function keyOf(r, colorBy) {
  if (colorBy === "cohort") return r.agent.cohortLabel;
  if (colorBy === "lens") return lensLabel(r.agent.lens);
  if (colorBy === "outcome") return OUTCOMES.find((o) => o.id === r.outcome)?.label || r.outcome;
  return CLUSTER_TAXONOMY.find((c) => c.id === r.meaningCluster)?.label || r.meaningCluster;
}

function makeColorFn(colorBy) {
  if (colorBy === "cohort") return (r) => COHORTS.find((c) => c.id === r.agent.cohortId)?.color || "#888";
  if (colorBy === "lens") return (r) => LENS_COLORS[r.agent.lens] || "#888";
  if (colorBy === "outcome") return (r) => OUTCOMES.find((o) => o.id === r.outcome)?.color || "#888";
  return (r) => CLUSTER_TAXONOMY.find((c) => c.id === r.meaningCluster)?.color || "#888";
}

export const LENS_COLORS = {
  visual: "#f59e0b",
  functional: "#6366f1",
  socialSignaling: "#a855f7",
  problemSolving: "#10b981",
  price: "#eab308",
  trust: "#0ea5e9",
  effort: "#f97316",
  socialProof: "#ec4899",
};

function lensLabel(id) {
  return LENSES.find((l) => l.id === id)?.label || id;
}

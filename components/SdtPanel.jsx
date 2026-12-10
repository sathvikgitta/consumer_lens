"use client";

import { COHORTS } from "../lib/cohorts.js";

const SDT_CARDS = [
  { key: "autonomy", label: "Autonomy", hint: "“I feel in control of what I press and what I give”" },
  { key: "competence", label: "Competence", hint: "“I can tell I would figure this out without help”" },
  { key: "relatedness", label: "Relatedness", hint: "“This seems built for people like me”" },
];

export default function SdtPanel({ aggregates }) {
  const cohortEntries = COHORTS.filter((c) => aggregates.cohorts[c.id]).map((c) => ({
    meta: c,
    s: aggregates.cohorts[c.id],
  }));
  const maxIntent = Math.max(...cohortEntries.map((c) => c.s.adoptionIntent), 10);

  return (
    <div>
      <div className="sdt-trio">
        {SDT_CARDS.map((c) => {
          const v = aggregates.overall[c.key];
          const tone = v >= 60 ? "green" : v >= 40 ? "" : "red";
          return (
            <div className="sdt-card" key={c.key}>
              <div className={`big ${""}`}>{v}</div>
              <div className="t">{c.label}</div>
              <div className="bar-track" style={{ marginTop: 8 }}>
                <div className={`bar-fill ${tone}`} style={{ width: `${v}%` }} />
              </div>
              <div className="s">{c.hint}</div>
            </div>
          );
        })}
      </div>
      <p className="hint" style={{ marginBottom: 14 }}>
        Self-determination theory: motivation to adopt collapses when any of the three needs is
        starved. The per-cohort bars show who is being starved.
      </p>

      <div className="cohort-table">
        {cohortEntries.map(({ meta, s }) => (
          <div className="cohort-row" key={meta.id}>
            <div className="name">
              <span className="swatch" style={{ background: meta.color }} />
              {meta.label}
              <span className="n">n={s.n}</span>
            </div>
            <div className="cohort-bars">
              <MiniBar label="Autonomy" v={s.autonomy} />
              <MiniBar label="Competence" v={s.competence} />
              <MiniBar label="Relatedness" v={s.relatedness} tone={s.relatedness < 35 ? "red" : ""} />
            </div>
            <div className="cohort-sdt">
              <span><b>{s.adoptionIntent}</b> intent</span>
              <span>friction <b>{s.friction}</b></span>
              <span>gave up <b>{s.gaveUp}</b></span>
            </div>
          </div>
        ))}
      </div>

      <div className="section-label">Adoption intent by cohort</div>
      {cohortEntries
        .slice()
        .sort((a, b) => b.s.adoptionIntent - a.s.adoptionIntent)
        .map(({ meta, s }) => (
          <div key={meta.id} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 7 }}>
            <span style={{ width: 190, fontSize: 12.5, color: "var(--text-dim)", flexShrink: 0 }}>{meta.label}</span>
            <div className="bar-track" style={{ flex: 1 }}>
              <div className="bar-fill" style={{ width: `${(s.adoptionIntent / maxIntent) * 100}%` }} />
            </div>
            <span style={{ width: 30, fontSize: 12.5, fontVariantNumeric: "tabular-nums", color: "var(--text-dim)", textAlign: "right" }}>{s.adoptionIntent}</span>
          </div>
        ))}
    </div>
  );
}

function MiniBar({ label, v, tone = "" }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ width: 82, fontSize: 11.5, color: "var(--text-faint)", flexShrink: 0 }}>{label}</span>
      <div className="bar-track" style={{ flex: 1 }}>
        <div className={`bar-fill ${tone}`} style={{ width: `${v}%` }} />
      </div>
      <span style={{ width: 26, fontSize: 11.5, fontVariantNumeric: "tabular-nums", color: "var(--text-dim)", textAlign: "right" }}>{v}</span>
    </div>
  );
}

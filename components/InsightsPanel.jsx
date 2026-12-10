"use client";

import { frictionLabel } from "../lib/insights.js";

export default function InsightsPanel({ insights, aggregates }) {
  return (
    <div>
      <div className="insight-list">
        {insights.map((ins, i) => (
          <div className="insight-row" key={i}>
            <span className="insight-tag">{ins.tag}</span>
            <span className="text">{ins.text}</span>
          </div>
        ))}
      </div>

      <div className="section-label">Top frictions across the population</div>
      <div className="friction-table">
        {aggregates.topFrictions.map((f) => (
          <div className="friction-row" key={f.type}>
            <span className="f-name">{frictionLabel(f.type)}</span>
            <span className="f-pct">{f.pct}%</span>
            <span className="f-who">{f.cohorts.join(", ")}</span>
            <span className="f-note">{f.note}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

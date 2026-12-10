"use client";

import { CLUSTER_TAXONOMY } from "../lib/clusters.js";

export default function ClusterPanel({ aggregates }) {
  return (
    <div>
      <p className="hint">
        Meaning-making is not a usability score. It is the story each consumer tells themselves
        about what this page IS. Ten recurring meanings appeared in this population:
      </p>
      <div className="cluster-list">
        {aggregates.clusters.map((c) => {
          const meta = CLUSTER_TAXONOMY.find((x) => x.id === c.id);
          return (
            <div className="cluster-card" key={c.id}>
              <div className="cluster-dot" style={{ background: meta?.color || "#888" }} />
              <div>
                <div className="head">
                  <span className="label">{meta?.label || c.id}</span>
                  <span className="share">{c.count} agents · {c.share}%</span>
                </div>
                <div className="essence">{meta?.essence}</div>
                {c.sampleQuote && (
                  <div className="quote">
                    “{c.sampleQuote}”
                    <div className="who">— {c.sampleAgent}</div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

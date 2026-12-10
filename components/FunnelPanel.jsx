"use client";

export default function FunnelPanel({ aggregates }) {
  return (
    <div>
      <p className="hint">
        Where the population leaks. Each stage uses a strict threshold, so treat the numbers as a
        lower bound on real-world performance.
      </p>
      <div className="funnel-list">
        {aggregates.funnel.map((f, i) => {
          const prev = i > 0 ? aggregates.funnel[i - 1] : null;
          const drop = prev ? prev.pct - f.pct : 0;
          return (
            <div className="funnel-row" key={f.stage}>
              <div className="f-head">
                <span>
                  {f.stage} <b>{f.count}</b>
                  <span className="d">
                    {f.pct}% of population
                    {prev ? ` · −${drop} pts from previous stage` : ""}
                  </span>
                </span>
              </div>
              <div className="funnel-bar">
                <div className="funnel-fill" style={{ width: `${f.pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="kpi-row" style={{ marginTop: 18 }}>
        <div className="kpi">
          <div className="v">{aggregates.neverSawPricing}</div>
          <div className="k">never saw pricing</div>
          <div className="d">bounded attention hid the price from them</div>
        </div>
        <div className="kpi">
          <div className="v">{aggregates.neverSawProof}</div>
          <div className="k">never saw social proof</div>
          <div className="d">no reviews, counters or testimonials in their slice</div>
        </div>
        <div className="kpi">
          <div className="v">{aggregates.avgBudget}</div>
          <div className="k">avg elements seen</div>
          <div className="d">out of everything visible on the page</div>
        </div>
      </div>
    </div>
  );
}

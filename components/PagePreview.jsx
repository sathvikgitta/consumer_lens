"use client";

const SIGNAL_METERS = [
  { key: "textLoad", label: "Reading load" },
  { key: "complexity", label: "Complexity / jargon" },
  { key: "sensitivity", label: "Data & money sensitivity" },
  { key: "socialProof", label: "Social proof present" },
  { key: "visualRichness", label: "Visual richness" },
  { key: "effortDemand", label: "Effort demanded" },
  { key: "priceVisibility", label: "Pricing visibility" },
  { key: "choiceOffered", label: "Choice offered" },
  { key: "trustCues", label: "Trust cues" },
  { key: "urgency", label: "Urgency / dark patterns", warm: true },
  { key: "clarity", label: "Clarity", green: true },
];

export default function PagePreview({ profile, signals, size, onSize, onRun, onReset, running }) {
  const q = profile.extractionQuality;
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <span className={`quality-badge quality-${q}`}>
            {q === "full" ? "Full extraction" : q === "partial" ? "Partial extraction" : "Thin extraction"}
          </span>
          {q !== "full" && (
            <span style={{ color: "var(--text-faint)", fontSize: 12, marginLeft: 10 }}>
              {q === "thin"
                ? "Little content found — the page may be JS-rendered. Consider pasting the text instead."
                : "Some sections may be missing; agents will judge only what was visible."}
            </span>
          )}
        </div>
        <button className="btn small ghost" onClick={onReset}>Start over</button>
      </div>

      <div className="page-title-line">{profile.title || "(untitled page)"}</div>
      <div className="page-url">{profile.manual ? "(pasted text)" : profile.url}</div>
      {profile.metaDescription && <p className="page-desc">{profile.metaDescription}</p>}

      <div className="stat-grid">
        <Stat v={signals.wordCount || profile.wordCount} k="words" />
        <Stat v={profile.headings.length} k="headings" />
        <Stat v={profile.ctas.length} k="buttons / CTAs" />
        <Stat v={profile.forms} k="forms" />
        <Stat v={profile.fields} k="input fields" />
        <Stat v={profile.images} k="images" />
        <Stat v={profile.priceSignals.length} k="price mentions" />
        <Stat v={profile.proofSignals.length} k="proof mentions" />
        <Stat v={profile.urgencySignals.length} k="pressure phrases" />
        <Stat v={signals.jargon} k="jargon level" />
        <Stat v={profile.avgSentenceWords} k="avg words / sentence" />
      </div>

      <div className="section-label" style={{ marginTop: 4 }}>What the agents will react to</div>
      <div className="meters">
        {SIGNAL_METERS.map((m) => (
          <div className="meter" key={m.key}>
            <div className="meter-head">
              <span>{m.label}</span>
              <b>{signals[m.key]}</b>
            </div>
            <div className="bar-track">
              <div className={`bar-fill ${m.warm ? "warm" : m.green ? "green" : ""}`} style={{ width: `${Math.min(100, signals[m.key])}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="run-row">
        <label style={{ color: "var(--text-dim)", fontSize: 13.5 }}>
          Population size:{" "}
          <select value={size} onChange={(e) => onSize(Number(e.target.value))}>
            {[50, 100, 150, 200].map((n) => (
              <option key={n} value={n}>{n} agents</option>
            ))}
          </select>
        </label>
        <button className="btn primary" disabled={running} onClick={onRun}>
          {running ? <span className="spinner" /> : null}
          {running ? "Simulating…" : `Simulate ${size} consumers`}
        </button>
        <span className="run-note">
          Deterministic: the same page and seed produce the same population and the same meaning-making.
        </span>
      </div>
    </div>
  );
}

function Stat({ v, k }) {
  return (
    <div className="stat">
      <div className="v">{v}</div>
      <div className="k">{k}</div>
    </div>
  );
}

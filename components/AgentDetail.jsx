"use client";

import { COHORTS, CLASSES, EDUCATION, DIGITAL_ACCESS, LOCATIONS, NEEDS, TRAIT_LABELS, LENSES } from "../lib/cohorts.js";
import { CLUSTER_TAXONOMY } from "../lib/clusters.js";
import { LENS_COLORS } from "./PopulationPanel.jsx";

const KIND_STYLE = {
  price: "warn",
  urgency: "warn",
  form: "warn",
  proof: "good",
  privacy: "good",
  media: "good",
};

export default function AgentDetail({ result, onClose }) {
  const r = result;
  const a = r.agent;
  const cohort = COHORTS.find((c) => c.id === a.cohortId);
  const cluster = CLUSTER_TAXONOMY.find((c) => c.id === r.meaningCluster);
  const missNotes = [];
  if (!r.attention.sawPricing) missNotes.push("never saw any pricing information");
  if (!r.attention.sawProof) missNotes.push("never saw proof that others use it");
  if (!r.attention.sawPrivacy) missNotes.push("never saw privacy / trust signals");
  if (r.attention.sawUrgency) missNotes.push("was exposed to urgency / pressure language");

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <h3>{a.name}, {a.age}</h3>
            <div className="sub">{a.occupation} · {a.cohortLabel}</div>
          </div>
          <button className="close-x" onClick={onClose}>✕</button>
        </div>

        <div className="id-chips">
          <span className="id-chip">Class: <b>{CLASSES.find((c) => c.id === a.stratification.class)?.label}</b></span>
          <span className="id-chip">Education: <b>{EDUCATION.find((e) => e.id === a.stratification.education)?.label}</b></span>
          <span className="id-chip">Location: <b>{LOCATIONS.find((l) => l.id === a.stratification.location)?.label}</b></span>
          <span className="id-chip">Access: <b>{DIGITAL_ACCESS.find((d) => d.id === a.stratification.digitalAccess)?.label}</b></span>
          <span className="id-chip">
            Lens: <b style={{ color: LENS_COLORS[a.lens] }}>{lensLabel(a.lens)}</b> + {lensLabel(a.secondaryLens)}
          </span>
          <span className="id-chip">Attention budget: <b>{r.attention.budget} elements</b></span>
        </div>

        <div className="section-label">What they actually saw</div>
        <div className="saw-list">
          {r.attention.saw.map((el, i) => (
            <div className="saw-item" key={i}>
              <span className={`kind-badge ${KIND_STYLE[el.kind] || ""}`}>{el.kind}</span>
              <span>{el.text}</span>
            </div>
          ))}
        </div>
        <div className="missed-note">
          Bounded rationality in action: {missNotes.length ? `this agent ${missNotes.join(", ")}.` : "this agent happened to cover the key signals."}
        </div>

        <div className="section-label">Scores</div>
        <div className="need-grid">
          <Score label="Comprehension" v={r.scores.comprehension} />
          <Score label="Trust" v={r.scores.trust} />
          <Score label="Adoption intent" v={r.scores.adoptionIntent} />
          <Score label="Friction" v={r.scores.friction} invert />
        </div>

        <div className="section-label">Self-determination</div>
        <div className="need-grid">
          <Score label="Autonomy" v={r.sdt.autonomy} />
          <Score label="Competence" v={r.sdt.competence} />
          <Score label="Relatedness" v={r.sdt.relatedness} />
        </div>
        <p className="hint" style={{ marginTop: 8 }}>“{r.sdtNote}”</p>

        <div className="section-label">Need satisfaction</div>
        <div className="need-grid">
          {NEEDS.map((n) => (
            <Score key={n.key} label={n.label.replace(" needs", "")} v={r.needs[n.key]} />
          ))}
        </div>

        <div className="section-label">Traits</div>
        <div className="trait-grid">
          {Object.entries(a.traits).map(([k, v]) => (
            <Score key={k} label={TRAIT_LABELS[k] || k} v={v} dim />
          ))}
        </div>

        <div className="section-label">The meaning they constructed</div>
        <span className="meaning-cluster-chip" style={{ borderColor: cluster?.color, color: cluster?.color }}>
          <span style={{ width: 10, height: 10, borderRadius: "50%", background: cluster?.color, display: "inline-block" }} />
          {cluster?.label} · outcome: {r.outcome}
        </span>
        <div className="meaning-line">{r.meaning}</div>
        <div className="diary" style={{ marginTop: 10 }}>{r.diary}</div>

        <div className="section-label">Frictions</div>
        <ul className="list-plain">
          {r.frictionPoints.map((f, i) => (
            <li key={i}><b>{f.type}</b> — {f.note}</li>
          ))}
        </ul>

        <div className="section-label">Misreadings (expected, not noise)</div>
        <ul className="list-plain">
          {r.misreadings.map((m, i) => (
            <li key={i} className="fp-quote">{m}</li>
          ))}
        </ul>

        <div className="section-label">Workarounds</div>
        <ul className="list-plain">
          {r.workarounds.map((w, i) => (
            <li key={i} className="fp-quote">{w}</li>
          ))}
        </ul>

        <div className="section-label">Word of mouth</div>
        <p style={{ marginTop: 4, fontSize: 14 }}>{r.wordOfMouth}</p>
      </div>
    </div>
  );
}

function lensLabel(id) {
  return LENSES.find((l) => l.id === id)?.label || id;
}

function Score({ label, v, invert = false, dim = false }) {
  const tone = invert
    ? v >= 60 ? "red" : v >= 35 ? "warm" : "green"
    : v >= 60 ? "green" : v >= 35 ? "" : "red";
  return (
    <div className="meter" style={dim ? { opacity: 0.75 } : undefined}>
      <div className="meter-head">
        <span>{label}</span>
        <b>{v}</b>
      </div>
      <div className="bar-track">
        <div className={`bar-fill ${tone}`} style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

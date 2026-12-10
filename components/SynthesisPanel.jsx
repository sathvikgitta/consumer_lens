"use client";

import { useState } from "react";
import { synthesizeWithLlm } from "../lib/llm.js";

export default function SynthesisPanel({ profile, signals, aggregates, insights, llmConfig, onOpenSettings }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const hasKey = Boolean(llmConfig?.apiKey && llmConfig.model);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const result = await synthesizeWithLlm(llmConfig, profile, signals, aggregates, insights);
      setData(result);
    } catch (e) {
      setError(e?.message || "Synthesis failed.");
    } finally {
      setLoading(false);
    }
  }

  if (!hasKey) {
    return (
      <div>
        <p className="hint">
          The numbers above are computed entirely offline. For an extra layer, an LLM can act as a
          focus-group moderator over the aggregate — sharpening the collective findings and writing
          three composite first-person stories (one convinced, one excluded, one skeptic).
        </p>
        <button className="btn" onClick={onOpenSettings}>Connect an LLM key to enable synthesis</button>
      </div>
    );
  }

  return (
    <div>
      <p className="hint">
        One LLM call, made from your browser with your key, over the aggregate of all {aggregates.population} agents.
        The offline results above remain the ground truth; this is narrative seasoning.
      </p>
      {!data && !loading && <button className="btn primary" onClick={run}>Run focus-group synthesis</button>}
      {loading && (
        <div className="run-note"><span className="spinner" /> The moderator is reading the population results…</div>
      )}
      {error && <div className="error-box">{error}</div>}

      {data && (
        <div className="flash">
          <div className="section-label">Collective findings</div>
          <ul className="synth-findings">
            {data.findings.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
          <div className="section-label">Composite stories</div>
          {data.stories.map((s, i) => (
            <div className="synth-story" key={i}>
              <div className="who">{s.name} — {s.persona}</div>
              <div className="body">{s.body}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

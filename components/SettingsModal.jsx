"use client";

import { useState } from "react";
import { PROVIDER_PRESETS, validateLlmConfig } from "../lib/llm.js";

export default function SettingsModal({ config, onSave, onClose }) {
  const [draft, setDraft] = useState(config);
  const [error, setError] = useState(null);

  const preset = PROVIDER_PRESETS.find((p) => p.id === draft.provider) || PROVIDER_PRESETS[0];

  function pickProvider(id) {
    const p = PROVIDER_PRESETS.find((x) => x.id === id);
    setDraft({ ...draft, provider: id, baseUrl: p.baseUrl || draft.baseUrl });
  }

  function save() {
    const err = validateLlmConfig(draft);
    if (err) {
      setError(err);
      return;
    }
    onSave(draft);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>LLM focus-group synthesis (optional)</h3>
        <p className="hint">
          The offline simulation always works without any API. If you add a key, ConsumerLens adds
          one extra call: an LLM moderator reads the aggregate of all agents and writes sharper
          collective findings plus three composite stories. Your key is stored only in this
          browser's localStorage and is sent only to the endpoint you choose.
        </p>

        <div className="provider-row">
          {PROVIDER_PRESETS.map((p) => (
            <button key={p.id} className={`provider-pick ${draft.provider === p.id ? "active" : ""}`} onClick={() => pickProvider(p.id)}>
              {p.label}
            </button>
          ))}
        </div>

        <div className="field">
          <label>Base URL (OpenAI-compatible)</label>
          <input value={draft.baseUrl} onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })} placeholder="https://api.example.com/v1" />
        </div>
        <div className="field">
          <label>Model name — {preset.modelHint}</label>
          <input value={draft.model} onChange={(e) => setDraft({ ...draft, model: e.target.value })} placeholder="model id" />
        </div>
        <div className="field">
          <label>API key</label>
          <input type="password" value={draft.apiKey} onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })} placeholder="sk-…" />
        </div>

        {error && <div className="error-box">{error}</div>}

        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={save}>Save key</button>
        </div>
      </div>
    </div>
  );
}

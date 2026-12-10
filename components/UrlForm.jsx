"use client";

import { useState } from "react";

const SAMPLES = [
  { label: "pdf2md (your converter)", url: "https://pdftomd-virid.vercel.app" },
  { label: "example.com", url: "https://example.com" },
  { label: "Wikipedia: UPI", url: "https://en.wikipedia.org/wiki/Unified_Payments_Interface" },
];

export default function UrlForm({ onFetched, onError }) {
  const [url, setUrl] = useState("");
  const [manualMode, setManualMode] = useState(false);
  const [manualText, setManualText] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(targetUrl, text) {
    setLoading(true);
    onError(null);
    try {
      const res = await fetch("/api/fetch-page", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(text ? { url: targetUrl, manualText: text } : { url: targetUrl }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        onError(data.error || `Request failed (HTTP ${res.status}).`);
      } else {
        onFetched(data);
      }
    } catch {
      onError("Network error while fetching the page. Check the URL and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h3>Step 1 — Give the agents a page to experience</h3>
      <p className="hint">
        Paste any public webpage link. The server fetches it and distills what is visible at
        first glance — headings, buttons, prices, proof, forms — into the page profile the
        population will judge.
      </p>
      <div className="url-row">
        <input
          className="url-input"
          type="url"
          placeholder="https://your-product-page.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && url.trim() && !loading) submit(url.trim());
          }}
        />
        <button
          className="btn primary"
          disabled={loading || (!manualMode && !url.trim())}
          onClick={() => submit(url.trim(), manualMode && manualText.trim() ? manualText : null)}
        >
          {loading ? <span className="spinner" /> : null}
          {loading ? "Reading the page…" : manualMode ? "Use pasted text" : "Fetch page"}
        </button>
      </div>

      <div className="samples">
        <span className="label">Try:</span>
        {SAMPLES.map((s) => (
          <button key={s.url} className="chip" disabled={loading} onClick={() => { setUrl(s.url); setManualMode(false); submit(s.url); }}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="toggle-row">
        <span>Page behind a login, or JS-rendered and empty? </span>
        <button onClick={() => setManualMode(!manualMode)}>{manualMode ? "Switch back to URL" : "Paste the page text instead"}</button>
      </div>
      {manualMode && (
        <textarea
          className="manual"
          placeholder={"Paste the landing page copy here — title, description, features, pricing…"}
          value={manualText}
          onChange={(e) => setManualText(e.target.value)}
        />
      )}
    </div>
  );
}

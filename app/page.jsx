"use client";

import { useEffect, useMemo, useState } from "react";
import UrlForm from "../components/UrlForm.jsx";
import PagePreview from "../components/PagePreview.jsx";
import PopulationPanel from "../components/PopulationPanel.jsx";
import SdtPanel from "../components/SdtPanel.jsx";
import ClusterPanel from "../components/ClusterPanel.jsx";
import FunnelPanel from "../components/FunnelPanel.jsx";
import InsightsPanel from "../components/InsightsPanel.jsx";
import AgentDetail from "../components/AgentDetail.jsx";
import SettingsModal from "../components/SettingsModal.jsx";
import SynthesisPanel from "../components/SynthesisPanel.jsx";
import { buildPopulation } from "../lib/cohorts.js";
import { pageSignals } from "../lib/signals.js";
import { runAgent, aggregate, makeRng } from "../lib/simulation.js";
import { generateInsights } from "../lib/insights.js";
import { buildReport } from "../lib/report.js";
import { POSITIVE_CLUSTERS } from "../lib/clusters.js";
import { DEFAULT_LLM_CONFIG } from "../lib/llm.js";

const TABS = [
  { id: "population", label: "Population" },
  { id: "meaning", label: "Meaning" },
  { id: "sdt", label: "SDT" },
  { id: "funnel", label: "Funnel" },
  { id: "insights", label: "Insights" },
  { id: "synthesis", label: "LLM synthesis" },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Page() {
  const [stage, setStage] = useState("input"); // input | ready | running | done
  const [profile, setProfile] = useState(null);
  const [signals, setSignals] = useState(null);
  const [error, setError] = useState(null);
  const [size, setSize] = useState(100);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [sim, setSim] = useState(null);
  const [buildingAgents, setBuildingAgents] = useState([]);
  const [insights, setInsights] = useState([]);
  const [tab, setTab] = useState("population");
  const [colorBy, setColorBy] = useState("cohort");
  const [selected, setSelected] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [llmConfig, setLlmConfig] = useState(DEFAULT_LLM_CONFIG);
  const [a11y, setA11y] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("consumer-lens-llm");
      if (raw) setLlmConfig({ ...DEFAULT_LLM_CONFIG, ...JSON.parse(raw) });
    } catch { /* ignore */ }
    const a = localStorage.getItem("consumer-lens-a11y") === "1";
    setA11y(a);
    document.documentElement.classList.toggle("a11y-large", a);
  }, []);

  function toggleA11y() {
    const next = !a11y;
    setA11y(next);
    document.documentElement.classList.toggle("a11y-large", next);
    localStorage.setItem("consumer-lens-a11y", next ? "1" : "0");
  }

  function onFetched(data) {
    setProfile(data);
    setSignals(pageSignals(data));
    setSim(null);
    setSelected(null);
    setStage("ready");
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function runSimulation() {
    if (!profile || !signals) return;
    setStage("running");
    setError(null);
    setTab("population");
    const seed = `${profile.url}|${profile.title}`;
    const agents = buildPopulation(seed, size);
    setBuildingAgents(agents);
    setProgress({ done: 0, total: agents.length });
    await sleep(30);

    const results = [];
    const BATCH = 10;
    for (let i = 0; i < agents.length; i += BATCH) {
      for (let j = i; j < Math.min(i + BATCH, agents.length); j++) {
        const agent = agents[j];
        const rng = makeRng(`${seed}|${agent.id}|${agent.lens}`);
        results.push(runAgent(agent, profile, signals, rng));
      }
      setProgress({ done: Math.min(i + BATCH, agents.length), total: agents.length });
      await sleep(24);
    }

    const aggregates = aggregate(results, agents);
    setSim({ results, aggregates, agents, joined: results.map((r, idx) => ({ ...r, agent: agents[idx] })) });
    setInsights(generateInsights(profile, signals, aggregates));
    setStage("done");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function downloadReport() {
    if (!sim || !profile || !signals) return;
    const md = buildReport(profile, signals, sim.aggregates, sim.results, sim.agents, insights);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "consumerlens-report.md";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function saveLlmConfig(cfg) {
    setLlmConfig(cfg);
    localStorage.setItem("consumer-lens-llm", JSON.stringify(cfg));
    setSettingsOpen(false);
  }

  const kpis = useMemo(() => {
    if (!sim) return null;
    const { aggregates: agg } = sim;
    const pos = agg.clusters.filter((c) => POSITIVE_CLUSTERS.includes(c.id)).reduce((s, c) => s + c.count, 0);
    return [
      { v: agg.overall.adoptionIntent, k: "avg adoption intent", d: "0-100 across the whole population" },
      { v: `${pos}%`, k: "positive meaning", d: "agents who felt empowered, helped, or that they belong" },
      { v: agg.overall.relatedness, k: "relatedness (SDT)", d: "“this is built for people like me”" },
      { v: agg.outcomes["gave-up"] || 0, k: "gave up entirely", d: "could not even form a mental model" },
    ];
  }, [sim]);

  return (
    <div className="container">
      <header className="topbar">
        <div className="brand">
          <h1>Consumer<span>Lens</span></h1>
          <span className="sub">100 simulated minds · bounded rationality · meaning-making</span>
        </div>
        <div className="topbar-actions">
          <button className="btn small ghost" onClick={toggleA11y}>{a11y ? "Large text: on" : "Large text"}</button>
          <button className="btn small" onClick={() => setSettingsOpen(true)}>
            LLM {llmConfig.apiKey && llmConfig.model ? "connected" : "optional"}
          </button>
        </div>
      </header>

      {stage === "input" && (
        <>
          <div className="hero">
            <h2>Watch 100 consumers experience your product — and see the meaning they walk away with.</h2>
            <p>
              Students, old-age people, low-literacy users, herd-driven buyers, first-time smartphone
              users, caregivers, skeptics, rural users. Each one sees only a <b>slice of your page</b>{" "}
              (bounded rationality), scores their <b>need for autonomy, competence and relatedness</b>{" "}
              (self-determination theory), and constructs what your product <b>IS for them</b>. Not
              usability verdicts — meaning.
            </p>
          </div>
          <UrlForm onFetched={onFetched} onError={setError} />
          {error && <div className="error-box">{error}</div>}
          <p className="footnote">
            Simulated consumers, not real ones — use the findings to sharpen real user research, never to replace it.
          </p>
        </>
      )}

      {(stage === "ready" || stage === "running") && profile && (
        <>
          <PagePreview
            profile={profile}
            signals={signals}
            size={size}
            onSize={setSize}
            onRun={runSimulation}
            running={stage === "running"}
            onReset={() => { setStage("input"); setProfile(null); setError(null); }}
          />
          {error && <div className="error-box">{error}</div>}
          {stage === "running" && (
            <div className="progress-wrap">
              <div className="progress-stage">Consumers are scanning the page through their lenses…</div>
              <div className="progress-count">
                {progress.done}<span> / {progress.total} agents evaluated</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${(progress.done / Math.max(progress.total, 1)) * 100}%` }} />
              </div>
              <div className="mini-dots">
                {buildingAgents.slice(0, progress.done).map((a) => (
                  <span key={a.id} className="dot" style={{ background: a.cohortColor }} title={a.cohortLabel} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {stage === "done" && sim && (
        <>
          <div className="results-head">
            <div className="results-title">
              <h2>{profile.title || "Simulation results"}</h2>
              <span className="sub">
                {sim.agents.length} agents · {profile.manual ? "pasted text" : profile.url}
              </span>
            </div>
            <div className="results-actions">
              <button className="btn small" onClick={() => { setStage("ready"); setSim(null); }}>Change run settings</button>
              <button className="btn small" onClick={() => { setStage("input"); setProfile(null); setSim(null); }}>New page</button>
              <button className="btn small primary" onClick={downloadReport}>Download report (.md)</button>
            </div>
          </div>

          <div className="kpi-row">
            {kpis.map((k) => (
              <div className="kpi" key={k.k}>
                <div className="v">{k.v}</div>
                <div className="k">{k.k}</div>
                <div className="d">{k.d}</div>
              </div>
            ))}
          </div>

          <div className="tabs">
            {TABS.map((t) => (
              <button key={t.id} className={`tab ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="card">
            {tab === "population" && (
              <PopulationPanel
                joined={sim.joined}
                colorBy={colorBy}
                onColorBy={setColorBy}
                onSelect={setSelected}
                selectedId={selected?.agentId}
              />
            )}
            {tab === "meaning" && <ClusterPanel aggregates={sim.aggregates} />}
            {tab === "sdt" && <SdtPanel aggregates={sim.aggregates} />}
            {tab === "funnel" && <FunnelPanel aggregates={sim.aggregates} />}
            {tab === "insights" && <InsightsPanel insights={insights} aggregates={sim.aggregates} />}
            {tab === "synthesis" && (
              <SynthesisPanel
                profile={profile}
                signals={signals}
                aggregates={sim.aggregates}
                insights={insights}
                llmConfig={llmConfig}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            )}
          </div>

          <p className="footnote">
            Simulated consumers, not real ones — use the findings to sharpen real user research, never to replace it.
          </p>
        </>
      )}

      {selected && <AgentDetail result={selected} onClose={() => setSelected(null)} />}
      {settingsOpen && <SettingsModal config={llmConfig} onSave={saveLlmConfig} onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}

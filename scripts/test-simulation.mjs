// ConsumerLens engine test suite — run with `npm test`
import { test } from "node:test";
import assert from "node:assert/strict";

import { buildPopulation, COHORTS, LENSES, NEED_KEYS } from "../lib/cohorts.js";
import { pageSignals } from "../lib/signals.js";
import { runAgent, runSimulation, aggregate, makeRng } from "../lib/simulation.js";
import { assignCluster, CLUSTER_IDS, CLUSTER_TAXONOMY } from "../lib/clusters.js";
import { generateInsights } from "../lib/insights.js";
import { buildReport } from "../lib/report.js";
import { extractJson, validateLlmConfig, normaliseSynthesis } from "../lib/llm.js";

// ---- fixtures -------------------------------------------------------------
const richProfile = {
  url: "https://test.example/product",
  title: "DataFlow — Enterprise Data Platform",
  metaDescription: "Automate ETL pipelines with dashboards and enterprise integrations.",
  headings: [{ level: 1, text: "Automate your data infrastructure" }, { level: 2, text: "Pricing" }],
  navLabels: ["Product", "Pricing"],
  ctas: [
    { label: "Get Started", kind: "button" },
    { label: "Sign Up", kind: "link" },
    { label: "View Pricing", kind: "link" },
  ],
  paragraphs: ["DataFlow orchestrates asynchronous ETL pipelines with configurable retry semantics.", "Enterprise plan starts at $499 per month."],
  priceSignals: ["$499 per month"],
  proofSignals: ["Trusted by 4,000+ customers"],
  securitySignals: ["Privacy Policy"],
  urgencySignals: ["Limited time offer"],
  forms: 1,
  fields: 6,
  images: 3,
  videos: 0,
  imageAlts: 2,
  hasSignup: true,
  premiumTone: 0.8,
  jargonRatio: 0.7,
  avgSentenceWords: 22,
  longSentenceRatio: 0.3,
  wordCount: 620,
  textAll: "enterprise data pipelines pricing $499 per month privacy policy limited time",
  priceLevel: 0.75,
  manual: false,
  extractionQuality: "full",
};

const friendlyProfile = {
  ...richProfile,
  title: "PhotoVault — Free Photo Backup",
  metaDescription: "Free, private photo backup. No credit card required.",
  ctas: [{ label: "Try free", kind: "button" }, { label: "See how it works", kind: "link" }],
  priceSignals: ["free", "no credit card"],
  proofSignals: ["Trusted by 2,00,000 users", "4.8 stars from 12,000 reviews"],
  urgencySignals: [],
  forms: 0,
  fields: 0,
  hasSignup: false,
  premiumTone: 0,
  jargonRatio: 0.1,
  avgSentenceWords: 11,
  longSentenceRatio: 0.02,
  wordCount: 180,
  textAll: "free photo backup private no credit card required trusted by users reviews stars simple easy",
  priceLevel: 0.1,
};

// ---- population -----------------------------------------------------------
test("population: builds 100 agents by default with full profiles", () => {
  const agents = buildPopulation("seed-a", 100);
  assert.equal(agents.length, 100);
  for (const a of agents) {
    assert.ok(a.id && a.name && a.occupation);
    assert.ok(a.stratification.class && a.stratification.education && a.stratification.digitalAccess && a.stratification.location);
    assert.ok(NEED_KEYS.every((k) => a.needs[k] >= 0 && a.needs[k] <= 100));
    for (const v of Object.values(a.traits)) assert.ok(v >= 0 && v <= 100);
    assert.ok(LENSES.some((l) => l.id === a.lens), "primary lens valid");
    assert.ok(LENSES.some((l) => l.id === a.secondaryLens), "secondary lens valid");
    assert.notEqual(a.lens, a.secondaryLens);
    assert.ok(a.attentionBudget >= 2 && a.attentionBudget <= 10);
    assert.ok(a.pains.length >= 2);
  }
});

test("population: deterministic for the same seed", () => {
  const a = buildPopulation("seed-x", 50);
  const b = buildPopulation("seed-x", 50);
  assert.deepEqual(a.map((x) => [x.name, x.traits, x.needs, x.lens]), b.map((x) => [x.name, x.traits, x.needs, x.lens]));
});

test("population: all 10 cohorts are represented and cover the brief's audiences", () => {
  const agents = buildPopulation("seed-b", 100);
  const present = new Set(agents.map((a) => a.cohortId));
  assert.equal(present.size, COHORTS.length);
  for (const required of ["students", "seniors", "low-literacy", "herd", "first-timers"]) {
    assert.ok(present.has(required), `cohort ${required} present`);
  }
});

test("population: sizes scale with requested total", () => {
  const agents = buildPopulation("seed-c", 200);
  assert.equal(agents.length, 200);
});

// ---- signals --------------------------------------------------------------
test("signals: computed within 0-100 and react to page properties", () => {
  const s = pageSignals(richProfile);
  for (const k of ["textLoad", "complexity", "sensitivity", "socialProof", "visualRichness", "effortDemand", "priceVisibility", "choiceOffered", "trustCues", "urgency", "clarity"]) {
    assert.ok(s[k] >= 0 && s[k] <= 100, `${k} in range: ${s[k]}`);
  }
  assert.ok(s.complexity > 40, "jargon-heavy page is complex");
  assert.ok(s.urgency > 0, "urgency detected");

  const friendly = pageSignals(friendlyProfile);
  assert.ok(friendly.urgency === 0, "no dark patterns on friendly page");
  assert.ok(friendly.socialProof > s.socialProof, "friendly page has more proof");
  assert.ok(friendly.complexity < s.complexity, "friendly page simpler");
});

// ---- simulation -----------------------------------------------------------
const RICH_SEED = "https://test.example/product|DataFlow — Enterprise Data Platform";

test("simulation: 100 agents produce complete, deterministic dossiers", () => {
  const agents = buildPopulation(RICH_SEED, 100);
  const { results, aggregates } = runSimulation(agents, richProfile, pageSignals(richProfile), RICH_SEED);

  assert.equal(results.length, 100);
  for (const r of results) {
    assert.ok(r.diary && r.diary.length >= 60, "diary exists");
    assert.ok(CLUSTER_IDS.includes(r.meaningCluster), "cluster valid");
    assert.ok(r.meaning && r.firstImpression && r.wordOfMouth);
    assert.ok(r.sdt.autonomy >= 0 && r.sdt.autonomy <= 100);
    assert.ok(r.attention.saw.length <= r.attention.budget, "bounded attention respected");
    assert.ok(r.frictionPoints.length >= 1, "at least one friction (or baseline anxiety)");
    for (const f of r.frictionPoints) assert.ok(f.type && f.note);
    assert.ok(["adopter", "curious", "skeptic", "balked", "gave-up"].includes(r.outcome));
  }

  const run2 = runSimulation(agents, richProfile, pageSignals(richProfile), RICH_SEED);
  assert.ok(results.every((r, i) => r.diary === run2.results[i].diary && r.meaningCluster === run2.results[i].meaningCluster));
  assert.equal(Object.keys(aggregates.cohorts).length, COHORTS.length);
  assert.equal(aggregates.funnel[0].count, 100);
});

test("simulation: bounded attention produces misreadings from attention gaps", () => {
  const agents = buildPopulation(RICH_SEED, 100);
  const { results } = runSimulation(agents, richProfile, pageSignals(richProfile), RICH_SEED);
  const misreadCount = results.filter((r) => r.misreadings.length >= 1).length;
  assert.ok(misreadCount > 60, `most agents misread something (got ${misreadCount})`);
});

test("simulation: friendly page outperforms enterprise page across the population", () => {
  const agents = buildPopulation(RICH_SEED, 100);
  const rich = aggregate(runSimulation(agents, richProfile, pageSignals(richProfile), RICH_SEED).results, agents);
  const friendly = aggregate(runSimulation(agents, friendlyProfile, pageSignals(friendlyProfile), "friendly-seed").results, agents);
  assert.ok(friendly.overall.trust > rich.overall.trust, `friendly trust ${friendly.overall.trust} > enterprise ${rich.overall.trust}`);
  assert.ok(friendly.overall.adoptionIntent > rich.overall.adoptionIntent, `friendly intent ${friendly.overall.adoptionIntent} > enterprise ${rich.overall.adoptionIntent}`);
  assert.ok(friendly.overall.relatedness > rich.overall.relatedness, "friendly page feels more inclusive");
});

test("simulation: low-literacy agents suffer text-wall friction on a dense page", () => {
  const agents = buildPopulation(RICH_SEED, 100);
  const { results } = runSimulation(agents, richProfile, pageSignals(richProfile), RICH_SEED);
  const lowLit = results.filter((_, i) => agents[i].cohortId === "low-literacy");
  const withTextWall = lowLit.filter((r) => r.frictionPoints.some((f) => ["text-wall", "confusion", "no-visual-handhold", "jargon-wall", "first-use-anxiety"].includes(f.type)));
  assert.ok(withTextWall.length >= lowLit.length * 0.5, `text barriers hit most low-literacy agents (${withTextWall.length}/${lowLit.length})`);
});

test("simulation: herd cohort reacts to missing social proof", () => {
  const agents = buildPopulation(RICH_SEED, 100);
  const signals = pageSignals({ ...richProfile, proofSignals: [], textAll: richProfile.textAll.replace("trusted by", "") });
  const { results } = runSimulation(agents, richProfile, signals, "no-proof-seed");
  const herdNoProof = results.filter((_, i) => agents[i].cohortId === "herd" && !results[i].attention.sawProof);
  for (const r of herdNoProof) {
    assert.ok(r.frictionPoints.some((f) => f.type === "no-social-proof"), "herd agents without proof flag it");
  }
});

// ---- clusters -------------------------------------------------------------
test("clusters: taxonomy has 10 meanings and rule engine covers edge cases", () => {
  assert.equal(CLUSTER_TAXONOMY.length, 10);

  const wall = assignCluster(
    { traits: { socialInfluence: 50, priceSensitivity: 50 } },
    { scores: { comprehension: 15, trust: 30, adoptionIntent: 10, friction: 80, autonomy: 10, competence: 15, relatedness: 20 }, needsSatisfaction: { existential: 20, material: 20, social: 20, emotional: 20, experience: 20 }, sawPricing: false, sawProof: false, sawUrgency: false, sawJargon: true, sawPrivacy: false, problemFit: 0, priceFit: 0.2, signals: { premium: 50 } }
  );
  assert.equal(wall, "invisible-wall");

  const helper = assignCluster(
    { traits: { socialInfluence: 30, priceSensitivity: 40 } },
    { scores: { comprehension: 70, trust: 68, adoptionIntent: 72, friction: 30, autonomy: 60, competence: 66, relatedness: 60 }, needsSatisfaction: { existential: 70, material: 60, social: 50, emotional: 60, experience: 70 }, sawPricing: true, sawProof: true, sawUrgency: false, sawJargon: false, sawPrivacy: true, problemFit: 0.8, priceFit: 0.7, signals: { premium: 10 } }
  );
  assert.equal(helper, "trusted-helper");

  const tribal = assignCluster(
    { traits: { socialInfluence: 90, priceSensitivity: 50 } },
    { scores: { comprehension: 60, trust: 60, adoptionIntent: 60, friction: 40, autonomy: 55, competence: 60, relatedness: 62 }, needsSatisfaction: { existential: 60, material: 55, social: 70, emotional: 60, experience: 60 }, sawPricing: true, sawProof: true, sawUrgency: false, sawJargon: false, sawPrivacy: true, problemFit: 0.3, priceFit: 0.5, signals: { premium: 20 } }
  );
  assert.equal(tribal, "tribe-ground");
});

// ---- insights & report ----------------------------------------------------
test("insights: generates researcher-readable findings grounded in aggregates", () => {
  const agents = buildPopulation(RICH_SEED, 100);
  const { results, aggregates } = runSimulation(agents, richProfile, pageSignals(richProfile), RICH_SEED);
  const insights = generateInsights(richProfile, pageSignals(richProfile), aggregates);
  assert.ok(insights.length >= 6);
  const tags = new Set(insights.map((i) => i.tag));
  for (const expected of ["Exclusion", "Funnel", "Friction", "SDT", "Meaning", "Bounded rationality"]) {
    assert.ok(tags.has(expected), `insight tag ${expected} present`);
  }

  const report = buildReport(richProfile, pageSignals(richProfile), aggregates, results, agents, insights);
  assert.ok(report.includes("# ConsumerLens"));
  assert.ok(report.includes("Self-Determination Theory by cohort"));
  assert.ok(report.includes("Meaning clusters"));
  assert.ok(report.includes("agent dossiers"));
  assert.ok(report.length > 4000);
});

// ---- llm helpers ----------------------------------------------------------
test("llm helpers: tolerant JSON extraction, config validation, synthesis normalisation", () => {
  assert.deepEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(extractJson('Sure! {"a":1} hope that helps'), { a: 1 });
  assert.throws(() => extractJson("no json here"));

  assert.equal(validateLlmConfig({ apiKey: "", baseUrl: "https://x.com", model: "m" }), "API key is required");
  assert.equal(validateLlmConfig({ apiKey: "k", baseUrl: "http://x.com", model: "m" }), "Base URL must be a https:// address");
  assert.equal(validateLlmConfig({ apiKey: "k", baseUrl: "https://x.com", model: "" }), "Model name is required");
  assert.equal(validateLlmConfig({ apiKey: "k", baseUrl: "https://x.com", model: "m" }), null);

  const norm = normaliseSynthesis({
    collectiveFindings: ["a", "", "b"],
    compositeStories: [{ name: "N", persona: "P", body: "story body" }, null, { name: "x", body: "" }],
  });
  assert.equal(norm.findings.length, 2);
  assert.equal(norm.stories.length, 1);
});

// ---- rng sanity -----------------------------------------------------------
test("rng: mulberry32 stream is stable", () => {
  const a = makeRng("stable");
  const b = makeRng("stable");
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
});

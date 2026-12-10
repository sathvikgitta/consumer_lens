// Bounded-rationality simulation core.
//
// Each agent does NOT see the whole page. Their lens weights which page
// elements attract their attention, their patience/tech traits decide how many
// elements they take in (attention budget), and they form every judgment from
// that subset alone. Misreadings are not bugs — they are the whole point.
//
// Scores follow Self-Determination Theory (autonomy, competence, relatedness)
// alongside the PersonaLens scores (comprehension, trust, adoption intent,
// friction) and the five need satisfactions.

import { CLASSES, NEED_KEYS } from "./cohorts.js";
import { buildNarrative } from "./narratives.js";

// ------------------------------------------------------------ attention model
// Lens → which element kinds draw the eye (weights).
const LENS_WEIGHTS = {
  visual:        { title: 2.5, heading: 3, media: 4.5, cta: 1,   price: 0.8, proof: 1,   paragraph: 0.4, form: 0.5, nav: 1 },
  functional:    { title: 1.5, heading: 3, media: 1,   cta: 4,   price: 1,   proof: 1,   paragraph: 1.6, form: 3,   nav: 2 },
  socialSignaling:{ title: 2.5, heading: 2, media: 2.5, cta: 1,   price: 0.6, proof: 1.2, paragraph: 2.2, form: 0.5, nav: 0.5 },
  problemSolving:{ title: 2,   heading: 3.5, media: 1,  cta: 1.5, price: 1.5, proof: 1,   paragraph: 2.6, form: 1,   nav: 1 },
  price:         { title: 1,   heading: 1.5, media: 0.8, cta: 2,   price: 5,   proof: 1.2, paragraph: 1.6, form: 1,   nav: 1 },
  trust:         { title: 1.5, heading: 1.5, media: 0.8, cta: 2,   price: 1,   proof: 2,   paragraph: 1.6, form: 2.2, nav: 1.5 },
  effort:        { title: 1,   heading: 2,   media: 0.8, cta: 3,   price: 1,   proof: 0.8, paragraph: 1,   form: 4,   nav: 1.5 },
  socialProof:   { title: 1,   heading: 1,   media: 1,   cta: 1.5, price: 1,   proof: 5,   paragraph: 1.2, form: 0.8, nav: 1 },
};

function buildElements(profile, signals) {
  const els = [];
  if (profile.title) els.push({ kind: "title", text: profile.title });
  if (profile.metaDescription) els.push({ kind: "meta", text: profile.metaDescription });
  for (const h of profile.headings) els.push({ kind: "heading", text: h.text });
  for (const c of profile.ctas) els.push({ kind: "cta", text: c.label });
  for (const s of profile.priceSignals.slice(0, 4)) els.push({ kind: "price", text: s });
  for (const s of profile.proofSignals.slice(0, 4)) els.push({ kind: "proof", text: s });
  for (const s of profile.securitySignals.slice(0, 3)) els.push({ kind: "privacy", text: s });
  for (const s of profile.urgencySignals.slice(0, 2)) els.push({ kind: "urgency", text: s });
  for (const par of profile.paragraphs) els.push({ kind: "paragraph", text: par.slice(0, 180) });
  if (profile.forms > 0) els.push({ kind: "form", text: `${profile.forms} form${profile.forms > 1 ? "s" : ""} with ${profile.fields} input fields` });
  if (profile.images > 0) els.push({ kind: "media", text: `${profile.images} images${profile.videos ? ` and ${profile.videos} video player${profile.videos > 1 ? "s" : ""}` : ""}` });
  if (profile.navLabels.length) els.push({ kind: "nav", text: `menu: ${profile.navLabels.slice(0, 6).join(", ")}` });
  if (!els.length) els.push({ kind: "paragraph", text: "(almost nothing was visible on this page)" });
  return els;
}

function weightedSample(rng, elements, lens, secondary, budget) {
  const scored = elements.map((el) => {
    let w = LENS_WEIGHTS[lens]?.[el.kind] ?? 1;
    w += 0.35 * (LENS_WEIGHTS[secondary]?.[el.kind] ?? 1);
    // Long paragraphs cost attention; patient readers only read a few
    if (el.kind === "paragraph") w *= 0.6;
    return { el, key: w * (0.4 + rng() * 1.2) };
  });
  scored.sort((a, b) => b.key - a.key);
  return scored.slice(0, budget).map((s) => s.el);
}

function hasJargon(text) {
  return /\b(api|sdk|deploy|latency|token|endpoint|schema|cache|pipeline|encrypted|metadata|webhook|async|optimi[sz]e|integrat|dashboard|config)\b/i.test(text);
}

function painMatch(text, pains) {
  if (!text || !pains) return 0;
  const lower = String(text).toLowerCase();
  let hits = 0;
  const keywords = {
    "slow": /fast|quick|speed|instant|seconds|no wait|performance/i,
    "wifi": /fast|lightweight|works offline|quick/i,
    "subscription|afford|expensive|cannot afford": /free|no credit card|cheap|₹|price|plan/i,
    "wastes time|time": /quick|in seconds|one click|simple|2 minutes/i,
    "fonts|cluttered|wrong thing|scams|press": /simple|privacy|secure|safe|easy|big/i,
    "writing|forms|typing|showing them": /voice|video|image|picture|photo|icon|simple|easy/i,
    "left out|fomo|nobody": /join|community|popular|trusted|users|reviews|trending/i,
    "gestures|pop-ups|ads|wrong button|breaking": /simple|easy|guide|help|step|beginner/i,
    "clunky|signup walls|workflow": /integrat|import|connect|import|no signup|start free|workflow|api/i,
    "hidden charges|auto-renew|never use|paying": /free|no hidden|cancel anytime|transparent|pricing|refund/i,
    "parents|charge money|wrong thing": /simple|privacy|secure|cancel anytime|refund|family|easy/i,
    "data being sold|privacy policies|permissions": /privacy|encrypted|gdpr|we never|secure|data safe|local/i,
    "forever to load|heavy downloads|data pack": /fast|lightweight|low data|offline|instant|quick/i,
  };
  for (const pain of pains) {
    for (const [frag, rx] of Object.entries(keywords)) {
      if (lower.includes(frag.split("|")[0].split(" ")[0]) && rx.test(lower)) { hits++; break; }
    }
  }
  return Math.min(1, hits / Math.max(pains.length, 1));
}

// -------------------------------------------------------------- one agent run
export function runAgent(agent, profile, signals, rng) {
  const t = agent.traits;
  const lit = t.literacy / 100;
  const tech = t.techComfort / 100;
  const pat = t.patience / 100;
  const herd = t.socialInfluence / 100;
  const priceT = t.priceSensitivity / 100;
  const trustT = t.trustInNewApps / 100;
  const vis = t.visualReliance / 100;

  const s = {
    textLoad: signals.textLoad / 100,
    complexity: signals.complexity / 100,
    sensitivity: signals.sensitivity / 100,
    socialProof: signals.socialProof / 100,
    visualRichness: signals.visualRichness / 100,
    effortDemand: signals.effortDemand / 100,
    priceVisibility: signals.priceVisibility / 100,
    choiceOffered: signals.choiceOffered / 100,
    trustCues: signals.trustCues / 100,
    urgency: signals.urgency / 100,
    clarity: signals.clarity / 100,
    premium: signals.premiumTone / 100,
  };
  const priceLevel = signals.priceLevel; // -1 unknown, 0..1

  // 1. Bounded attention: what they actually saw
  const elements = buildElements(profile, signals);
  const seen = weightedSample(rng, elements, agent.lens, agent.secondaryLens, agent.attentionBudget);
  const seenText = seen.map((e) => e.text).join(" | ").slice(0, 1200);
  const kindsSeen = new Set(seen.map((e) => e.kind));
  const sawPricing = kindsSeen.has("price");
  const sawSignup = kindsSeen.has("form") || profile.hasSignup;
  const sawProof = kindsSeen.has("proof");
  const sawPrivacy = kindsSeen.has("privacy");
  const sawUrgency = kindsSeen.has("urgency");
  const sawMedia = kindsSeen.has("media");
  const sawJargon = hasJargon(seenText) || kindsSeen.has("form") && s.complexity > 0.5;
  const seenFraction = seen.length / elements.length;

  // Problem fit: did what they saw connect to a difficulty they actually have?
  const problemFit = painMatch(seenText, agent.pains);

  // 2. PersonaLens-style scores, computed from what they saw only
  const comprehension = clampScore(
    12 +
      40 * lit * (1 - 0.45 * s.textLoad * (1 - 0.3 * vis)) +
      28 * tech * (1 - 0.5 * s.complexity) +
      14 * vis * (0.55 + 0.45 * s.visualRichness) +
      10 * s.clarity +
      8 * (seenFraction - 0.2) -
      12 * s.complexity * (1 - tech)
  );

  const friction = clampScore(
    10 +
      30 * (1 - tech) * (0.55 + 0.45 * s.effortDemand) +
      22 * (1 - lit) * s.textLoad * Math.max(0.4, seenFraction) +
      20 * s.effortDemand * (1 - pat) +
      14 * s.complexity * (1 - pat) +
      8 * (1 - vis) * (1 - s.visualRichness) * (1 - lit) -
      6 * s.clarity
  );

  const trust = clampScore(
    10 +
      42 * trustT +
      14 * s.trustCues * (sawPrivacy ? 1 : 0.55) +
      18 * s.socialProof * (0.4 + 0.6 * herd) * (sawProof ? 1 : 0.45) +
      8 * lit -
      18 * s.sensitivity * (1 - trustT) -
      12 * (sawUrgency ? 1 : 0) * (0.5 + 0.5 * (1 - trustT)) -
      (sawJargon && tech < 0.4 ? 6 : 0)
  );

  // 3. Self-Determination Theory scores
  const classConfidence = CLASSES.find((c) => c.id === agent.stratification.class)?.confidence ?? 0.5;
  const priceFit = sawPricing
    ? priceLevel >= 0
      ? clamp01(1 - priceLevel * (0.5 + priceT * 0.8))
      : 0.45 - priceT * 0.3
    : clamp01(0.5 - priceT * 0.45);
  const exclusionPenalty = clamp01(s.complexity * 0.55 * (1 - lit) + s.premium * 0.6 * (1 - classConfidence) + (sawJargon && tech < 0.5 ? 0.15 : 0));

  const autonomy = clampScore(
    20 +
      40 * s.choiceOffered * (kindsSeen.has("cta") ? 1 : 0.6) +
      18 * lit +
      14 * s.clarity +
      8 * tech +
      6 * (sawPrivacy ? 1 : 0) -
      25 * (sawUrgency ? 1 : s.urgency * 0.5) -
      18 * s.sensitivity * (1 - trustT) -
      10 * (1 - pat) * s.effortDemand
  );

  const competence = clampScore(
    12 +
      0.38 * (100 - friction) +
      0.32 * comprehension +
      10 * tech * (0.5 + 0.5 * s.clarity) -
      10 * (1 - pat) * s.effortDemand +
      6 * problemFit
  );

  const relatedness = clampScore(
    18 +
      22 * s.socialProof * (sawProof ? 1 : 0.5) * (0.4 + 0.6 * herd) +
      16 * (1 - s.complexity) * (0.5 + 0.5 * lit) +
      20 * priceFit * (0.5 + 0.5 * (1 - classConfidence)) +
      10 * (1 - exclusionPenalty) -
      22 * exclusionPenalty * 2 +
      8 * problemFit
  );

  // 4. Need satisfactions (0-100): how much of each need the seen page fed
  const needsSatisfaction = {
    existential: clampScore(0.6 * trust + 22 * s.trustCues - (sawUrgency ? 12 : 0) + 8 * (sawPrivacy ? 1 : 0)),
    material: clampScore(15 + 55 * priceFit + 0.25 * comprehension - (sawPricing ? 0 : 15 * priceT)),
    social: clampScore(
      10 + 38 * s.socialProof * (sawProof ? 1 : 0.4) +
        25 * s.premium * (0.4 + 0.6 * classConfidence) * (agent.needs.social / 100) +
        15 * herd * (0.3 + 0.7 * s.socialProof)
    ),
    emotional: clampScore(15 + 32 * s.clarity + 18 * (1 - (sawUrgency ? 1 : s.urgency * 0.6)) + 15 * (1 - friction / 100) + 12 * s.visualRichness * vis),
    experience: clampScore(10 + 35 * (100 - friction) / 100 + 18 * comprehension / 100 + 20 * s.visualRichness * (0.4 + 0.6 * vis) + 12 * (1 - s.effortDemand)),
  };

  // 5. Adoption intent
  const pricePull = priceT * (sawPricing ? (priceLevel >= 0 ? priceLevel * 34 : 18) : 12);
  const herdPull = herd * s.socialProof * (sawProof ? 20 : 4);
  const adoptionIntent = clampScore(
    8 +
      0.3 * comprehension +
      0.2 * trust +
      0.18 * relatedness +
      0.14 * needsSatisfaction.experience -
      0.1 * friction -
      pricePull +
      herdPull +
      6 * problemFit
  );

  // 6. Outcome tag
  let outcome;
  if (comprehension < 28 || friction > 72) outcome = "gave-up";
  else if (adoptionIntent < 35) outcome = "balked";
  else if (trust < 45 && adoptionIntent < 60) outcome = "skeptic";
  else if (adoptionIntent >= 70 && trust >= 50) outcome = "adopter";
  else outcome = "curious";

  // 7. Friction points (traceable trait × page collisions)
  const frictionPoints = collectFrictions(agent, { sawSignup, sawPricing, sawProof, sawUrgency, sawJargon, sawMedia, s, priceLevel, problemFit, comprehension });

  // 8. Narrative (meaning-making)
  const narrative = buildNarrative(agent, profile, {
    seen,
    seenText,
    kindsSeen,
    sawPricing,
    sawSignup,
    sawProof,
    sawPrivacy,
    sawUrgency,
    sawJargon,
    sawMedia,
    problemFit,
    priceFit,
    signals: s,
    scores: { comprehension, trust, friction, adoptionIntent, autonomy, competence, relatedness, needsSatisfaction },
    outcome,
    frictionPoints,
  }, rng);

  return {
    agentId: agent.id,
    scores: { comprehension, trust, friction, adoptionIntent },
    sdt: { autonomy, competence, relatedness },
    needs: needsSatisfaction,
    outcome,
    meaningCluster: narrative.meaningCluster,
    attention: {
      budget: agent.attentionBudget,
      saw: seen.map((e) => ({ kind: e.kind, text: e.text.slice(0, 120) })),
      sawPricing, sawSignup, sawProof, sawPrivacy, sawUrgency, sawJargon, sawMedia,
      problemFit,
    },
    frictionPoints,
    ...narrative,
  };
}

function clamp01(n) {
  return Math.max(0, Math.min(1, n));
}

function clampScore(n) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

// --------------------------------------------------- friction point detection
function collectFrictions(agent, ctx) {
  const out = [];
  const t = agent.traits;
  const lit = t.literacy / 100;
  const tech = t.techComfort / 100;
  const pat = t.patience / 100;
  const herd = t.socialInfluence / 100;
  const priceT = t.priceSensitivity / 100;
  const trustT = t.trustInNewApps / 100;
  const vis = t.visualReliance / 100;
  const { sawSignup, sawPricing, sawProof, sawUrgency, sawJargon, sawMedia, s, priceLevel, comprehension } = ctx;
  const push = (type, note) => out.push({ type, note, severity: 0 });
  const sev = (n) => n;

  if (lit < 0.4 && s.textLoad > 0.45)
    push("text-wall", `Page asks for ${Math.round(s.textLoad * 100)}%-of-first-glance reading; their reading comfort is ${t.literacy}/100`);

  if (tech < 0.3 && s.effortDemand > 0.45)
    push("effort-wall", `Forms/signup steps demand more app skill than their tech comfort (${t.techComfort}/100)`);

  if (trustT < 0.35 && (s.sensitivity > 0.4 || sawSignup))
    push("data-fear", "Page asks for an account or personal data before any trust has been earned");

  if (herd > 0.65 && (!sawProof || s.socialProof < 0.25))
    push("no-social-proof", "Nothing they saw shows that other people already use and like this");

  if (priceT > 0.75 && !sawPricing)
    push("pricing-opaque", "Price-sensitive but no pricing information appeared in what they read");

  if (priceT > 0.6 && sawPricing && priceLevel >= 0.6)
    push("cost-hesitation", "Visible pricing sits well above what their budget reflex accepts");

  if (pat < 0.45 && s.effortDemand > 0.5)
    push("abandonment", "Effort demanded exceeds their patience budget");

  if (vis > 0.7 && s.visualRichness < 0.3)
    push("no-visual-handhold", "They look for pictures and color cues but found mostly text");

  if (sawJargon && tech < 0.5)
    push("jargon-wall", "Technical vocabulary appeared in what they read; it reads as a foreign language");

  if (sawUrgency && trustT < 0.5)
    push("urgency-pressure", "Pressure-selling language triggers their scam radar");

  if (comprehension < 40)
    push("confusion", `Comprehension landed at ${comprehension}/100 — the mental model did not form`);

  if (!out.length)
    push("first-use-anxiety", "Nothing specific went wrong, but first contact with a new product is unfamiliar territory");

  // severity: rank roughly by count order, front-load heavier ones
  const weights = { "text-wall": 3, "effort-wall": 3, "data-fear": 3, "confusion": 3, "no-social-proof": 2, "pricing-opaque": 2, "cost-hesitation": 2, "jargon-wall": 2, "urgency-pressure": 2, "abandonment": 2, "no-visual-handhold": 2, "first-use-anxiety": 1 };
  return out.slice(0, 4).map((f, i) => ({ ...f, severity: sev((weights[f.type] || 1) - i * 0.5) }));
}

// ------------------------------------------------------------------ aggregate
export function runSimulation(agents, profile, signals, seedBase) {
  const results = agents.map((agent, i) => {
    const rng = makeRng(`${seedBase}|${agent.id}|${agent.lens}`);
    return runAgent(agent, profile, signals, rng);
  });
  return { results, aggregates: aggregate(results, agents) };
}

export function aggregate(results, agents) {
  const avgOf = (arr, get) => Math.round(arr.reduce((s, r) => s + get(r), 0) / arr.length);

  // join agent metadata
  const joined = results.map((r, i) => ({ ...r, agent: agents[i] }));

  const groupBy = (keyFn) => {
    const map = new Map();
    for (const r of joined) {
      const key = keyFn(r);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    }
    return map;
  };
  const summarize = (arr) => ({
    n: arr.length,
    comprehension: avgOf(arr, (r) => r.scores.comprehension),
    trust: avgOf(arr, (r) => r.scores.trust),
    friction: avgOf(arr, (r) => r.scores.friction),
    adoptionIntent: avgOf(arr, (r) => r.scores.adoptionIntent),
    autonomy: avgOf(arr, (r) => r.sdt.autonomy),
    competence: avgOf(arr, (r) => r.sdt.competence),
    relatedness: avgOf(arr, (r) => r.sdt.relatedness),
    needs: Object.fromEntries(NEED_KEYS.map((k) => [k, avgOf(arr, (r) => r.needs[k])])),
    adopters: arr.filter((r) => r.outcome === "adopter").length,
    gaveUp: arr.filter((r) => r.outcome === "gave-up").length,
  });

  const cohorts = Object.fromEntries([...groupBy((r) => r.agent.cohortId)].map(([k, arr]) => [k, summarize(arr)]));
  const lenses = Object.fromEntries([...groupBy((r) => r.agent.lens)].map(([k, arr]) => [k, summarize(arr)]));
  const classes = Object.fromEntries([...groupBy((r) => r.agent.stratification.class)].map(([k, arr]) => [k, summarize(arr)]));
  const outcomes = Object.fromEntries([...groupBy((r) => r.outcome)].map(([k, arr]) => [k, arr.length]));

  // meaning clusters
  const clustersMap = groupBy((r) => r.meaningCluster);
  const clusters = [...clustersMap.entries()]
    .map(([id, arr]) => ({
      id,
      count: arr.length,
      share: Math.round((arr.length / joined.length) * 100),
      sampleQuote: arr[Math.floor(arr.length / 2)]?.meaning || arr[0]?.meaning || "",
      sampleAgent: `${arr[Math.floor(arr.length / 2)]?.agent?.name || ""} (${arr[Math.floor(arr.length / 2)]?.agent?.cohortLabel || ""})`,
    }))
    .sort((a, b) => b.count - a.count);

  // funnel
  const n = joined.length;
  const funnel = [
    { stage: "Saw the page", count: n, pct: 100 },
    { stage: "Understood it", count: joined.filter((r) => r.scores.comprehension >= 50).length },
    { stage: "Trusted it", count: joined.filter((r) => r.scores.trust >= 50).length },
    { stage: "Wanted it", count: joined.filter((r) => r.scores.adoptionIntent >= 55).length },
    { stage: "Would tell others", count: joined.filter((r) => r.scores.adoptionIntent >= 60 && ["adopter", "curious"].includes(r.outcome)).length },
  ];
  for (const f of funnel) f.pct = Math.round((f.count / n) * 100);

  // frictions
  const fricMap = new Map();
  for (const r of joined) {
    for (const f of r.frictionPoints) {
      if (!fricMap.has(f.type)) fricMap.set(f.type, { type: f.type, count: 0, cohorts: new Set(), note: f.note });
      const e = fricMap.get(f.type);
      e.count++;
      e.cohorts.add(r.agent.cohortLabel);
    }
  }
  const topFrictions = [...fricMap.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((f) => ({ ...f, cohorts: [...f.cohorts].slice(0, 4), pct: Math.round((f.count / n) * 100) }));

  // overall
  const overall = summarize(joined);

  // attention stats
  const neverSawPricing = joined.filter((r) => !r.attention.sawPricing).length;
  const neverSawProof = joined.filter((r) => !r.attention.sawProof).length;
  const avgBudget = Math.round((joined.reduce((s, r) => s + r.attention.budget, 0) / n) * 10) / 10;

  return { overall, cohorts, lenses, classes, outcomes, clusters, funnel, topFrictions, neverSawPricing, neverSawProof, avgBudget, population: n };
}

// ------------------------------------------------------------------- rng util
function hashString(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}

export function makeRng(seedStr) {
  let a = hashString(String(seedStr));
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

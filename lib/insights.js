// Insight generation: reads the aggregate over 100 agents and produces the
// findings a researcher would actually write down. Deterministic, offline.

import { COHORTS, CLASSES, LENSES } from "./cohorts.js";
import { CLUSTER_TAXONOMY, POSITIVE_CLUSTERS } from "./clusters.js";

const FRICTION_LABELS = {
  "text-wall": "Reading load exceeds comfort",
  "effort-wall": "Forms and steps exceed skill",
  "data-fear": "Data request before trust",
  "no-social-proof": "No visible social proof",
  "pricing-opaque": "Pricing invisible in first glance",
  "cost-hesitation": "Price above budget reflex",
  "abandonment": "Effort exceeds patience",
  "no-visual-handhold": "No visual handhold for visual thinkers",
  "jargon-wall": "Jargon reads as a foreign language",
  "urgency-pressure": "Pressure-selling triggers scam radar",
  confusion: "Mental model never formed",
  "first-use-anxiety": "General first-use anxiety",
};

export function generateInsights(profile, signals, agg) {
  const insights = [];
  const push = (tag, text) => insights.push({ tag, text });

  // 1. Exclusion gap: best vs worst cohort on adoption intent
  const cohortEntries = Object.entries(agg.cohorts).map(([id, s]) => ({
    id,
    label: COHORTS.find((c) => c.id === id)?.label || id,
    ...s,
  })).filter((c) => c.n >= 4);
  if (cohortEntries.length >= 2) {
    const sorted = [...cohortEntries].sort((a, b) => b.adoptionIntent - a.adoptionIntent);
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];
    push(
      "Exclusion",
      `${worst.label} land at ${worst.adoptionIntent}/100 adoption intent versus ${best.adoptionIntent} for ${best.label} — a ${best.adoptionIntent - worst.adoptionIntent}-point gap. ${worst.gaveUp > 0 ? `${worst.gaveUp} of ${worst.n} ${worst.label.toLowerCase()} gave up outright. ` : ""}The page is not failing equally; it is failing specifically.`
    );
  }

  // 2. Funnel: biggest drop-off
  let drop = { from: null, delta: 0 };
  for (let i = 1; i < agg.funnel.length; i++) {
    const d = agg.funnel[i - 1].pct - agg.funnel[i].pct;
    if (d > drop.delta) drop = { from: agg.funnel[i - 1].stage, to: agg.funnel[i].stage, delta: d, at: agg.funnel[i] };
  }
  if (drop.from) {
    push(
      "Funnel",
      `The largest leak is from "${drop.from}" to "${drop.to}" (${drop.delta} points). Only ${drop.at.pct}% of agents reach "${drop.to}".`
    );
  }

  // 3. Top friction
  if (agg.topFrictions.length) {
    const f = agg.topFrictions[0];
    push(
      "Friction",
      `${FRICTION_LABELS[f.type] || f.type} affects ${f.pct}% of the population (${f.count} agents), concentrated in ${f.cohorts.join(", ")}.`
    );
  }

  // 4. SDT gap: the dimension with the widest spread across cohorts
  const dims = ["autonomy", "competence", "relatedness"];
  let sdtGap = { dim: null, spread: 0 };
  for (const dim of dims) {
    const vals = cohortEntries.map((c) => c[dim]);
    if (vals.length < 2) continue;
    const spread = Math.max(...vals) - Math.min(...vals);
    if (spread > sdtGap.spread) sdtGap = { dim, spread, max: Math.max(...vals), min: Math.min(...vals) };
  }
  if (sdtGap.dim) {
    const dimLabels = { autonomy: "Autonomy (feeling in control)", competence: "Competence (feeling capable)", relatedness: "Relatedness (feeling it is for people like me)" };
    push(
      "SDT",
      `${dimLabels[sdtGap.dim]} is the most unequal psychological need: cohort means run from ${sdtGap.min} to ${sdtGap.max} (a ${sdtGap.spread}-point spread). Self-determination theory says motivation collapses when any of the three is starved — the starved cohorts are being starved here.`
    );
  }

  // 5. Pricing invisibility
  if (signals.priceVisibility === 0 || agg.neverSawPricing > agg.population * 0.4) {
    push(
      "Pricing",
      `${agg.neverSawPricing} of ${agg.population} agents never saw any pricing information in what they read${signals.priceVisibility === 0 ? " — because the page itself displays none" : ""}. Price-sensitive agents fill that gap with fear, not generosity.`
    );
  }

  // 6. Herd finding
  const herdCohort = agg.cohorts["herd"];
  const herdMeta = COHORTS.find((c) => c.id === "herd");
  if (herdCohort && herdMeta) {
    const proofPenalty = agg.neverSawProof;
    push(
      "Herd",
      proofPenalty > agg.population * 0.25
        ? `${proofPenalty} agents never encountered social proof. For herd-driven consumers (intent ${herdCohort.adoptionIntent}/100) the crowd IS the product — without visible reviews, counters or testimonials, their reason to adopt does not exist.`
        : `Herd-driven consumers react to the visible proof signals (intent ${herdCohort.adoptionIntent}/100): the page feeds their crowd-checking behaviour.`
    );
  }

  // 7. Dark patterns
  if (signals.urgency > 0) {
    const skepticAgg = agg.outcomes["skeptic"] || 0;
    push(
      "Dark patterns",
      `The page carries urgency/pressure language, and it shows: ${skepticAgg} agents ended as skeptics. Pressure converts the impatient and converts trust-sensitive users against you.`
    );
  }

  // 8. Meaning distribution headline
  const pos = agg.clusters.filter((c) => POSITIVE_CLUSTERS.includes(c.id)).reduce((s, c) => s + c.count, 0);
  const neg = agg.clusters.filter((c) => !POSITIVE_CLUSTERS.includes(c.id)).reduce((s, c) => s + c.count, 0);
  const topCluster = agg.clusters[0];
  if (topCluster) {
    const meta = CLUSTER_TAXONOMY.find((c) => c.id === topCluster.id);
    push(
      "Meaning",
      `The dominant meaning constructed is "${meta.label}" (${topCluster.share}% of agents): "${meta.essence}". Overall ${pos} agents built a positive meaning, ${neg} a negative or excluding one.`
    );
  }

  // 9. Bounded attention note
  push(
    "Bounded rationality",
    `On average agents took in ${agg.avgBudget} page elements before stopping. ${agg.neverSawPricing} never saw pricing, ${agg.neverSawProof} never saw proof of other users. What the page buries, most of this population never meets.`
  );

  return insights;
}

export function frictionLabel(type) {
  return FRICTION_LABELS[type] || type;
}

export function classLabel(id) {
  return CLASSES.find((c) => c.id === id)?.label || id;
}

export function lensLabel(id) {
  return LENSES.find((l) => l.id === id)?.label || id;
}

// Markdown report export.

import { COHORTS, LENSES } from "./cohorts.js";
import { CLUSTER_TAXONOMY } from "./clusters.js";
import { frictionLabel, classLabel, lensLabel } from "./insights.js";

export function buildReport(profile, signals, agg, results, agents, insights) {
  const L = [];
  const p = (s = "") => L.push(s);

  p(`# ConsumerLens — Population Meaning-Making Report`);
  p();
  p(`**Page:** ${profile.title || "(untitled)"}  `);
  p(`**URL:** ${profile.manual ? "(pasted text)" : profile.url}  `);
  p(`**Generated:** ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC  `);
  p(`**Population:** ${agg.population} agents across ${Object.keys(agg.cohorts).length} cohorts, 8 bounded-rationality lenses`);
  p();
  p(`## Method`);
  p();
  p(`Every agent is a bounded-rationality evaluator: they see only a slice of the page (average ${agg.avgBudget} elements), filtered by their dominant lens (${LENSES.slice(0, 4).map((l) => l.label).join(", ")}…). From that slice alone they form comprehension, trust and adoption intent, score their needs for self-determination (autonomy, competence, relatedness), and construct the meaning "what this IS for me". Misreadings are expected output, not noise.`);
  p();

  p(`## Headline signals of the page`);
  p();
  p(`| Signal | Value |`);
  p(`| --- | --- | |`);
  const sigRows = [
    ["Reading load", signals.textLoad],
    ["Complexity / jargon", signals.complexity],
    ["Data & money sensitivity", signals.sensitivity],
    ["Social proof present", signals.socialProof],
    ["Visual richness", signals.visualRichness],
    ["Effort demanded", signals.effortDemand],
    ["Pricing visibility", signals.priceVisibility],
    ["Choice offered", signals.choiceOffered],
    ["Trust cues", signals.trustCues],
    ["Urgency / dark patterns", signals.urgency],
    ["Clarity", signals.clarity],
  ];
  for (const [k, v] of sigRows) p(`| ${k} | ${v}/100 |`);
  p();

  p(`## Adoption funnel`);
  p();
  p(`| Stage | Count | % of population |`);
  p(`| --- | --- | --- |`);
  for (const f of agg.funnel) p(`| ${f.stage} | ${f.count} | ${f.pct}% |`);
  p();

  p(`## Self-Determination Theory by cohort`);
  p();
  p(`| Cohort | n | Autonomy | Competence | Relatedness | Intent |`);
  p(`| --- | --- | --- | --- | --- | --- |`);
  for (const c of COHORTS) {
    const s = agg.cohorts[c.id];
    if (!s) continue;
    p(`| ${c.label} | ${s.n} | ${s.autonomy} | ${s.competence} | ${s.relatedness} | ${s.adoptionIntent} |`);
  }
  p();

  p(`## Meaning clusters`);
  p();
  p(`| Meaning | Share | Representative voice |`);
  p(`| --- | --- | --- |`);
  for (const c of agg.clusters) {
    const meta = CLUSTER_TAXONOMY.find((x) => x.id === c.id);
    p(`| ${meta?.label || c.id} | ${c.share}% | "${c.sampleQuote}" — ${c.sampleAgent} |`);
  }
  p();

  p(`## Top frictions`);
  p();
  for (const f of agg.topFrictions) {
    p(`- **${frictionLabel(f.type)}** — ${f.pct}% of agents (${f.cohorts.join(", ")})`);
  }
  p();

  p(`## Insights`);
  p();
  for (const ins of insights) {
    p(`- **${ins.tag}.** ${ins.text}`);
  }
  p();

  p(`## Three agent dossiers (verbatim)`);
  p();
  const samples = pickDossiers(results, agents);
  for (const [r, a] of samples) {
    p(`### ${a.name} — ${a.age}, ${a.occupation} (${a.cohortLabel})`);
    p();
    p(`- Stratification: ${classLabel(a.stratification.class)}, ${a.stratification.education.replace(/-/g, " ")}, ${a.stratification.location}, digital access: ${a.stratification.digitalAccess.replace(/-/g, " ")}`);
    p(`- Lens: ${lensLabel(a.lens)} (+ ${lensLabel(a.secondaryLens)}); attention budget ${r.attention.budget} elements`);
    p(`- Saw ${r.attention.saw.length} elements, ${r.attention.sawPricing ? "including" : "NOT including"} pricing, ${r.attention.sawProof ? "including" : "NOT including"} social proof`);
    p(`- Scores: comprehension ${r.scores.comprehension}, trust ${r.scores.trust}, intent ${r.scores.adoptionIntent}, friction ${r.scores.friction}`);
    p(`- SDT: autonomy ${r.sdt.autonomy}, competence ${r.sdt.competence}, relatedness ${r.sdt.relatedness}`);
    p(`- Meaning: **${r.clusterLabel}** — "${r.meaning}"`);
    p();
    p(`> ${r.diary}`);
    p();
  }

  p(`---`);
  p();
  p(`_Simulated consumers, not real ones. Use ConsumerLens to sharpen questions for real user research, never to replace it._`);

  return L.join("\n");
}

function pickDossiers(results, agents) {
  const joined = results.map((r, i) => [r, agents[i]]);
  const out = [];
  // best adopter, median, worst gave-up
  const sorted = [...joined].sort((a, b) => b[0].scores.adoptionIntent - a[0].scores.adoptionIntent);
  out.push(sorted[Math.floor(sorted.length * 0.9)]);
  out.push(sorted[Math.floor(sorted.length * 0.5)]);
  out.push(sorted[0]);
  const seen = new Set();
  return out.filter(([r]) => {
    if (seen.has(r.agentId)) return false;
    seen.add(r.agentId);
    return true;
  });
}

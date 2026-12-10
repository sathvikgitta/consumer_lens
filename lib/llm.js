// Optional LLM engine (bring-your-own-key, called from the browser):
// instead of one call per agent (100 calls would be wasteful), the LLM does
// ONE "focus-group moderation" pass over the aggregate results: it sharpens
// the collective findings and writes three composite first-person stories.
// Works with any OpenAI-compatible /chat/completions endpoint.

import { COHORTS } from "./cohorts.js";
import { CLUSTER_TAXONOMY } from "./clusters.js";

export const PROVIDER_PRESETS = [
  { id: "openrouter", label: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", modelHint: "openai/gpt-4o-mini, anthropic/claude-haiku, …" },
  { id: "openai", label: "OpenAI", baseUrl: "https://api.openai.com/v1", modelHint: "gpt-4o-mini, gpt-4.1-mini, …" },
  { id: "groq", label: "Groq", baseUrl: "https://api.groq.com/openai/v1", modelHint: "llama-3.3-70b-versatile, …" },
  { id: "zai", label: "Z.ai (GLM)", baseUrl: "https://api.z.ai/api/paas/v4", modelHint: "glm-4.5-air, glm-4.5, …" },
  { id: "custom", label: "Custom (OpenAI-compatible)", baseUrl: "", modelHint: "any model your endpoint serves" },
];

export const DEFAULT_LLM_CONFIG = {
  provider: "openrouter",
  baseUrl: "https://openrouter.ai/api/v1",
  model: "",
  apiKey: "",
};

export function validateLlmConfig(config) {
  if (!config || !config.apiKey || !config.apiKey.trim()) return "API key is required";
  if (!config.baseUrl || !/^https:\/\/.+/.test(config.baseUrl.trim()))
    return "Base URL must be a https:// address";
  if (!config.model || !config.model.trim()) return "Model name is required";
  return null;
}

const SYNTHESIS_SCHEMA = `{
  "collectiveFindings": [ "5-7 findings a focus-group moderator would read aloud, each one sharp sentence" ],
  "compositeStories": [
    { "name": "plausible first name", "persona": "cohort label", "body": "first-person story, 120-200 words, what they saw, felt, and what the product became for them" },
    (exactly 3 stories: one convinced user, one excluded/alienated user, one skeptic)
  ]
}`;

export function buildSynthesisPrompt(profile, signals, agg, insights) {
  const cohortLines = Object.entries(agg.cohorts)
    .map(([id, s]) => {
      const c = COHORTS.find((x) => x.id === id);
      return `- ${c?.label || id} (n=${s.n}): comprehension ${s.comprehension}, trust ${s.trust}, intent ${s.adoptionIntent}, SDT autonomy/competence/relatedness = ${s.autonomy}/${s.competence}/${s.relatedness}`;
    })
    .join("\n");

  const clusterLines = agg.clusters
    .map((c) => {
      const meta = CLUSTER_TAXONOMY.find((x) => x.id === c.id);
      return `- ${meta?.label || c.id} (${c.share}%): "${c.sampleQuote}"`;
    })
    .join("\n");

  const insightLines = insights.map((i) => `- [${i.tag}] ${i.text}`).join("\n");

  const system = `You are an expert consumer-research focus-group moderator. A deterministic simulation ran ${agg.population} simulated consumers (students, old-age people, low-literacy users, herd-driven consumers, first-time smartphone users, professionals, deal-hunters, caregivers, skeptics, rural users) against one web page. Each agent saw only a bounded slice of the page (bounded rationality), scored Self-Determination Theory needs, and constructed a personal meaning. Your job: synthesize the population's collective meaning-making.

RULES:
- Ground every finding in the numbers given. Do not invent statistics.
- Findings must be sharp and actionable, not generic ("improve onboarding" is banned).
- Composite stories must be grounded in the cohort score profiles given; stay in character, plain language, no emojis.
- Respond with ONLY valid JSON matching exactly this schema:
${SYNTHESIS_SCHEMA}`;

  const user = `PAGE UNDER TEST
Title: ${profile.title}
Description: ${profile.metaDescription || "(none)"}
Signals (0-100): reading load ${signals.textLoad}, complexity ${signals.complexity}, sensitivity ${signals.sensitivity}, social proof ${signals.socialProof}, visual richness ${signals.visualRichness}, effort ${signals.effortDemand}, pricing visibility ${signals.priceVisibility}, choice ${signals.choiceOffered}, trust cues ${signals.trustCues}, urgency ${signals.urgency}, clarity ${signals.clarity}

COHORT SCORES
${cohortLines}

MEANING CLUSTERS
${clusterLines}

RESEARCHER INSIGHTS (deterministic)
${insightLines}

Funnel: ${agg.funnel.map((f) => `${f.stage} ${f.pct}%`).join(" → ")}
Top frictions: ${agg.topFrictions.map((f) => `${f.type} ${f.pct}%`).join(", ")}

Write the synthesis JSON now.`;

  return { system, user };
}

export function extractJson(text) {
  if (!text) throw new Error("Empty response");
  let t = String(text).trim();
  t = t.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("No JSON object found in response");
  return JSON.parse(t.slice(start, end + 1));
}

function strArr(v, n) {
  return Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()).slice(0, n) : [];
}

export function normaliseSynthesis(raw) {
  if (!raw || typeof raw !== "object") throw new Error("Result is not an object");
  const findings = strArr(raw.collectiveFindings, 8);
  const stories = Array.isArray(raw.compositeStories)
    ? raw.compositeStories
        .filter((s) => s && typeof s.body === "string" && s.body.trim())
        .slice(0, 4)
        .map((s) => ({
          name: String(s.name || "Participant").slice(0, 40),
          persona: String(s.persona || "").slice(0, 80),
          body: s.body.trim(),
        }))
    : [];
  if (!findings.length && !stories.length) throw new Error("Synthesis contained no usable content");
  return { findings, stories };
}

export async function synthesizeWithLlm(config, profile, signals, agg, insights, signal) {
  const err = validateLlmConfig(config);
  if (err) throw new Error(err);

  const { system, user } = buildSynthesisPrompt(profile, signals, agg, insights);
  const url = config.baseUrl.trim().replace(/\/+$/, "") + "/chat/completions";
  const res = await fetch(url, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey.trim()}`,
      ...(config.provider === "openrouter" ? { "X-Title": "ConsumerLens" } : {}),
    },
    body: JSON.stringify({
      model: config.model.trim(),
      temperature: 0.7,
      max_tokens: 2000,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      detail = body?.error?.message || JSON.stringify(body).slice(0, 200);
    } catch {
      detail = res.statusText;
    }
    throw new Error(`LLM API error ${res.status}: ${detail}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  return normaliseSynthesis(extractJson(text));
}

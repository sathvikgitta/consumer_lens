// Meaning clusters: the different "what this IS for me" stories people
// construct after (briefly) experiencing a product. This is the app's core
// vocabulary — not usability verdicts, but identity-level interpretations.

export const CLUSTER_TAXONOMY = [
  {
    id: "empowerment-tool",
    label: "Tool of empowerment",
    color: "#059669",
    polarity: "positive",
    essence: "It gives me a capability I did not have before, and I stay in control while using it",
    meaningTemplates: [
      "For me this is something that finally lets me do {capability} on my own",
      "For me this is a door that was locked before — now I can do {capability} without asking anyone",
    ],
  },
  {
    id: "trusted-helper",
    label: "Trusted helper",
    color: "#0284c7",
    polarity: "positive",
    essence: "It reliably solves the specific difficulty I came here for",
    meaningTemplates: [
      "For me this is the thing that solves {pain} — plain and simple",
      "For me this is a helper I can call when {pain} gets annoying",
    ],
  },
  {
    id: "daily-companion",
    label: "Daily companion",
    color: "#6366f1",
    polarity: "positive",
    essence: "It quietly fits into my routine and makes the day easier",
    meaningTemplates: [
      "For me this is something I would keep on my home screen and use without thinking",
      "For me this fits into my day the way a good tool should — I use it, it works, I move on",
    ],
  },
  {
    id: "status-object",
    label: "Status signal",
    color: "#a855f7",
    polarity: "neutral-positive",
    essence: "Using it says something about the kind of person I am or want to be",
    meaningTemplates: [
      "For me this is a thing people will notice — it says I am someone who moves with what is current",
      "For me this is partly about the product, mostly about what having it says about me",
    ],
  },
  {
    id: "tribe-ground",
    label: "Where my people are",
    color: "#db2777",
    polarity: "positive",
    essence: "Others like me are already here; joining means belonging",
    meaningTemplates: [
      "For me this is where people like me already are — being here means I am not left out",
      "For me this matters because my people are on it; alone, I would not have come",
    ],
  },
  {
    id: "gimmick-toy",
    label: "Clever but useless",
    color: "#f59e0b",
    polarity: "neutral-negative",
    essence: "It is interesting, but it does nothing my life actually needs",
    meaningTemplates: [
      "For me this is a clever toy — nice to look at, nothing I will come back for",
      "For me this solves a problem I do not have, so it means nothing yet",
    ],
  },
  {
    id: "gate-kept-garden",
    label: "Beautiful, but not for me",
    color: "#e11d48",
    polarity: "negative",
    essence: "It looks desirable, but the door is priced or designed for someone else",
    meaningTemplates: [
      "For me this is for people with more money or more schooling than me — I am looking at it from outside the gate",
      "For me this is something I would want if it were for people like me; as it stands, it is not",
    ],
  },
  {
    id: "suspicious-stall",
    label: "Something feels off",
    color: "#78716c",
    polarity: "negative",
    essence: "It presses too hard or asks too much; I do not trust where my data or money would go",
    meaningTemplates: [
      "For me this feels like one of those stalls that pressures you before you can look properly — I keep my wallet closed",
      "For me this is a risk first and a product second",
    ],
  },
  {
    id: "foreign-land",
    label: "A place not built for me",
    color: "#57534e",
    polarity: "negative",
    essence: "The language, the references, the flow — none of it assumes someone like me exists",
    meaningTemplates: [
      "For me this is a place made for other people; I walked in and nothing spoke to me",
      "For me this was made by and for a world I do not belong to",
    ],
  },
  {
    id: "invisible-wall",
    label: "A wall I could not enter",
    color: "#1c1917",
    polarity: "negative",
    essence: "I could not even get far enough to judge it — I stopped",
    meaningTemplates: [
      "For me this was a locked door — I stopped before I could even see what was behind it",
      "For me this never became anything at all; I gave up before it meant anything",
    ],
  },
];

export const CLUSTER_IDS = CLUSTER_TAXONOMY.map((c) => c.id);

export function clusterById(id) {
  return CLUSTER_TAXONOMY.find((c) => c.id === id) || CLUSTER_TAXONOMY[CLUSTER_TAXONOMY.length - 1];
}

export const CAPABILITY_FILLERS = [
  "things without waiting for help",
  "my own work",
  "what used to need someone else",
  "it myself, in my own time",
];

export const PAIN_FILLERS = [
  "what I came here for",
  "the thing that was wasting my time",
  "the difficulty I carry around",
];

/**
 * Assign a meaning cluster from the pattern of scores. Rules run in priority
 * order; the first match wins. `ctx` carries the agent and their results.
 */
export function assignCluster(agent, ctx) {
  const { scores, sawPricing, sawProof, sawUrgency, sawJargon, sawPrivacy, problemFit, priceFit, signals } = ctx;
  const { comprehension, trust, adoptionIntent, friction } = scores;
  const { autonomy, competence, relatedness } = scores;
  const { existential, material, social, emotional, experience } = ctx.needsSatisfaction;
  const herd = agent.traits.socialInfluence / 100;
  const socialNeed = (agent.needs?.social ?? 50) / 100;
  const priceT = agent.traits.priceSensitivity / 100;
  const premium = signals.premium || 0;

  // 1. Could not even get in
  if (comprehension < 25 && (friction > 62 || competence < 30)) return "invisible-wall";

  // 2. Nothing spoke to them
  if (comprehension < 42 && relatedness < 42) return "foreign-land";

  // 3. Trust failed
  if (trust < 38) return "suspicious-stall";

  // 4. Want it but the door is priced/locked for them
  if (comprehension >= 48 && adoptionIntent < 42 && ((priceT > 0.65 && (!sawPricing || priceFit < 0.4)) || premium > 40) && material < 45)
    return "gate-kept-garden";

  // 5. Clever but irrelevant to their life
  if (comprehension >= 48 && problemFit < 0.2 && material < 45 && experience < 55)
    return "gimmick-toy";

  // 6. It says something about me
  if (social >= 62 && socialNeed > 0.6 && relatedness >= 55) return "status-object";

  // 7. My people are here
  if (herd > 0.6 && sawProof && relatedness >= 55 && adoptionIntent >= 50) return "tribe-ground";

  // 8. Solves my difficulty
  if (problemFit >= 0.45 && trust >= 55 && comprehension >= 55) return "trusted-helper";

  // 9. Fits my routine
  if (experience >= 62 && material >= 55 && comprehension >= 58 && adoptionIntent >= 55) return "daily-companion";

  // 10. Gives me capability with autonomy intact
  if (competence >= 60 && autonomy >= 55 && relatedness >= 50 && adoptionIntent >= 50) return "empowerment-tool";

  // Fallbacks keyed on intent
  if (adoptionIntent >= 55 && trust >= 45) return "daily-companion";
  if (adoptionIntent >= 45) return "gimmick-toy";
  if (comprehension < 50) return "foreign-land";
  return "gate-kept-garden";
}

export const POSITIVE_CLUSTERS = ["empowerment-tool", "trusted-helper", "daily-companion", "tribe-ground", "status-object"];

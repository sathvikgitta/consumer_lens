// Narrative engine: turns one agent's simulation trace into a first-person
// meaning-making story. Voice banks are per cohort; literacy tier bends the
// phrasing; every sentence is anchored in what the agent ACTUALLY saw.

import { clusterById, assignCluster, CAPABILITY_FILLERS, PAIN_FILLERS } from "./clusters.js";

function pick(rng, arr, fallback = "") {
  if (!arr || !arr.length) return fallback;
  return arr[Math.floor(rng() * arr.length)];
}

function shortWords(text, n = 9) {
  const w = String(text || "").split(/\s+/);
  const s = w.slice(0, n).join(" ");
  return w.length > n ? s + "…" : s;
}

// --------------------------------------------------------------- voice banks
export const VOICE_BANKS = {
  students: {
    tier: "fluent",
    style: "casual, fast, sentence fragments, references Instagram, WhatsApp and hostel life, talks about speed and money",
    openers: [
      "Okay so I opened the page between classes, which already means I gave it about ten seconds.",
      "I opened this while walking to the mess. If it can't grab me in one screen, it's dead to me.",
      "Found this in my feed click-through. First thing I check: is this going to eat my data?",
    ],
    midFriction: [
      "And then it {friction} — that's the part where I'm basically gone.",
      "Honestly the moment it {friction}, I'm half closing the tab already.",
      "{friction} — every app that does this loses me.",
    ],
    workarounds: [
      "If I really need it I'll open it on the hostel wifi at 2am when nobody's streaming.",
      "I'd screenshot it and ask in the class group if anyone's used it.",
      "I'll install it, see the free path, and uninstall if it asks for money early.",
    ],
    wom: {
      positive: "I'd drop it in the class group with 'try this, it's actually quick'.",
      negative: "I'd tell my friends to skip it — too much friction for zero payoff.",
    },
  },
  seniors: {
    tier: "fluent",
    style: "polite, formal, family references, mentions fear of breaking things and of scams, notices font size",
    openers: [
      "My grandson shares such things with me, so I opened it carefully in the afternoon.",
      "I pressed on it after my morning walk, with my spectacles on, the way I now always do.",
      "At my age one opens such pages slowly, and reads before touching anything.",
    ],
    midFriction: [
      "But then it {friction}, and that is where I stop and wait for my grandson.",
      "Unfortunately it {friction}. That is precisely what frightens me.",
      "It went on to {friction}, and I did not want to proceed without asking someone younger.",
    ],
    workarounds: [
      "I would show the screen to my grandson and let him do this part for me.",
      "I would write down the steps in my notebook first, then follow them one by one.",
      "I would ask at the family gathering whether anyone has used it before I touch it again.",
    ],
    wom: {
      positive: "I would mention it to my bridge group, saying it is safe if you go slowly.",
      negative: "I would tell my friends from the colony to stay away from such things — too much uncertainty.",
    },
  },
  "low-literacy": {
    tier: "simple",
    style: "simple short sentences, describes colors, icons and what someone showed them, avoids reading, trusts voice and pictures",
    openers: [
      "I opened it. Big screen. I looked for the pictures first.",
      "Somebody sent me this. I saw the page, but I did not read everything.",
      "I opened it like I open YouTube. Look at colors first, then press something.",
    ],
    midFriction: [
      "Then it {friction}. So I closed it.",
      "It {friction}. I did not understand, so I went back.",
      "After that it {friction}. That one I did not touch.",
    ],
    workarounds: [
      "I will ask my son's son to show me once. Then I can do it myself.",
      "I will send a voice message to my brother-in-law and ask what to press.",
      "If somebody shows me one time, I will remember by the color of the button.",
    ],
    wom: {
      positive: "I will tell one person at the market, 'press the green one, it works'.",
      negative: "I will tell my sister, too much writing, don't take tension.",
    },
  },
  herd: {
    tier: "fluent",
    style: "talks in terms of what friends and feeds are doing, FOMO, ratings, 'nobody I know uses this'",
    openers: [
      "Honestly I only opened this because it came through a group chat.",
      "Checked it out after seeing it twice on my feed. Twice means the algorithm thinks I should be there.",
      "Before anything else I look for the numbers — how many people are on it, who's talking about it.",
    ],
    midFriction: [
      "And the page {friction}, which is a problem because nobody I know has vouched for it.",
      "It also {friction}. If the crowd isn't there, the product has to shout.",
      "Then it {friction} — that's already two reasons to go back to the apps everyone's on.",
    ],
    workarounds: [
      "I'll wait a month. If it's still everywhere, I'll join. If it dies, I saved myself.",
      "I'd check Play Store ratings and the Instagram tag first, then decide.",
      "I'll ask two friends whose taste I trust. If they're in, I'm in.",
    ],
    wom: {
      positive: "If it takes off I'll be early and tell everyone I found it first.",
      negative: "I'd just not mention it. Silence kills apps faster than bad reviews.",
    },
  },
  "first-timers": {
    tier: "simple",
    style: "describes physical actions and accidents, anxious questions, remembers icons and colors, mentions being new to smartphones",
    openers: [
      "This is only my second month with a smartphone, so I open new things slowly.",
      "I tapped it from a message. First I looked at the screen for a long time.",
      "I opened it and held the phone tightly, because sometimes wrong presses do things.",
    ],
    midFriction: [
      "Then it {friction}. I did not know what to do there.",
      "After that it {friction}. My hand stopped. I was scared of doing something wrong.",
      "It went further and {friction}. That part I did not understand at all.",
    ],
    workarounds: [
      "I will ask my nephew when he comes on Sunday. He knows all the touching things.",
      "I will take a screenshot and show it at the shop where I bought the phone.",
      "I will press one thing, then press back button, then look again. Slowly only.",
    ],
    wom: {
      positive: "I will tell my sister it is easy if someone shows one time.",
      negative: "I will say, this one is not for new people like me.",
    },
  },
  professionals: {
    tier: "fluent",
    style: "direct, time-conscious, allergic to marketing fluff, compares to existing tools, notices workflow fit",
    openers: [
      "Opened it between meetings, which is realistically the only window I'd ever give it.",
      "Evaluated this the way I'd evaluate any tool someone wants to add to my stack.",
      "Two minutes, that's my budget. Here's what I found.",
    ],
    midFriction: [
      "It also {friction}, which is where tools like this usually lose me.",
      "And then it {friction} — that's an immediate no for anything I'd use daily.",
      "The flow {friction}. I have zero appetite for that.",
    ],
    workarounds: [
      "I'd check if there's an import path from what I already use, or I won't switch at all.",
      "I'd delegate the trial to a junior and ask for a one-paragraph verdict.",
      "I'd only revisit it if a client or my stack forces the integration.",
    ],
    wom: {
      positive: "I'd mention it in the team channel with a one-line rationale.",
      negative: "I'd tell the team it's not ready — don't waste the evaluation time.",
    },
  },
  "deal-hunters": {
    tier: "medium",
    style: "every price is an opening offer, hunts for the catch, compares to the market, mentions budgets",
    openers: [
      "First thing I look for: what will this cost me, not today but in three months.",
      "I opened it like I open any shop — check the price tag before admiring the goods.",
      "Anything that says 'free' I check twice. Free things have doors that lock later.",
    ],
    midFriction: [
      "And sure enough it {friction} — that's the catch I was looking for.",
      "Then it {friction}. This is where they get you.",
      "It also {friction}. So the real price and the written price are different things here.",
    ],
    workarounds: [
      "I'd use it free till the moment they ask money, then close it and wait for a sale.",
      "I'd set a reminder to cancel before the trial converts — I've been caught before.",
      "I'd ask in my traders' group if anyone has a coupon or an older cheaper plan.",
    ],
    wom: {
      positive: "I'd tell my group only after confirming the price holds — my word is worth something there.",
      negative: "I'd warn everyone: the price they show is not the price you'll pay.",
    },
  },
  caregivers: {
    tier: "fluent",
    style: "evaluating on behalf of a parent or child, asks 'will THEY understand it', safety-first, plans the handover",
    openers: [
      "I wasn't evaluating this for me — I was checking whether my mother could use it.",
      "I opened it thinking of my father, who calls me every time a screen changes.",
      "My test is simple: could the person I care for do the first three steps without calling me?",
    ],
    midFriction: [
      "And then it {friction}. That's the moment my mother would hand the phone to me.",
      "It also {friction}. For me that's a fail — the whole point was independence.",
      "Then it {friction}. Whoever designed this never watched an elderly person use a phone.",
    ],
    workarounds: [
      "I'd sit with her for the first session, write steps on paper, and set up everything sensitive myself.",
      "I'd do the account and payment parts myself and only hand over the one screen she needs.",
      "I'd skip it and find something simpler. The tool must fit the person, not the other way.",
    ],
    wom: {
      positive: "I'd recommend it in my parents' apartment group with the caveat: set it up for them first.",
      negative: "I'd tell other caregivers the same thing I told myself: not usable without a co-pilot.",
    },
  },
  skeptics: {
    tier: "fluent",
    style: "reads the fine print first, asks for receipts, assumes the worst until proven otherwise",
    openers: [
      "Before admiring anything I went looking for the privacy policy. That tells you more than the homepage.",
      "I opened it with the assumption that it wants my data. Let's see if it earns anything back.",
      "First pass: who is behind this, what do they ask for, and what do they claim they never do.",
    ],
    midFriction: [
      "Notably, it {friction} — and there was nothing credible to balance that.",
      "It also {friction}. Trust is built in details, and the details were absent.",
      "Then it {friction}. That's exactly the pattern I'd flag in an audit.",
    ],
    workarounds: [
      "I'd test it in a browser container with a throwaway email before ever giving a real one.",
      "I'd read the actual policy document, not the summary, and check the data retention clause.",
      "I'd wait for an independent review or a breach report before touching it with real data.",
    ],
    wom: {
      positive: "I'd note in our internal channel that the privacy posture is at least legible.",
      negative: "I'd flag it to anyone who asks: the trust signals are missing, treat it as unverified.",
    },
  },
  "rural-users": {
    tier: "simple",
    style: "every megabyte has a cost, mentions network and data pack, trusts voice notes and simple screens",
    openers: [
      "I opened it on my phone but my network is slow, so first I waited.",
      "In our area the internet comes and goes. I opened it and watched how much it was loading.",
      "I saw the page slowly, like our bus comes slowly. Then I checked — is this eating my data?",
    ],
    midFriction: [
      "Then it {friction}, and my data pack is not big.",
      "Also it {friction}. On my network, that means waiting and waiting.",
      "After that it {friction}. I thought, this will finish my recharge.",
    ],
    workarounds: [
      "I would try it early morning when the network is good, otherwise no.",
      "I would ask the CSC operator to show it once on his fast connection.",
      "If it uses too much data, I will use it only when some work is very necessary.",
    ],
    wom: {
      positive: "I will tell my group, it works on slow network also — that is a big thing here.",
      negative: "I will say, don't open, it takes too much. Data will go.",
    },
  },
};

// Per-tier "what they saw" phrasing
const SAW_PHRASES = {
  simple: {
    title: "The page said \"{text}\". I did not read all of it.",
    heading: "One line was saying \"{text}\". I did not understand fully.",
    cta: "There was one button — \"{text}\".",
    price: "It was showing about money — \"{text}\".",
    proof: "It said many people are using it — \"{text}\".",
    privacy: "Somewhere it was written about privacy. I cannot read big words but I saw it.",
    urgency: "It was saying hurry up. That made me tense.",
    paragraph: "There was writing about \"{text}\".",
    form: "It wanted a form. Filling means typing. I do not like typing.",
    media: "Mostly it was pictures. Pictures I can manage.",
    nav: "There were many menu words.",
  },
  medium: {
    title: "The page calls itself \"{text}\".",
    heading: "A heading promised \"{text}\" — I wasn't sure what exactly.",
    cta: "There's a \"{text}\" button.",
    price: "Cost is mentioned — \"{text}\".",
    proof: "It claims \"{text}\".",
    privacy: "There are the usual privacy/security words — \"{text}\".",
    urgency: "It pushed urgency — \"{text}\". That's a pressure smell.",
    paragraph: "I skimmed text about \"{text}\".",
    form: "There's a form — {text}.",
    media: "Lots of images — {text}.",
    nav: "Menu had: {text}.",
  },
  fluent: {
    title: "The page introduces itself as \"{text}\".",
    heading: "A section header reads \"{text}\".",
    cta: "Primary action visible: \"{text}\".",
    price: "Pricing surfaced as \"{text}\".",
    proof: "It points at social proof — \"{text}\".",
    privacy: "Trust signals present — \"{text}\".",
    urgency: "There's urgency language — \"{text}\". It reads as pressure.",
    paragraph: "Body copy I skimmed: \"{text}\".",
    form: "It presents a form ({text}).",
    media: "Visual weight: {text}.",
    nav: "Navigation offers: {text}.",
  },
};

// Shared first-person misreading pool, keyed on the attention gap that caused it
const MISREADING_POOLS = {
  noPricing: [
    "I assumed something like this would cost more than I can spend, so I didn't even look for the price.",
    "I took the silence about money to mean it gets expensive later.",
    "I thought 'start free' means they'll ask for card details the moment I'm comfortable.",
  ],
  signupNoPrivacy: [
    "I assumed they'd want my phone number and start sending messages I can't stop.",
    "I thought creating an account means they keep my details forever.",
    "I assumed signing up means agreeing to things I didn't read.",
  ],
  jargon: [
    "I saw technical words and decided this is for computer people, not for me.",
    "I read the jargon as 'complicated, can break my phone', which is probably wrong.",
    "I assumed those technical words mean I'd have to learn something new first.",
  ],
  noProof: [
    "I concluded nobody I know uses this — which for me means it probably doesn't work.",
    "I assumed it's brand new, so it will disappear in a month like the last one.",
    "I took the absence of reviews as a sign that something is being hidden.",
  ],
  urgency: [
    "I believed the offer would really expire today, which rushed me.",
    "I assumed the 'limited' deal was the only plan and it was expensive.",
    "I read the countdown as a sign of pressure — like the shopkeepers who don't let you think.",
  ],
  mediaHeavy: [
    "From the pictures alone I thought it was a game, not a tool.",
    "I judged from the visuals that it's for young people with time to waste.",
    "The pictures made me think it costs money, like those apps with shiny gifts.",
  ],
  generic: [
    "I walked away believing it does something slightly different from what it actually does.",
    "I misjudged who this is for — I was sure it wasn't for me, which may not be true.",
    "I remembered the page as more complicated than it is.",
  ],
};

const GENERIC_FRICTION_LINES = {
  "text-wall": "wants me to read a wall of text before I can see what it does",
  "effort-wall": "wants forms and account steps before showing anything useful",
  "data-fear": "asks for personal details before I trust it",
  "no-social-proof": "never shows me that other people already use it",
  "pricing-opaque": "never tells me what it costs",
  "cost-hesitation": "shows a price that sits above what I'd happily pay",
  "jargon-wall": "speaks in technical words I have to translate",
  "urgency-pressure": "pressures me with countdowns and expiring offers",
  "no-visual-handhold": "gives me sentences where I needed pictures",
  confusion: "keeps changing what it seems to be",
  abandonment: "demands more steps than my patience holds",
  "first-use-anxiety": "leaves me alone on an unfamiliar screen",
};

const FILLER_AUDIENCES = {
  students: "my hostel friends",
  seniors: "the people in my colony",
  "low-literacy": "my sister and the others at the market",
  herd: "my group chats",
  "first-timers": "my family",
  professionals: "my team",
  "deal-hunters": "my trader group",
  caregivers: "other caregivers I know",
  skeptics: "my colleagues",
  "rural-users": "my village group",
};

// -------------------------------------------------------------- narrative build
export function buildNarrative(agent, profile, ctx, rng) {
  const bank = VOICE_BANKS[agent.cohortId] || VOICE_BANKS.professionals;
  const tier = SAW_PHRASES[bank.tier] || SAW_PHRASES.medium;
  const { scores, frictionPoints, outcome } = ctx;
  const needsSatisfaction = scores.needsSatisfaction;
  const attention = {
    saw: ctx.seen || [],
    sawPricing: ctx.sawPricing,
    sawProof: ctx.sawProof,
    sawMedia: ctx.sawMedia,
  };
  const { autonomy, competence, relatedness, comprehension, trust, adoptionIntent, friction } = scores;

  // Cluster
  const clusterId = requireCluster(agent, ctx);
  const cluster = clusterById(clusterId);

  // Meaning statement
  const capFill = pick(rng, CAPABILITY_FILLERS);
  const painFill = pick(rng, PAIN_FILLERS);
  const meaning = pick(rng, cluster.meaningTemplates)
    .replace("{capability}", agent.pains ? painFill : capFill)
    .replace("{pain}", painFill);

  // First impression line
  const firstImpression = buildFirstImpression(agent, ctx, rng);

  // Diary assembly
  const parts = [];
  parts.push(pick(rng, bank.openers));
  // Prefer distinct element kinds so the diary doesn't repeat "button… button…"
  const picked = [];
  const kindsUsed = new Set();
  for (const el of attention.saw) {
    if (picked.length >= 3) break;
    if (kindsUsed.has(el.kind) && el.kind !== "paragraph") continue;
    kindsUsed.add(el.kind);
    picked.push(el);
  }
  const sawLines = picked.map((el) => {
    const tpl = tier[el.kind] || tier.paragraph;
    return tpl.replace("{text}", el.kind === "paragraph" ? shortWords(el.text, 8) : el.text.slice(0, 70));
  });
  parts.push(sawLines.join(" "));

  const mainFriction = frictionPoints[0];
  const frictionText = mainFriction ? GENERIC_FRICTION_LINES[mainFriction.type] || mainFriction.note.toLowerCase() : GENERIC_FRICTION_LINES["first-use-anxiety"];
  parts.push(pick(rng, bank.midFriction).replace("{friction}", frictionText));

  const misreadings = buildMisreadings(ctx, rng);
  if (misreadings.length) parts.push(misreadings[0]);

  // Closing: meaning-flavoured
  parts.push(buildClosing(agent, cluster, outcome, rng));

  const diary = parts.join(" ");

  // Workarounds
  const workarounds = [];
  if (mainFriction) workarounds.push(pick(rng, bank.workarounds));
  if (frictionPoints[1]) workarounds.push(pick(rng, bank.workarounds));

  const womPolarity = ["adopter", "curious"].includes(outcome) && POSITIVE_SET.has(clusterId) ? "positive" : "negative";
  const audience = FILLER_AUDIENCES[agent.cohortId] || "people I know";
  const wom = `${womPolarity === "positive" ? bank.wom.positive : bank.wom.negative} (${audience})`;

  return {
    diary,
    meaning,
    meaningCluster: clusterId,
    clusterLabel: cluster.label,
    firstImpression,
    misreadings,
    workarounds,
    wordOfMouth: wom,
    sdtNote: buildSdtNote(agent, { autonomy, competence, relatedness }, rng),
  };
}

const POSITIVE_SET = new Set(["empowerment-tool", "trusted-helper", "daily-companion", "tribe-ground", "status-object"]);

function requireCluster(agent, ctx) {
  return assignCluster(agent, {
    scores: { ...ctx.scores },
    sawPricing: ctx.sawPricing,
    sawProof: ctx.sawProof,
    sawUrgency: ctx.sawUrgency,
    sawJargon: ctx.sawJargon,
    sawPrivacy: ctx.sawPrivacy,
    problemFit: ctx.problemFit,
    priceFit: ctx.priceFit,
    needsSatisfaction: ctx.scores.needsSatisfaction,
    signals: ctx.signals,
  });
}

function buildFirstImpression(agent, ctx, rng) {
  const { scores } = ctx;
  if (scores.comprehension < 30) return pick(rng, [
    "First thought: what is this even supposed to be?",
    "First thought: this screen was not made with me in mind.",
  ]);
  if (ctx.sawMedia && agent.traits.visualReliance > 70) return pick(rng, [
    "First thought: good, pictures — maybe I can manage this.",
    "First thought: the colors tell me something even before the words do.",
  ]);
  if (ctx.sawPricing) return pick(rng, [
    "First thought: at least they show the cost openly.",
    "First thought: I looked for the price first, as always.",
  ]);
  if (ctx.sawUrgency) return "First thought: why are they rushing me — what are they hiding?";
  return pick(rng, [
    "First thought: another tool, another thing to learn.",
    "First thought: I've seen ten pages like this this week.",
    "First thought: let me see what it wants from me.",
  ]);
}

function buildMisreadings(ctx, rng) {
  const out = [];
  const { sawPricing, sawProof, sawUrgency, sawJargon, sawMedia, sawSignup, sawPrivacy, signals } = ctx;
  if (!sawPricing && signals.priceVisibility > 0) out.push(pick(rng, MISREADING_POOLS.noPricing));
  if (sawSignup && !sawPrivacy) out.push(pick(rng, MISREADING_POOLS.signupNoPrivacy));
  if (sawJargon) out.push(pick(rng, MISREADING_POOLS.jargon));
  if (!sawProof && signals.socialProof > 30) out.push(pick(rng, MISREADING_POOLS.noProof));
  if (sawUrgency) out.push(pick(rng, MISREADING_POOLS.urgency));
  if (sawMedia && signals.visualRichness > 55) out.push(pick(rng, MISREADING_POOLS.mediaHeavy));
  if (!out.length) out.push(pick(rng, MISREADING_POOLS.generic));
  // return 1-2
  const n = rng() < 0.55 ? 1 : 2;
  return out.slice(0, n);
}

function buildClosing(agent, cluster, outcome, rng) {
  const name = agent.name;
  switch (cluster.id) {
    case "invisible-wall": return `So for now, this stays a closed door for ${name}. I stopped before it became anything.`;
    case "foreign-land": return `Whatever this is, it wasn't made with someone like ${name} in mind. That's the meaning I'm walking away with.`;
    case "suspicious-stall": return `I'm leaving with my wallet closed. Until it proves otherwise, this feels like one of those stalls that pressures you.`;
    case "gate-kept-garden": return `From outside the gate, it looks nice. But gardens with such gates are not for people like ${name}.`;
    case "gimmick-toy": return `Clever, yes. For my life, no. That's what it is to me — a toy I'd open once.`;
    case "status-object": return `Partly it's the product. Mostly it's what having it says about ${name}. And that counts.`;
    case "tribe-ground": return `The real pull isn't the features — it's that my people are already there.`;
    case "trusted-helper": return `So that's what it is to me now: the thing I go to when that specific problem shows up.`;
    case "daily-companion": return `If it keeps behaving like this, it earns a place on the home screen. Quiet tools are the ones that last.`;
    case "empowerment-tool": return `The best part: I could do it myself, in my own control. That's what makes a tool empowering instead of frightening.`;
    default: return `That's the meaning I made of it, for better or worse.`;
  }
}

function buildSdtNote(agent, sdt, rng) {
  const { autonomy, competence, relatedness } = sdt;
  const strongest = [
    ["autonomy", autonomy], ["competence", competence], ["relatedness", relatedness],
  ].sort((a, b) => b[1] - a[1])[0];
  const lines = {
    autonomy: [
      "What I noticed most: I felt in control of what I pressed and what I gave.",
      "The thing I held on to: at no point did the page grab the steering wheel from me.",
    ],
    competence: [
      "What I noticed most: I could tell I'd figure this out without help.",
      "The thing I held on to: this is learnable by someone like me, quickly.",
    ],
    relatedness: [
      "What I noticed most: this place seems to expect people like me.",
      "The thing I held on to: someone built this thinking of a person like me.",
    ],
  };
  return pick(rng, lines[strongest[0]]);
}

/** Compact persona description for LLM prompts. */
export function voiceSummary(agent) {
  const bank = VOICE_BANKS[agent.cohortId];
  return `${agent.name}, ${agent.age}, ${agent.occupation}, ${agent.cohortLabel}. Voice: ${bank?.style || "plain"}. Dominant lens: ${agent.lens}.`;
}

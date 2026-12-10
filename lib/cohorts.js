// Population model for ConsumerLens.
//
// A simulation is run by a *population* of concrete consumers (default 100),
// drawn from 10 cohorts that cover the audiences this app was built for:
// students, old-age people, low-literacy users, herd-driven consumers,
// first-time smartphone users — plus professionals, deal-hunters, caregivers,
// skeptics and rural users.
//
// Every agent carries:
//  - SOCIAL STRATIFICATION : income class, education, digital access, location
//  - NEEDS                 : existential, material, social, emotional, experience
//  - TRAITS                : the seven 0-100 sliders from PersonaLens
//  - BOUNDED-RATIONALITY   : a primary + secondary lens and an attention budget
//  - SELF-DETERMINATION    : scored after the simulation (autonomy/competence/relatedness)

// --------------------------------------------------------------- taxonomies
export const CLASSES = [
  { id: "lower", label: "Lower income", confidence: 0.15 },
  { id: "working", label: "Working class", confidence: 0.3 },
  { id: "lower-middle", label: "Lower middle class", confidence: 0.5 },
  { id: "middle", label: "Middle class", confidence: 0.75 },
  { id: "upper-middle", label: "Upper middle class", confidence: 1 },
];

export const EDUCATION = [
  { id: "below-primary", label: "Below primary school" },
  { id: "primary", label: "Primary school" },
  { id: "secondary", label: "Secondary school" },
  { id: "college", label: "College" },
  { id: "postgraduate", label: "Postgraduate" },
];

export const DIGITAL_ACCESS = [
  { id: "no-device", label: "Rarely touches a device" },
  { id: "shared-phone", label: "Shares a basic phone" },
  { id: "budget-phone", label: "Owns a budget smartphone" },
  { id: "smartphone", label: "Owns a decent smartphone" },
  { id: "multi-device", label: "Owns multiple devices" },
];

export const LOCATIONS = [
  { id: "rural", label: "Rural" },
  { id: "semi-urban", label: "Semi-urban" },
  { id: "metro", label: "Urban metro" },
];

// ------------------------------------------------------------ bounded lenses
export const LENSES = [
  { id: "visual", label: "Look & feel", blurb: "Judges the page by how it looks before reading a single line" },
  { id: "functional", label: "Functionality", blurb: "Scans for what the thing actually does and how the flow works" },
  { id: "socialSignaling", label: "Social signaling", blurb: "Reads the page as a statement about the kind of person who uses it" },
  { id: "problemSolving", label: "Problem solving", blurb: "Hunts for one answer only: does this fix my difficulty" },
  { id: "price", label: "Price", blurb: "Searches for what it costs and what that money buys" },
  { id: "trust", label: "Trust & safety", blurb: "Looks for who is behind it and what data it will take" },
  { id: "effort", label: "Effort", blurb: "Counts every step, field and new thing it demands they learn" },
  { id: "socialProof", label: "The crowd", blurb: "Wants to know who else is already using it before trusting it" },
];
export const LENS_IDS = LENSES.map((l) => l.id);

export const NEEDS = [
  { key: "existential", label: "Existential needs", hint: "Safety, predictability, not being harmed or cheated" },
  { key: "material", label: "Material needs", hint: "Affordability, value for money, real utility" },
  { key: "social", label: "Social needs", hint: "Belonging, status, being seen by people who matter" },
  { key: "emotional", label: "Emotional needs", hint: "Comfort, reassurance, calm, small moments of delight" },
  { key: "experience", label: "Experience needs", hint: "Ease, speed, pleasantness of the interaction itself" },
];
export const NEED_KEYS = NEEDS.map((n) => n.key);

export const TRAIT_LABELS = {
  literacy: "Reading comfort",
  techComfort: "Tech comfort",
  patience: "Patience",
  socialInfluence: "Herd sensitivity",
  priceSensitivity: "Price sensitivity",
  trustInNewApps: "Trust in new apps",
  visualReliance: "Visual reliance",
};

// ---------------------------------------------------------------- cohorts
// sizes sum to 100. lensWeights are relative weights for the primary lens.
export const COHORTS = [
  {
    id: "students",
    label: "Students",
    size: 12,
    color: "#6366f1",
    blurb: "Fast, fluent, broke, and silently comparing you to every app they already use",
    ageRange: [17, 24],
    names: ["Riya", "Aarav", "Meghna", "Dev", "Tara", "Kabir", "Ishita", "Rohan", "Nikita", "Aditya", "Farhan", "Sneha"],
    occupations: ["college student", "school student", "coaching student", "hostel resident", "part-time tutor"],
    locationWeights: { rural: 0.2, "semi-urban": 0.35, metro: 0.45 },
    classWeights: { lower: 0.1, working: 0.25, "lower-middle": 0.3, middle: 0.25, "upper-middle": 0.1 },
    educationWeights: { "below-primary": 0, primary: 0.02, secondary: 0.25, college: 0.6, postgraduate: 0.13 },
    accessWeights: { "no-device": 0, "shared-phone": 0.08, "budget-phone": 0.42, smartphone: 0.4, "multi-device": 0.1 },
    traits: { literacy: [70, 92], techComfort: [75, 95], patience: [25, 55], socialInfluence: [60, 90], priceSensitivity: [70, 95], trustInNewApps: [45, 70], visualReliance: [45, 70] },
    needs: { existential: [40, 15], material: [80, 10], social: [70, 15], emotional: [50, 15], experience: [70, 12] },
    lensWeights: { visual: 1.5, functional: 3, socialSignaling: 1.5, problemSolving: 1.5, price: 2, trust: 0.5, effort: 1.5, socialProof: 2 },
    pains: ["slow apps on hostel wifi", "subscriptions they cannot afford", "anything that wastes time between classes"],
  },
  {
    id: "seniors",
    label: "Old-age people",
    size: 12,
    color: "#d97706",
    blurb: "Careful readers, scam-fearing, terrified of tapping the wrong thing",
    ageRange: [58, 78],
    names: ["Mr. Rao", "Mrs. Gupta", "Mr. Iyer", "Mrs. Bhatia", "Mr. Chatterjee", "Mrs. Menon", "Mr. Sethi", "Mrs. Kapoor", "Mr. Deshpande", "Mrs. Pillai", "Mr. Khan", "Mrs. Joshi"],
    occupations: ["retired teacher", "retired clerk", "retired banker", "grandparent at home", "pensioner"],
    locationWeights: { rural: 0.25, "semi-urban": 0.35, metro: 0.4 },
    classWeights: { lower: 0.05, working: 0.2, "lower-middle": 0.3, middle: 0.3, "upper-middle": 0.15 },
    educationWeights: { "below-primary": 0.08, primary: 0.15, secondary: 0.3, college: 0.35, postgraduate: 0.12 },
    accessWeights: { "no-device": 0.05, "shared-phone": 0.25, "budget-phone": 0.35, smartphone: 0.25, "multi-device": 0.1 },
    traits: { literacy: [45, 80], techComfort: [8, 30], patience: [55, 85], socialInfluence: [25, 50], priceSensitivity: [45, 75], trustInNewApps: [5, 25], visualReliance: [60, 85] },
    needs: { existential: [85, 10], material: [55, 15], social: [50, 15], emotional: [70, 12], experience: [45, 12] },
    lensWeights: { visual: 1.5, functional: 0.5, socialSignaling: 0.5, problemSolving: 1.5, price: 1, trust: 3, effort: 2.5, socialProof: 1 },
    pains: ["small fonts and cluttered screens", "scams and fake offers", "fear of pressing the wrong thing and losing money"],
  },
  {
    id: "low-literacy",
    label: "Low-literacy users",
    size: 12,
    color: "#059669",
    blurb: "Read pictures, not paragraphs — text is a wall, color is a door",
    ageRange: [24, 50],
    names: ["Sunita", "Ramesh", "Lakshmi", "Shankar", "Pooja", "Manoj", "Geeta", "Bhola", "Rekha", "Kalpana", "Munna", "Sarita"],
    occupations: ["vegetable vendor", "tailor", "construction worker", "domestic helper", "tea stall owner", "farm labourer"],
    locationWeights: { rural: 0.45, "semi-urban": 0.4, metro: 0.15 },
    classWeights: { lower: 0.4, working: 0.4, "lower-middle": 0.15, middle: 0.05, "upper-middle": 0 },
    educationWeights: { "below-primary": 0.45, primary: 0.35, secondary: 0.18, college: 0.02, postgraduate: 0 },
    accessWeights: { "no-device": 0.08, "shared-phone": 0.3, "budget-phone": 0.5, smartphone: 0.12, "multi-device": 0 },
    traits: { literacy: [5, 30], techComfort: [15, 40], patience: [40, 70], socialInfluence: [45, 75], priceSensitivity: [80, 100], trustInNewApps: [25, 55], visualReliance: [80, 100] },
    needs: { existential: [70, 15], material: [90, 8], social: [60, 15], emotional: [55, 15], experience: [40, 12] },
    lensWeights: { visual: 3, functional: 0.5, socialSignaling: 0.5, problemSolving: 2, price: 2.5, trust: 1.5, effort: 2, socialProof: 1.5 },
    pains: ["screens full of writing", "forms and typing", "doing things without someone showing them first"],
  },
  {
    id: "herd",
    label: "Herd-driven consumers",
    size: 12,
    color: "#db2777",
    blurb: "Trust the crowd, not the product — if nobody they know uses it, why should they",
    ageRange: [18, 34],
    names: ["Arjun", "Zoya", "Karan", "Priyanka", "Vivek", "Ananya", "Rahul", "Simran", "Nikhil", "Payal", "Sahil", "Tanya"],
    occupations: ["call-centre agent", "sales executive", "delivery partner", "junior staff", "gig worker", "aspiring influencer"],
    locationWeights: { rural: 0.1, "semi-urban": 0.3, metro: 0.6 },
    classWeights: { lower: 0.05, working: 0.25, "lower-middle": 0.3, middle: 0.3, "upper-middle": 0.1 },
    educationWeights: { "below-primary": 0, primary: 0.03, secondary: 0.3, college: 0.55, postgraduate: 0.12 },
    accessWeights: { "no-device": 0, "shared-phone": 0.05, "budget-phone": 0.35, smartphone: 0.45, "multi-device": 0.15 },
    traits: { literacy: [60, 88], techComfort: [55, 85], patience: [35, 60], socialInfluence: [85, 100], priceSensitivity: [40, 70], trustInNewApps: [35, 60], visualReliance: [40, 65] },
    needs: { existential: [35, 15], material: [55, 15], social: [90, 8], emotional: [55, 12], experience: [60, 12] },
    lensWeights: { visual: 1.5, functional: 1, socialSignaling: 2.5, problemSolving: 0.5, price: 1, trust: 0.5, effort: 1, socialProof: 3.5 },
    pains: ["being left out of what their group is using", "fomo", "nobody they know has heard of the product"],
  },
  {
    id: "first-timers",
    label: "First-time smartphone users",
    size: 10,
    color: "#0891b2",
    blurb: "New to everything — taps are experiments and mistakes are scary",
    ageRange: [18, 45],
    names: ["Kavya", "Mohan", "Anita", "Prakash", "Divya", "Suresh", "Nisha", "Gopal", "Meena", "Vijay"],
    occupations: ["shop assistant", "driver", "factory worker", "homemaker", "student in a small town"],
    locationWeights: { rural: 0.35, "semi-urban": 0.45, metro: 0.2 },
    classWeights: { lower: 0.25, working: 0.4, "lower-middle": 0.25, middle: 0.1, "upper-middle": 0 },
    educationWeights: { "below-primary": 0.15, primary: 0.25, secondary: 0.4, college: 0.2, postgraduate: 0 },
    accessWeights: { "no-device": 0.05, "shared-phone": 0.25, "budget-phone": 0.5, smartphone: 0.2, "multi-device": 0 },
    traits: { literacy: [30, 60], techComfort: [5, 20], patience: [45, 70], socialInfluence: [50, 75], priceSensitivity: [70, 95], trustInNewApps: [20, 45], visualReliance: [75, 95] },
    needs: { existential: [75, 12], material: [80, 10], social: [60, 15], emotional: [65, 12], experience: [55, 12] },
    lensWeights: { visual: 2.5, functional: 0.5, socialSignaling: 0.5, problemSolving: 1.5, price: 2, trust: 2, effort: 3, socialProof: 1.5 },
    pains: ["learning new gestures and menus", "pop-ups and ads pulling them off course", "breaking something by pressing the wrong button"],
  },
  {
    id: "professionals",
    label: "Urban professionals",
    size: 12,
    color: "#7c3aed",
    blurb: "Time-poor, fluent, allergic to friction and marketing fluff",
    ageRange: [25, 45],
    names: ["Vikram", "Nandini", "Arvind", "Shreya", "Karthik", "Anjali", "Sameer", "Divya", "Rajat", "Neha", "Imran", "Lavanya"],
    occupations: ["software engineer", "accountant", "marketing manager", "doctor", "consultant", "bank officer"],
    locationWeights: { rural: 0, "semi-urban": 0.2, metro: 0.8 },
    classWeights: { lower: 0, working: 0.05, "lower-middle": 0.15, middle: 0.45, "upper-middle": 0.35 },
    educationWeights: { "below-primary": 0, primary: 0, secondary: 0.05, college: 0.55, postgraduate: 0.4 },
    accessWeights: { "no-device": 0, "shared-phone": 0, "budget-phone": 0.1, smartphone: 0.5, "multi-device": 0.4 },
    traits: { literacy: [85, 100], techComfort: [70, 95], patience: [20, 45], socialInfluence: [25, 55], priceSensitivity: [20, 50], trustInNewApps: [50, 80], visualReliance: [30, 55] },
    needs: { existential: [45, 15], material: [45, 15], social: [45, 15], emotional: [40, 15], experience: [75, 10] },
    lensWeights: { visual: 1, functional: 3.5, socialSignaling: 1, problemSolving: 2.5, price: 1, trust: 1.5, effort: 2.5, socialProof: 1 },
    pains: ["wasting time on clunky tools", "signup walls before value", "tools that break their existing workflow"],
  },
  {
    id: "deal-hunters",
    label: "Deal hunters",
    size: 10,
    color: "#ca8a04",
    blurb: "Every price is an opening offer — hunt for the catch in every plan",
    ageRange: [22, 55],
    names: ["Mahesh", "Sarla", "Dinesh", "Komal", "Paresh", "Usha", "Harish", "Bhavna", "Naresh", "Alka"],
    occupations: ["shopkeeper", "wholesaler", "insurance agent", "homemaker managing budgets", "small trader"],
    locationWeights: { rural: 0.25, "semi-urban": 0.45, metro: 0.3 },
    classWeights: { lower: 0.15, working: 0.35, "lower-middle": 0.3, middle: 0.15, "upper-middle": 0.05 },
    educationWeights: { "below-primary": 0.1, primary: 0.2, secondary: 0.4, college: 0.25, postgraduate: 0.05 },
    accessWeights: { "no-device": 0.02, "shared-phone": 0.15, "budget-phone": 0.5, smartphone: 0.3, "multi-device": 0.03 },
    traits: { literacy: [45, 78], techComfort: [35, 65], patience: [40, 65], socialInfluence: [45, 70], priceSensitivity: [85, 100], trustInNewApps: [25, 50], visualReliance: [50, 80] },
    needs: { existential: [60, 12], material: [95, 5], social: [45, 15], emotional: [45, 15], experience: [50, 12] },
    lensWeights: { visual: 1, functional: 1.5, socialSignaling: 0.5, problemSolving: 1.5, price: 4, trust: 2, effort: 1.5, socialProof: 1.5 },
    pains: ["hidden charges", "auto-renewing subscriptions", "paying for features they never use"],
  },
  {
    id: "caregivers",
    label: "Caregivers buying for others",
    size: 6,
    color: "#e11d48",
    blurb: "Not buying for themselves — evaluating whether it is safe and simple for a parent or child",
    ageRange: [28, 50],
    names: ["Srinivas", "Ritu", "Ashok", "Farida", "Girish", "Shalini"],
    occupations: ["working parent", "adult child of elderly parents", "family caretaker", "school teacher with kids"],
    locationWeights: { rural: 0.15, "semi-urban": 0.35, metro: 0.5 },
    classWeights: { lower: 0, working: 0.15, "lower-middle": 0.3, middle: 0.4, "upper-middle": 0.15 },
    educationWeights: { "below-primary": 0, primary: 0.05, secondary: 0.25, college: 0.5, postgraduate: 0.2 },
    accessWeights: { "no-device": 0, "shared-phone": 0.05, "budget-phone": 0.2, smartphone: 0.55, "multi-device": 0.2 },
    traits: { literacy: [70, 95], techComfort: [50, 80], patience: [55, 80], socialInfluence: [35, 60], priceSensitivity: [55, 85], trustInNewApps: [30, 55], visualReliance: [40, 65] },
    needs: { existential: [90, 8], material: [65, 12], social: [40, 15], emotional: [75, 10], experience: [55, 12] },
    lensWeights: { visual: 1, functional: 2, socialSignaling: 0.5, problemSolving: 3, price: 1.5, trust: 3.5, effort: 2.5, socialProof: 1 },
    pains: ["will my parents understand this without calling me", "will it charge money without telling them", "what happens if they press the wrong thing"],
  },
  {
    id: "skeptics",
    label: "Privacy-aware skeptics",
    size: 6,
    color: "#475569",
    blurb: "Read the privacy policy first, assume the worst, need receipts",
    ageRange: [24, 50],
    names: ["Rakesh", "Mira", "Jatin", "Snehal", "Tarun", "Vandana"],
    occupations: ["developer", "auditor", "research student", "journalist", "IT admin"],
    locationWeights: { rural: 0.05, "semi-urban": 0.25, metro: 0.7 },
    classWeights: { lower: 0, working: 0.05, "lower-middle": 0.2, middle: 0.45, "upper-middle": 0.3 },
    educationWeights: { "below-primary": 0, primary: 0, secondary: 0.1, college: 0.55, postgraduate: 0.35 },
    accessWeights: { "no-device": 0, "shared-phone": 0, "budget-phone": 0.15, smartphone: 0.5, "multi-device": 0.35 },
    traits: { literacy: [85, 100], techComfort: [70, 95], patience: [50, 75], socialInfluence: [10, 35], priceSensitivity: [30, 60], trustInNewApps: [5, 25], visualReliance: [25, 50] },
    needs: { existential: [90, 8], material: [45, 15], social: [25, 12], emotional: [35, 15], experience: [55, 12] },
    lensWeights: { visual: 0.5, functional: 2, socialSignaling: 0.5, problemSolving: 2, price: 1, trust: 4, effort: 1.5, socialProof: 0.5 },
    pains: ["data being sold or shared", "vague privacy policies", "asking for permissions they do not need"],
  },
  {
    id: "rural-users",
    label: "Rural users on slow networks",
    size: 8,
    color: "#65a30d",
    blurb: "Every megabyte and every reload has a cost they feel",
    ageRange: [20, 55],
    names: ["Bhavesh", "Chandrakala", "Deenanath", "Falguni", "Ganpat", "Hansa", "Jivraj", "Kailash"],
    occupations: ["farmer", "dairy worker", "village shop owner", "anganwadi worker", "tractor driver"],
    locationWeights: { rural: 0.75, "semi-urban": 0.25, metro: 0 },
    classWeights: { lower: 0.35, working: 0.4, "lower-middle": 0.2, middle: 0.05, "upper-middle": 0 },
    educationWeights: { "below-primary": 0.25, primary: 0.3, secondary: 0.3, college: 0.15, postgraduate: 0 },
    accessWeights: { "no-device": 0.05, "shared-phone": 0.3, "budget-phone": 0.5, smartphone: 0.15, "multi-device": 0 },
    traits: { literacy: [15, 55], techComfort: [15, 40], patience: [45, 70], socialInfluence: [50, 80], priceSensitivity: [80, 100], trustInNewApps: [25, 50], visualReliance: [70, 95] },
    needs: { existential: [70, 12], material: [90, 8], social: [55, 15], emotional: [50, 15], experience: [45, 12] },
    lensWeights: { visual: 2.5, functional: 0.5, socialSignaling: 0.5, problemSolving: 2.5, price: 2.5, trust: 1.5, effort: 1.5, socialProof: 1.5 },
    pains: ["pages that take forever to load", "heavy downloads", "anything that eats their data pack"],
  },
];

// ----------------------------------------------------------------- helpers
function pickWeighted(rng, weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [k, w] of entries) {
    r -= w;
    if (r <= 0) return k;
  }
  return entries[entries.length - 1]?.[0];
}

function pickWeightedId(rng, list, key) {
  return pickWeighted(rng, Object.fromEntries(list.map((x) => [x[key] ?? x.id, 1])));
}

function inRange(rng, range) {
  const [lo, hi] = range;
  return Math.round(lo + rng() * (hi - lo));
}

function gauss(rng, mean, sd) {
  const u = Math.max(rng(), 1e-9);
  const v = rng();
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return mean + z * sd;
}

function clamp(n, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

const FIRST_NAMES = ["Asha", "Bhavik", "Chhaya", "Dhruv", "Esha", "Girish", "Hiral", "Imran", "Jaya", "Kishor", "Leela", "Mayank", "Nalini", "Omkar", "Prerna", "Rahul", "Sneha", "Tanmay", "Urmila", "Yash"];

function agentName(rng, cohort, index) {
  const pool = cohort.names || FIRST_NAMES;
  const base = pool[index % pool.length];
  return index < pool.length ? base : `${base} ${FIRST_NAMES[index % FIRST_NAMES.length]}`;
}

function hashString(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}

export { pickWeighted, hashString };

/**
 * Build the simulated population.
 * @param {string} seed deterministic seed (usually url + timestamp bucket)
 * @param {number} total target population size (agents are spread across cohorts)
 */
export function buildPopulation(seed, total = 100) {
  const rngSeed = hashString("population|" + seed);
  let s = rngSeed;
  const rng = () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const agents = [];
  let index = 0;
  for (const cohort of COHORTS) {
    const n = Math.max(1, Math.round((cohort.size / 100) * total));
    for (let i = 0; i < n; i++) {
      const cls = pickWeighted(rng, cohort.classWeights);
      const edu = pickWeighted(rng, cohort.educationWeights);
      const access = pickWeighted(rng, cohort.accessWeights);
      const location = pickWeighted(rng, cohort.locationWeights);
      const occupation = cohort.occupations[Math.floor(rng() * cohort.occupations.length)];
      const age = inRange(rng, cohort.ageRange);

      const traits = {};
      for (const k of Object.keys(cohort.traits)) traits[k] = clamp(inRange(rng, cohort.traits[k]));

      const needs = {};
      for (const k of Object.keys(cohort.needs)) needs[k] = clamp(gauss(rng, cohort.needs[k][0], cohort.needs[k][1]));

      const primaryLens = pickWeighted(rng, cohort.lensWeights);
      const secondaryWeights = { ...cohort.lensWeights };
      delete secondaryWeights[primaryLens];
      const secondaryLens = pickWeighted(rng, secondaryWeights);

      // Bounded attention: how many page elements they take in before stopping
      const attentionBudget = clamp(2 + Math.round((traits.patience / 100) * 5 + (traits.techComfort / 100) * 2 + rng() * 1.4), 2, 10);

      agents.push({
        id: `a${String(index + 1).padStart(3, "0")}`,
        index,
        cohortId: cohort.id,
        cohortLabel: cohort.label,
        cohortColor: cohort.color,
        pains: cohort.pains,
        name: agentName(rng, cohort, i),
        age,
        occupation,
        stratification: { class: cls, education: edu, digitalAccess: access, location },
        traits,
        needs,
        lens: primaryLens,
        secondaryLens,
        attentionBudget,
      });
      index++;
    }
  }
  return agents;
}

export function cohortById(id) {
  return COHORTS.find((c) => c.id === id) || null;
}

export function lensById(id) {
  return LENSES.find((l) => l.id === id) || null;
}

export function labelFor(list, id) {
  return list.find((x) => x.id === id)?.label || id;
}

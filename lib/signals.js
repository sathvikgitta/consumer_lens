// Signals: distill a fetched page profile into the product-level properties
// the simulation reasons about. Everything is 0-100 (priceLevel stays -1..1).

function clamp(n, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, n));
}

export function pageSignals(profile) {
  const p = profile;
  const wc = Math.max(p.wordCount || 0, 1);

  // How much reading the first glance demands
  const textLoad = clamp(
    Math.min(wc / 18, 60) +
      Math.min(p.paragraphs.length * 2, 15) +
      Math.min(p.headings.length * 0.8, 10)
  );

  // Jargon + long sentences
  const complexity = clamp(
    p.jargonRatio * 70 +
      p.longSentenceRatio * 25 +
      Math.min(Math.max((p.avgSentenceWords - 14) * 1.2, 0), 15)
  );

  // Requests for data / money / commitment
  const sensitivity = clamp(
    (p.hasSignup ? 35 : 0) +
      Math.min(p.fields * 3.5, 30) +
      (p.forms > 0 ? 8 : 0) +
      Math.min(p.priceSignals.length * 2.5, 12) +
      (/otp|password|phone number|aadhaar|credit card|upi|bank/i.test(p.textAll) ? 15 : 0)
  );

  // Reviews, ratings, counters, testimonials
  const socialProof = clamp(Math.min(p.proofSignals.length * 22, 100));

  // Images, video, visual weight relative to text
  const visualRichness = clamp(
    Math.min((p.images / Math.max(wc / 100, 0.5)) * 10, 70) +
      p.videos * 12 +
      (p.imageAlts / Math.max(p.images, 1)) * 10
  );

  // Forms, fields, signup walls, typing
  const effortDemand = clamp(
    (p.hasSignup ? 22 : 0) +
      Math.min(p.forms * 14, 30) +
      Math.min(p.fields * 2.5, 25) +
      Math.min(textLoad * 0.18, 15)
  );

  // Is cost visible at a glance?
  const priceVisibility = clamp(
    p.priceSignals.length === 0 ? 0 : 45 + Math.min(p.priceSignals.length * 9, 40)
  );

  // Choice & control affordances: multiple CTAs, opt-outs, flexible plans
  const distinctCtas = p.ctas.length;
  const choiceOffered = clamp(
    (distinctCtas >= 4 ? 45 : distinctCtas === 3 ? 32 : distinctCtas === 2 ? 18 : 8) +
      (/no credit card|cancel anytime|skip|not now|maybe later|or continue with|choose a plan/i.test(p.textAll) ? 30 : 0) +
      (p.priceLevel === 0.1 ? 15 : 0)
  );

  // Who-is-behind-this cues
  const trustCues = clamp(
    Math.min(p.securitySignals.length * 14, 70) +
      (p.title ? 12 : 0) +
      (/https:/i.test(p.url || "") ? 10 : 0) +
      (/about|contact|team|company/i.test(p.textAll.slice(0, 4000)) ? 12 : 0)
  );

  // Dark patterns / pressure selling
  const urgency = clamp(Math.min(p.urgencySignals.length * 30, 100));

  // Does the page communicate what it is, clearly?
  const clearCtas = p.ctas.filter((c) => c.label.split(/\s+/).length <= 5).length;
  const clarity = clamp(
    (p.title ? 22 : 0) +
      (p.metaDescription ? 20 : 0) +
      (p.headings.length >= 2 ? 16 : p.headings.length === 1 ? 8 : 0) +
      (clearCtas >= 1 ? 20 : 0) +
      (p.headings.some((h) => h.text.length < 60) ? 10 : 0) -
      (p.avgSentenceWords > 28 ? 10 : 0)
  );

  return {
    textLoad,
    complexity,
    sensitivity,
    socialProof,
    visualRichness,
    effortDemand,
    priceVisibility,
    choiceOffered,
    trustCues,
    urgency,
    clarity,
    jargon: Math.round(p.jargonRatio * 100),
    premiumTone: Math.round(p.premiumTone * 100),
    wordCount: p.wordCount,
    priceLevel: p.priceLevel,
  };
}

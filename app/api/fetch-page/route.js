// Server-side page ingestion: fetch a URL and distill the raw HTML into a
// compact "page profile" — the only thing the 100 agents get to see. Agents
// are bounded-rationality evaluators, so what is *visible at first glance*
// (headings, buttons, prices, proof, forms) matters more than the full DOM.

import { NextResponse } from "next/server";
import * as cheerio from "cheerio";

export const runtime = "nodejs";
// Room for slow sites: internal fetch timeout is 15s; Vercel default may be lower.
export const maxDuration = 60;

const MAX_BYTES = 2_000_000;
const JARGON_WORDS = [
  "api", "sdk", "async", "render", "deploy", "config", "latency", "token", "endpoint",
  "schema", "cache", "queue", "pipeline", "infrastructure", "provision", "integrate",
  "optimise", "optimize", "algorithm", "encrypted", "metadata", "webhook", "runtime",
  "asynchronous", "scaling", "throughput", "parameter", "protocol", "backend", "frontend",
];
const PREMIUM_WORDS = /enterprise|premium|elite|exclusive|pro plan|advanced plan|institutional|bespoke|white.?glove/i;
const URGENCY_WORDS = /limited time|hurry|act now|offer expires|only today|last chance|expires in|countdown|don'?t miss|before it'?s gone|few spots|seats left/i;
const URGENCY_RX = URGENCY_WORDS;
const PRICE_RX = /(₹|Rs\.?|INR|\$|USD|€|£|\bfree\b|per month|\/mo\b|\/month|per year|\/yr\b|\/year|monthly plan|yearly plan|one.?time payment|pricing)/i;
const PROOF_RX = /(testimonial|review|rating|stars|trusted by|used by|customers|users worldwide|happy users|loved by|join(ed)? [0-9k,+]|\b[0-9][0-9,]*\+?\s*(users|customers|people|teams|students)|case stud|success stor|featured in|as seen in)/i;
const SECURITY_RX = /(privacy policy|terms of (service|use)|refund|cancel anytime|no credit card|secure|ssl|encrypted|gdpr|data safe|we never|100% safe|contact us|about us|support)/i;
const SIGNUP_RX = /(sign.?up|create account|register|get started|start (now|free|trial)|join now|subscribe|log.?in|sign.?in|request access|book a demo)/i;

function clean(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}

function collectCounted(textAll, rx) {
  const hits = [];
  const re = new RegExp(rx.source, "gi");
  let m;
  while ((m = re.exec(textAll)) && hits.length < 12) {
    const start = Math.max(0, m.index - 30);
    hits.push(clean(textAll.slice(start, m.index + m[0].length + 40)));
    if (m.index === re.lastIndex) re.lastIndex++;
  }
  return hits;
}

export async function POST(request) {
  let url = "";
  let manualText = null;
  try {
    const body = await request.json();
    url = String(body?.url || "").trim();
    manualText = body?.manualText ? String(body.manualText) : null;
    if (!manualText && !/^https?:\/\/[^\s]+\.[^\s]+/i.test(url)) {
      return NextResponse.json({ error: "Please provide a valid http(s) URL." }, { status: 422 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 422 });
  }

  if (manualText) return NextResponse.json(buildFromManual(manualText, url));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  let res;
  try {
    res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 ConsumerLensBot/1.0",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en",
      },
    });
  } catch (e) {
    clearTimeout(timer);
    const msg = e?.name === "AbortError"
      ? "The site took too long to respond (15s timeout)."
      : `Could not reach the site: ${e?.message || "network error"}`;
    return NextResponse.json({ error: msg }, { status: 422 });
  }
  clearTimeout(timer);

  if (!res.ok) {
    return NextResponse.json({ error: `The site responded with HTTP ${res.status}. Try a URL that loads in a normal browser.` }, { status: 422 });
  }
  const contentType = res.headers.get("content-type") || "";
  if (contentType && !/text\/html|application\/xhtml|text\/plain/i.test(contentType)) {
    return NextResponse.json({ error: `That URL returns "${contentType.split(";")[0]}", not a web page.` }, { status: 422 });
  }

  let html = "";
  try {
    const buf = await res.arrayBuffer();
    const slice = buf.byteLength > MAX_BYTES ? buf.slice(0, MAX_BYTES) : buf;
    html = new TextDecoder("utf-8", { fatal: false }).decode(slice);
  } catch {
    return NextResponse.json({ error: "Could not read the page content." }, { status: 422 });
  }

  return NextResponse.json(extractProfile(html, url));
}

function buildFromManual(text, url) {
  text = text.trim();
  if (text.length < 40) {
    return { error: "Pasted text is too short to simulate (need at least ~40 characters)." };
  }
  const paragraphs = text.split(/\n\s*\n|\r\n\s*\r\n|\n/).map(clean).filter((p) => p.length > 40).slice(0, 25);
  const firstLine = clean(text.split(/\n/)[0] || "").slice(0, 90);
  const profile = emptyProfile(url || "(pasted text)");
  profile.title = firstLine || "Pasted product description";
  profile.manual = true;
  profile.paragraphs = paragraphs;
  const words = text.split(/\s+/).filter(Boolean);
  profile.wordCount = words.length;
  profile.textAll = text;
  postProcess(profile, text);
  return profile;
}

function emptyProfile(url) {
  return {
    url,
    fetchedAt: new Date().toISOString(),
    title: "",
    metaDescription: "",
    headings: [],
    navLabels: [],
    ctas: [],
    paragraphs: [],
    priceSignals: [],
    proofSignals: [],
    securitySignals: [],
    urgencySignals: [],
    forms: 0,
    fields: 0,
    images: 0,
    videos: 0,
    imageAlts: 0,
    hasSignup: false,
    premiumTone: 0,
    jargonRatio: 0,
    avgSentenceWords: 0,
    longSentenceRatio: 0,
    wordCount: 0,
    textAll: "",
    priceLevel: -1,
    manual: false,
    extractionQuality: "thin",
  };
}

function extractProfile(html, url) {
  const profile = emptyProfile(url);
  const $ = cheerio.load(html);
  $("script, style, noscript, svg, iframe, template").remove();

  profile.title = clean($("title").first().text()).slice(0, 120);
  profile.metaDescription = clean(
    $('meta[name="description"]').attr("content") ||
      $('meta[property="og:description"]').attr("content") ||
      $('meta[name="twitter:description"]').attr("content") || ""
  ).slice(0, 240);

  $("h1, h2, h3, h4").each((i, el) => {
    if (profile.headings.length >= 40) return;
    const t = clean($(el).text());
    if (t.length > 2 && t.length < 160) profile.headings.push({ level: Number(el.tagName.slice(1)), text: t });
  });

  $("nav a, header a").each((i, el) => {
    if (profile.navLabels.length >= 18) return;
    const t = clean($(el).text());
    if (t && t.length < 40 && !profile.navLabels.includes(t)) profile.navLabels.push(t);
  });

  const ctaSeen = new Set();
  $("a, button, [role=button], input[type=submit]").each((i, el) => {
    if (profile.ctas.length >= 26) return;
    const t = clean($(el).text() || $(el).attr("value") || "");
    if (!t || t.length > 48) return;
    const key = t.toLowerCase();
    if (ctaSeen.has(key)) return;
    ctaSeen.add(key);
    profile.ctas.push({ label: t, kind: el.tagName === "button" || $(el).is("[role=button],input[type=submit]") ? "button" : "link" });
  });

  const paraSeen = [];
  $("p, blockquote").each((i, el) => {
    if (paraSeen.length >= 25) return;
    const t = clean($(el).text());
    if (t.length > 40) paraSeen.push(t.slice(0, 400));
  });
  profile.paragraphs = paraSeen;

  profile.forms = $("form").length;
  profile.fields = $("input, select, textarea").length;
  profile.images = $("img").length;
  profile.imageAlts = $("img[alt]").length;
  profile.videos = $("video").length + $("video source").length;

  const textAll = clean($("body").text());
  profile.textAll = textAll;
  postProcess(profile, textAll);
  return profile;
}

function postProcess(profile, textAll) {
  const words = textAll.split(/\s+/).filter(Boolean);
  profile.wordCount = profile.wordCount || words.length;

  profile.priceSignals = collectCounted(textAll, PRICE_RX);
  profile.proofSignals = collectCounted(textAll, PROOF_RX);
  profile.securitySignals = collectCounted(textAll, SECURITY_RX);
  profile.urgencySignals = collectCounted(textAll, URGENCY_RX);
  profile.hasSignup = SIGNUP_RX.test(textAll) || profile.ctas.some((c) => SIGNUP_RX.test(c.label));

  const premiumMatches = textAll.match(new RegExp(PREMIUM_WORDS.source, "gi")) || [];
  profile.premiumTone = Math.min(1, premiumMatches.length / 6);

  const lower = textAll.toLowerCase();
  let jargonHits = 0;
  for (const w of JARGON_WORDS) if (lower.includes(w)) jargonHits++;
  profile.jargonRatio = Math.min(1, jargonHits / 12);

  const sentences = textAll.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length > 3).slice(0, 400);
  if (sentences.length) {
    const lens = sentences.map((s) => s.split(/\s+/).length);
    profile.avgSentenceWords = Math.round(lens.reduce((a, b) => a + b, 0) / lens.length);
    profile.longSentenceRatio = Math.min(1, lens.filter((n) => n > 28).length / lens.length);
  }

  if (/\bfree\b|no credit card|100% free|forever free/i.test(textAll)) profile.priceLevel = 0.1;
  else if (/₹[0-9,]{3,}|\$[0-9,]{3,}|per month|\/mo\b|pricing|subscription/i.test(textAll)) profile.priceLevel = 0.75;
  else if (profile.priceSignals.length > 0) profile.priceLevel = 0.45;
  else profile.priceLevel = -1;

  const filled =
    (profile.title ? 1 : 0) +
    (profile.metaDescription ? 1 : 0) +
    (profile.headings.length >= 3 ? 1 : 0) +
    (profile.paragraphs.length >= 3 ? 1 : 0) +
    (profile.ctas.length >= 2 ? 1 : 0);
  profile.extractionQuality =
    profile.wordCount < 60 && profile.headings.length === 0
      ? "thin"
      : filled >= 4
        ? "full"
        : "partial";
  return profile;
}

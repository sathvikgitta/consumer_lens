# ConsumerLens

**Watch 100 simulated consumers experience your webpage — and see the meaning they walk away with.**

Paste a link. A population of 100 simulated consumers — students, old-age people, low-literacy users, herd-driven buyers, first-time smartphone users, urban professionals, deal-hunters, caregivers, privacy-aware skeptics and rural users on slow networks — each spends a bounded slice of attention on your page, scores their psychological needs, and constructs what your product *IS* for them.

Not usability verdicts. **Meaning-making.**

## What each agent carries

- **Social stratification** — income class, education, digital access, location, occupation, age
- **Needs profile** — existential, material, social, emotional and experience needs (0-100 intensities)
- **Seven traits** — reading comfort, tech comfort, patience, herd sensitivity, price sensitivity, trust in new apps, visual reliance
- **A bounded-rationality lens** — one of 8 attention filters: look & feel, functionality, social signaling, problem solving, price, trust & safety, effort, the crowd
- **An attention budget** — they *see only a slice* of the page, filtered by their lens and limited by their patience. What the page buries, most agents never meet.

## What the simulation measures

- **Self-Determination Theory (SDT)** — autonomy (*"I feel in control"*), competence (*"I could figure this out"*), relatedness (*"this is built for people like me"*)
- **PersonaLens scores** — comprehension, trust, friction, adoption intent
- **Need satisfaction** — how much of each need the page actually fed
- **Meaning clusters** — 10 recurring identity-level interpretations, e.g. *Tool of empowerment, Trusted helper, Daily companion, Status signal, Where my people are, Clever but useless, Beautiful but not for me, Something feels off, A place not built for me, A wall I could not enter*
- **Misreadings** — wrong beliefs caused by attention gaps. Expected output, not noise.

## The output

Population dot-grid (colour by cohort / lens / outcome / meaning), per-cohort SDT dashboard, meaning-cluster distribution with representative quotes, adoption funnel, researcher insights (exclusion gaps, funnel leaks, SDT starvation, dark-pattern effects), and a click-through dossier per agent: what they saw, every score, their first-person diary, frictions, misreadings, workarounds and word of mouth. Export everything as a Markdown report.

## Optional LLM synthesis

The simulation is 100% offline and deterministic (seeded RNG — same page, same result). Optionally add any OpenAI-compatible API key (OpenRouter / OpenAI / Groq / Z.ai / custom) in Settings: one extra call lets an LLM moderate a "focus group" over the aggregate — sharpened collective findings plus three composite stories. The key lives only in your browser's localStorage.

## Notes

- JS-rendered pages may extract little content (agents honestly react to the thin page) — use the paste-text fallback for those.
- Thin extraction is itself a finding: that is exactly what a first glance on a slow network sees.
- **Simulated consumers, not real ones.** Use ConsumerLens to sharpen hypotheses and questions for real user research — never to replace it.

## Stack

Next.js 16 (App Router) · React 19 · plain CSS · cheerio for extraction · zero client dependencies beyond React. Everything runs in one port; the page-fetch API is server-side, the simulation runs in your browser.

## Dev

```bash
npm install
npm run dev    # http://localhost:3000
npm test       # 14 engine tests (population, signals, simulation, clusters, insights, LLM helpers)
npm run build  # production build
```

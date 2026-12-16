# [Competitor A] vs [Competitor B] pages: drop-in for airbridge.io

Built to match the live `/en/compare/airbridge-vs-*` pages: the same Next.js App Router setup, the same `nhv2` wrapper,
and the same `va-*` component classes. The live site's existing CSS styles almost all of it.

## Files

| File | What it is |
|---|---|
| `src/content/vs-pages/<slug>.json` | **One file per pair.** Every claim, number and source. Adding a pair means adding a JSON file; no code changes. |
| `src/content/vs-pages/types.ts` | Typed schema for the JSON. |
| `src/content/vs-pages/index.ts` | `getVsSlugs()` / `getVsPage(slug)`: reads the JSON at build time. |
| `src/components/vs-page/VsComparePage.tsx` | Server component. Markup mirrors the compare pages: `header.hero.va-hero`, `section.section > .wrap.grid > .side + .main`, `va-fit`, `va-price`/`va-pcard`, `va-table-wrap`/`va-table`, `va-mid`, `va-links`, `va-stack`, `va-faq`, `section.final`. Also outputs Article, FAQPage and BreadcrumbList JSON-LD. |
| `src/components/vs-page/VsCostEstimator.tsx` | Client component: 3-way monthly cost calculator (A, B, Airbridge Core). |
| `src/components/vs-page/VsCostCurve.tsx` | Client component: cost-vs-volume line chart (A as a line, B as tier bands since it publishes no price, Airbridge under a stated assumption). Hover or arrow keys read values; "Show the numbers as a table" is the accessible view. |
| `src/components/vs-page/VsDeepSections.tsx` | Server components for the deep blocks: plan-coverage stacked bars + full plan-by-plan feature grid, B's packages and add-ons, tier ladders (deep linking, ad spend), "what's billed" matrix with B's own invoice example, SDK/platform grid. All optional: a pair JSON without `coverage`, `packages`, `ladders`, `billing` or `platforms` just skips that section. |
| `src/components/vs-page/VsToc.tsx` | Client component: section nav. Desktop: sticky in the left column with the current section highlighted. Mobile: sticky chip strip at the top. Set `--vsp-top` in `vs-page.css` to your sticky header height (88px desktop / 56px mobile by default). The page switches the `.nhv2` wrapper from `overflow-x: hidden` to `clip`, which looks the same but lets sticky work. |
| `src/content/vs-pages/links.ts` | Drops "Related" links to pair pages that don't have a JSON file yet, so a page never links to a 404. Used by `getVsPage`. |
| `src/content/vs-pages/pricing-math.ts` | Shared list-price math used by both the calculator and the chart, so they always agree. |
| `src/components/vs-page/VsAiSummary.tsx` | Client component: "Summarize this page with ChatGPT / Claude / Gemini / Perplexity" (same `?q=` links as the site footer; Gemini copies the prompt, since it has no prefill URL). |
| `src/content/vs-pages/airbridge.ts` | Airbridge Core price, included data points, overage and the data-point formula from airbridge.io/pricing. Shared by every pair: change the price once here. |
| `src/components/vs-page/vs-page.css` | **Only the new pieces** (glance table, estimator, 3-column deep-dive list, sources list), using the existing `--ink`, `--line`, `--accent`, `--display`, `--mono` tokens and scoped under `.nhv2`. |
| `src/app/[locale]/(vs)/[vsSlug]/page.tsx` | Route `/en/<a>-vs-<b>`: `generateStaticParams`, `generateMetadata` (canonical, OG) and `dynamicParams = false`. |
| `tools/preview/*` | Renders the real component to one static HTML file with the live airbridge.io CSS inlined, for review without running the app. |

## Implementing in the airbridge.io repo

1. Copy `src/content/vs-pages`, `src/components/vs-page` and the route folder into the same paths. Adjust the `@/` alias if it differs.
2. In `page.tsx`, pass the same `next/font` classes the compare pages use (`--font-nhv2-display` / `-mono` / `-sans`) as `fontClassName`. There's a TODO marking the spot.
3. Make sure the nhv2 + compare-page stylesheet is loaded on this route, the same way `/en/compare/*` loads it. `.reveal` animations are inert until your existing reveal script adds `is-armed`/`in`; without it, content just shows.
4. Swap the class names in `VsComparePage.tsx` if your internal compare component exposes them under different names. The markup was copied from the rendered page.
5. Signup links use `?from=en_vs_<slug>_<position>&selected_plan=ABR_CORE`, following the compare pages' `from=` pattern.

## Preview locally

```bash
npm i -D esbuild react react-dom
```

```bash
node tools/preview/build.mjs appsflyer-vs-adjust
```

This writes `tools/preview/out/appsflyer-vs-adjust.html`.

## Content rules used for every pair

- Every fact comes from the vendor's **own** pricing page, help center or developer docs, listed in `sources`. Third-party estimates are not used.
- If a fact can't be tied to a plan tier, the page says so ("ask the vendor") rather than guessing.
- Airbridge shows up as a highlighted price option, orange 14-day-trial CTAs, and short inline nudges. Every Airbridge claim uses airbridge.io/pricing figures, and savings are only shown when the calculator inputs support them.
- No years in visible copy (timeless). `lastVerifiedIso` only feeds `dateModified` in JSON-LD.
- Charts use one fixed series colour per vendor (A blue, Airbridge orange, B aqua), checked for colour-blind separation, and every chart has direct labels plus a table view.
- A vendor that publishes no price is never drawn as a price line; it appears as tier bands or "Quote".
- Section topics come from the GSC query intents for the pair (e.g. pricing, deep linking, SKAN 4, AI, gaming, fintech, small team).

## SEO / AEO rules for every pair

- **H1** is the pair name only; the small label above it is a `<p>`, not part of the H1.
- **H2s use the words people search**: "AppsFlyer vs Adjust pricing", "Adjust pricing plans", "AppsFlyer vs Adjust: FAQ", and scenario titles phrased as questions ("Which is better for a small marketing team?").
- **A one-sentence verdict** (`summary.verdict`) sits at the top of the summary, so search and AI answers can quote it.
- **Meta description**: 155 characters or fewer.
- **Byline + disclosure**: `author` (name, role, profile URL; also `Article.author` in JSON-LD) and a one-line `disclosure` that Airbridge competes with both.
- **Signup CTAs**: 7 per page (hero, summary, calculator, pricing card, mid, final, mobile sticky). Inline Airbridge notes link to Airbridge product pages, glossary or Help Center docs (`airbridgeLink`), not signup.
- **Internal links**: glossary terms and product pages inline (`<a href="/en/...">` in JSON text; only airbridge.io paths and help.airbridge.io are rendered as links), plus the existing compare pages and blog posts on the same topic in `related`.
- **Existing blog post on the same pair**: link to it from `related`, and add a link back from the blog post to the new page so the two don't compete.

## Which pairs to publish

Publish a pair only if all three are true:

1. **Demand**: some search evidence (GSC impressions or autocomplete) for the pair, or it's P1 in the sheet.
2. **Pricing data**: at least one vendor publishes a price, plan limits or billing rules you can cite.
3. **Plan detail**: you can fill the feature table with plan-level facts from official docs for both vendors.

Optional blocks (`costCurve`, `coverage`, `packages`, `ladders`, `billing`, `platforms`) are filled only when the vendors publish that data; leave them out rather than pad them. In practice this means the 28 P1 pairs first, then P2 pairs one by one; most P3 pairs don't meet rule 2 or 3.

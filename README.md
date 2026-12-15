# [Competitor A] vs [Competitor B] pSEO pages

Static comparison pages styled after airbridge.io's `/en/compare/*` design system
(Geist display, Manrope body, Geist Mono labels, `#fbfaf7` background, `#3e5bf2` accent,
gradient two-line headings, left-hand section labels).

```
data/pairs/<slug>.json   one file per pair: every claim, number and source lives here
templates/vs.html.j2     shared Jinja2 template (design + estimator + JSON-LD)
build.py                 renders data -> dist/en/<slug>/index.html
```

Build:

```bash
python3 build.py                      # all pairs
python3 build.py appsflyer-vs-adjust  # one pair
```

Each page includes: hero with an at-a-glance table, "choose A if / choose B if",
pricing cards, an interactive first-year cost estimator, a sourced feature table,
deep-dive sections, use-case answers built from real GSC query intents, an FAQ
(with FAQPage JSON-LD), related comparisons, and a disclosed Airbridge option.

Sample: `appsflyer-vs-adjust` (P1, 380 L3M pairwise impressions).
Facts checked December 15, 2026 against appsflyer.com/pricing, adjust.com/pricing and help.adjust.com.

import type { ReactNode } from "react";
import type { AbLink, Heading, VsPage } from "@/content/vs-pages/types";
import { AIRBRIDGE } from "@/content/vs-pages/airbridge";
import VsCostEstimator from "./VsCostEstimator";
import VsAiSummary from "./VsAiSummary";
import VsCostCurve from "./VsCostCurve";
import VsToc, { type TocGroup } from "./VsToc";
import { Billing, CoverageChart, FeatureGrid, Ladders, Packages, Platforms, TableCell } from "./VsDeepSections";
import "./vs-page.css";

// Markup follows the live /en/compare/airbridge-vs-* pages (nhv2 wrapper, section.section > .wrap.grid > .side + .main,
// va-* components), so the site's CSS applies. `.vsp` adds the readability layer, orange CTAs, summary, tier badges.

function Arrow() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Check() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="7.25" stroke="url(#ig)" strokeWidth="1.1" />
      <path d="m5 8.2 2 2 4-4.4" stroke="#3E5BF2" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Renders <b>bold</b> and <a href="...">links</a> from content safely (no innerHTML).
 *  Links are allowed only to airbridge.io paths (/...) and the Airbridge Help Center. */
const SAFE_HREF = /^(\/[a-z0-9\-/]*|https:\/\/help\.airbridge\.io\/[a-z0-9\-/]*)$/;
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(<b>.*?<\/b>|<a href="[^"]*">.*?<\/a>)/g).map((s, i) => {
        if (s.startsWith("<b>")) return <b key={i}>{s.slice(3, -4)}</b>;
        const m = /^<a href="([^"]*)">(.*?)<\/a>$/.exec(s);
        if (m) return SAFE_HREF.test(m[1]) ? <a key={i} className="vsp-inl" href={m[1]}>{m[2]}</a> : m[2];
        return s;
      })}
    </>
  );
}
const plain = (t: string) => t.replace(/<[^>]+>/g, "");

function H2({ grad, rest }: Heading) {
  return (
    <h2 className="reveal d1">
      <span className="grad">{grad}</span> <br />
      {rest}
    </h2>
  );
}

function Section({ id, label, light, children }: { id?: string; label: string; light?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={light ? "section dl-light" : "section"}>
      <div className="wrap grid">
        <div className="side reveal">
          <span className="label">{label}</span>
        </div>
        <div className="main">{children}</div>
      </div>
    </section>
  );
}

/** The orange "Start free for 14 days" button used everywhere. */
function TrialButton({ slug, pos, small, label }: { slug: string; pos: string; small?: boolean; label?: string }) {
  return (
    <a className={small ? "btn vsp-btn-orange sm" : "btn vsp-btn-orange"} target="_blank" rel="noopener noreferrer" href={AIRBRIDGE.signup(slug, pos)}>
      {label ?? `Start free for ${AIRBRIDGE.trialDays} days`}
      <span className="ic">
        <Arrow />
      </span>
    </a>
  );
}

/** Small inline Airbridge note. Links to an Airbridge page or help doc (not signup), so the page keeps
 *  a handful of signup CTAs and gains internal links. */
function Nudge({ link, children }: { link?: AbLink; children: ReactNode }) {
  const l = link ?? { href: AIRBRIDGE.pricingUrl, text: "See Airbridge pricing" };
  const ext = l.href.startsWith("http");
  return (
    <p className="vsp-nudge reveal d2">
      <span className="vsp-nudge-mark" aria-hidden="true">A</span>
      <span>{children}</span>
      <a href={l.href} {...(ext ? { target: "_blank", rel: "noopener" } : {})}>
        {l.text} <Arrow />
      </a>
    </p>
  );
}

export function vsJsonLd(p: VsPage) {
  const url = `https://www.airbridge.io/${p.locale}/${p.slug}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: p.seo.title,
      description: p.seo.description,
      dateModified: p.lastVerifiedIso,
      mainEntityOfPage: url,
      ...(p.author
        ? {
            author: {
              "@type": "Person",
              name: p.author.name,
              ...(p.author.role ? { jobTitle: p.author.role } : {}),
              ...(p.author.url ? { url: p.author.url, sameAs: [p.author.url] } : {}),
              worksFor: { "@type": "Organization", name: "Airbridge", url: "https://www.airbridge.io" },
            },
          }
        : {}),
      publisher: { "@type": "Organization", name: "Airbridge", url: "https://www.airbridge.io" },
      about: [p.a, p.b].map((v) => ({ "@type": "SoftwareApplication", name: v.name, applicationCategory: "BusinessApplication", url: `https://${v.site}` })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: plain(f.a) } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `https://www.airbridge.io/${p.locale}` },
        { "@type": "ListItem", position: 2, name: "Compare", item: `https://www.airbridge.io/${p.locale}/compare` },
        { "@type": "ListItem", position: 3, name: `${p.a.name} vs ${p.b.name}`, item: url },
      ],
    },
  ];
}

export default function VsComparePage({ page: p, fontClassName = "" }: { page: VsPage; fontClassName?: string }) {
  const { a, b, slug } = p;
  const addon = p.estimator?.airbridge === "addon";
  const pageUrl = `https://www.airbridge.io/${p.locale}/${slug}`;
  const opt = (on: unknown, id: string, t: string): [string, string][] => (on ? [[id, t]] : []);
  const ddId = (label: string) => "dd-" + label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const toc: TocGroup[] = [
    {
      title: "Compare",
      items: [
        ["fit", "Which fits"],
        ["table", "Side by side"],
        ...opt(p.coverage, "features", `${(p.coverage?.vendor === "b" ? b : a).name} plans`),
        ...opt(p.packages, "packages", `${(p.packages?.vendor === "a" ? a : b).name} plans`),
        ...opt(p.ladders, "tiers", p.ladders?.label ?? ""),
        ...opt(p.platforms, "platforms", "SDKs & platforms"),
        ...p.deepDives.map((d): [string, string] => [ddId(d.label), d.label]),
        ["usecases", "By use case"],
      ],
    },
    {
      title: "Cost",
      items: [
        ...opt(p.estimator, "cost", "Cost calculator"),
        ...opt(p.costCurve, "curve", "Cost curve"),
        ["pricing", "Pricing"],
        ...opt(p.billing, "billing", "What's billed"),
      ],
    },
    { title: "More", items: [["faq", "FAQ"], ["related", "Related"], ["sources", "Sources"]] },
  ];

  return (
    <>
      {vsJsonLd(p).map((ld, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      ))}

      <div className={`nhv2 dlp vap vsp ${fontClassName}`}>
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <defs>
            <linearGradient id="ig" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#93A6D8" />
              <stop offset="1" stopColor="#4A5FD6" />
            </linearGradient>
          </defs>
        </svg>

        {/* HERO */}
        <header className="hero va-hero vsp-hero">
          <div className="deco glow g-hero" aria-hidden="true" />
          <div className="wrap hero-c">
            <nav className="vsp-crumbs" aria-label="Breadcrumb">
              <a href={`/${p.locale}`}>Home</a> / <a href={`/${p.locale}/compare`}>Compare</a> / {a.name} vs {b.name}
            </nav>
            <p className="va-h1 vsp-eyebrow">
              <span className="label reveal">{p.hero.label}</span>
            </p>
            <h1 className="vsp-h1">
              <span className="va-h1-main reveal d1">
                <span className="grad">{p.hero.heading.grad}</span> <br />
                {p.hero.heading.rest}
              </span>
            </h1>
            <p className="lede reveal d2">{p.hero.lede}</p>
            {p.author && (
              <p className="vsp-byline reveal d2">
                Written by{" "}
                {p.author.url ? (
                  <a href={p.author.url} rel="author noopener" target="_blank">
                    {p.author.name}
                  </a>
                ) : (
                  <b>{p.author.name}</b>
                )}
                {p.author.role && <span>, {p.author.role}</span>}
              </p>
            )}
            {p.disclosure && <p className="vsp-disclosure reveal d2">{p.disclosure}</p>}
            <div className="vsp-hero-cta reveal d3">
              <a className="btn vsp-btn-ghost" href="#table">
                See the side-by-side
              </a>
              <TrialButton slug={slug} pos="hero" />
            </div>
            <p className="vsp-fine reveal d3">Airbridge Core: from ${AIRBRIDGE.priceFrom}/month · No sales call · Cancel anytime</p>
          </div>
        </header>

        {/* SUMMARY + AI SUMMARIZE */}
        <section className="vsp-summary-sec">
          <div className="wrap">
            <div className="vsp-summary reveal">
              <div className="vsp-summary-head">
                <h2>Summary</h2>
                <VsAiSummary prompt={p.summary.aiPrompt} pageUrl={pageUrl} />
              </div>
              {p.summary.verdict && (
                <p className="vsp-verdict">
                  <Rich text={p.summary.verdict} />
                </p>
              )}
              <ul className="vsp-summary-list">
                {p.summary.bullets.map((x, i) => (
                  <li key={i}>
                    <Rich text={x} />
                  </li>
                ))}
              </ul>
              <div className="vsp-strip">
                <div>
                  <span className="vsp-strip-co">{a.name}</span>
                  <b>{p.priceStrip.a.big}</b>
                  <span>{p.priceStrip.a.small}</span>
                </div>
                <div>
                  <span className="vsp-strip-co">{b.name}</span>
                  <b>{p.priceStrip.b.big}</b>
                  <span>{p.priceStrip.b.small}</span>
                </div>
                <div className="ab">
                  <span className="vsp-strip-co">Airbridge Core</span>
                  <b>${AIRBRIDGE.priceFrom}/mo</b>
                  <span>flat, 500K data points included</span>
                  <a href={AIRBRIDGE.signup(slug, "summary")} target="_blank" rel="noopener noreferrer">
                    Start free for {AIRBRIDGE.trialDays} days <Arrow />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BODY: sticky section nav in the left column, sections in the main column */}
        <div className="wrap grid vsp-body">
          <aside className="side vsp-aside">
            <VsToc groups={toc} />
          </aside>
          <div className="main vsp-flow">
        {/* WHICH FITS */}
        <Section id="fit" label="Which fits you">
          <H2 {...p.fit.heading} />
          <div className="va-fit vsp-fit reveal d2">
            {[{ v: a, pts: p.fit.aPoints }, { v: b, pts: p.fit.bPoints }].map(({ v, pts }) => (
              <div className="va-fit-col" key={v.name}>
                <h3>Choose {v.name} if you…</h3>
                <ul>
                  {pts.map((x) => (
                    <li key={x}>
                      <Check />
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="va-both reveal d2">
            <span className="eb">Both support</span>
            <div className="dl-pills">
              {p.fit.both.map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
          </div>
          <Nudge link={p.fit.airbridgeLink}>
            {p.fit.neither}{" "}
            <b>{addon ? `Airbridge Core adds attribution from $${AIRBRIDGE.priceFrom} a month.` : `Airbridge Core starts at $${AIRBRIDGE.priceFrom} a month.`}</b>
          </Nudge>
        </Section>

        {/* FEATURE TABLE */}
        <Section id="table" label="Side by side">
          <H2 {...p.table.heading} />
          <div className="vsp-legend reveal d2" aria-label="Badge legend">
            <span className="vsp-tier all">All plans</span>
            <span className="vsp-tier paid">Paid plan</span>
            <span className="vsp-tier top">Enterprise only</span>
            <span className="vsp-tier addon">Paid add-on</span>
          </div>
          <div className="va-table-wrap vsp-table reveal d2">
            <table className="va-table">
              <thead>
                <tr>
                  <th scope="col"><span className="sr-only">Feature</span></th>
                  <th scope="col">{a.name}</th>
                  <th scope="col">{b.name}</th>
                </tr>
              </thead>
              <tbody>
                {p.table.rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">{r.label}</th>
                    <td data-label={a.name}>
                      <TableCell c={r.a} />
                    </td>
                    <td data-label={b.name}>
                      <TableCell c={r.b} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="vsp-note">{p.table.sourcesNote}</p>
        </Section>

        {/* FEATURE DEPTH (A's plan grid) */}
        {p.coverage && (
          <Section id="features" label={p.coverage.label}>
            <H2 {...p.coverage.heading} />
            <p className="lede reveal d2">{p.coverage.lede}</p>
            <CoverageChart cov={p.coverage} vendor={(p.coverage.vendor === "b" ? b : a).name} />
            <FeatureGrid cov={p.coverage} vendor={(p.coverage.vendor === "b" ? b : a).name} />
            <p className="vsp-note">{p.coverage.note}</p>
          </Section>
        )}

        {/* B's packages + add-ons */}
        {p.packages && (
          <Section id="packages" label={p.packages.label}>
            <H2 {...p.packages.heading} />
            <p className="lede reveal d2">{p.packages.lede}</p>
            <Packages pk={p.packages} />
            <p className="vsp-note">{p.packages.note}</p>
          </Section>
        )}

        {/* TIER LADDERS */}
        {p.ladders && (
          <Section id="tiers" label={p.ladders.label}>
            <H2 {...p.ladders.heading} />
            <p className="lede reveal d2">
              <Rich text={p.ladders.lede} />
            </p>
            <Ladders ld={p.ladders} />
            {p.ladders.airbridgeNote && (
              <Nudge link={p.ladders.airbridgeLink}>
                {p.ladders.airbridgeNote}
              </Nudge>
            )}
          </Section>
        )}

        {/* PLATFORMS */}
        {p.platforms && (
          <Section id="platforms" label={p.platforms.label}>
            <H2 {...p.platforms.heading} />
            <Platforms pf={p.platforms} aName={a.name} bName={b.name} />
            <p className="vsp-note">{p.platforms.note}</p>
          </Section>
        )}

        {/* DEEP DIVES */}
        {p.deepDives.map((d) => (
          <Section id={ddId(d.label)} label={d.label} key={d.label}>
            <H2 {...d.heading} />
            <p className="lede reveal d2">
              <Rich text={d.lede} />
            </p>
            <ul className="va-links vsp-dd reveal d2">
              {d.items.map((it) => (
                <li key={it.title}>
                  <b>{it.title}</b>
                  <span>{it.text}</span>
                </li>
              ))}
            </ul>
            {d.airbridgeNote && (
              <Nudge link={d.airbridgeLink}>
                {d.airbridgeNote}
              </Nudge>
            )}
          </Section>
        ))}

        {/* SCENARIOS */}
        <Section id="usecases" label="By use case">
          <H2 {...p.scenarios.heading} />
          <div className="va-stack vsp-stack reveal d2">
            {p.scenarios.items.map((s) => (
              <div key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* MID CTA */}
        <section className="section dl-light va-mid-sec">
          <div className="wrap">
            <div className="va-mid vsp-mid reveal">
              <div>
                <span className="eb">{addon ? `Running ${a.name} or ${b.name}?` : "Paying per conversion?"}</span>
                <h2>
                  {addon
                    ? `Add ad attribution for $${AIRBRIDGE.priceFrom} a month.`
                    : `Measure your main ad channels for $${AIRBRIDGE.priceFrom} a month.`}
                </h2>
                <p>
                  {addon
                    ? `Airbridge Core measures ${AIRBRIDGE.channels} campaigns and connects up to two of RevenueCat, Adapty and Superwall, so subscription revenue lands next to the ad that drove it. No sales call, no annual contract.`
                    : `Airbridge Core measures ${AIRBRIDGE.channels} campaigns, with deep links, SKAN 4 and subscription revenue included. No sales call, no annual contract.`}
                </p>
              </div>
              <div className="cta">
                <TrialButton slug={slug} pos="mid" />
                <span className="vsp-fine">No data point limits during the trial</span>
              </div>
            </div>
          </div>
        </section>

        {/* COST CALCULATOR (client island) */}
        {p.estimator && (
          <Section id="cost" label="Cost at your volume">
            <H2 {...p.estimator.heading} />
            <p className="lede reveal d2">{p.estimator.lede}</p>
            <VsCostEstimator
              config={p.estimator}
              aName={a.name}
              bName={b.name}
              signupHref={AIRBRIDGE.signup(slug, "calculator")}
            />
            <p className="vsp-note">{p.estimator.footnote}</p>
          </Section>
        )}

        {/* COST CURVE */}
        {p.costCurve && p.estimator && (
          <Section id="curve" label={p.costCurve.label}>
            <H2 {...p.costCurve.heading} />
            <p className="lede reveal d2">{p.costCurve.lede}</p>
            <VsCostCurve est={p.estimator} curve={p.costCurve} aName={a.name} bName={b.name} />
            <p className="vsp-note">{p.costCurve.footnote}</p>
          </Section>
        )}

        {/* PRICING CARDS (A, B + Airbridge) */}
        <Section id="pricing" label="Pricing">
          <H2 {...p.pricing.heading} />
          <p className="lede reveal d2">{p.pricing.lede}</p>
          <div className="vsp-price reveal d2">
            {p.pricing.cards.map((c) => (
              <div className="va-pcard" key={c.co}>
                <span className="co">{c.co}</span>
                <div className="va-big">
                  {c.big}
                  <small>{c.small}</small>
                </div>
                <dl>
                  {c.rows.map(([dt, dd]) => (
                    <div key={dt}>
                      <dt>{dt}</dt>
                      <dd>{dd}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
            <div className="va-pcard ab vsp-pcard-ab">
              <span className="vsp-flag">Flat monthly price</span>
              <span className="co">Airbridge Core</span>
              <div className="va-big">
                ${AIRBRIDGE.priceFrom}
                <small>/ month</small>
              </div>
              <dl>
                <div>
                  <dt>Free start</dt>
                  <dd>{AIRBRIDGE.trialDays}-day trial with no data point limits</dd>
                </div>
                <div>
                  <dt>Included</dt>
                  <dd>
                    Unlimited attribution. 500,000 data points a month, then $0.0001 each (
                    <a className="vsp-inl" href={AIRBRIDGE.usageDoc} target="_blank" rel="noopener">
                      how usage is counted
                    </a>
                    )
                  </dd>
                </div>
                <div>
                  <dt>Channels</dt>
                  <dd>{AIRBRIDGE.channels}</dd>
                </div>
                <div>
                  <dt>Also included</dt>
                  <dd>Deferred deep links, SKAN 4, subscription revenue from {AIRBRIDGE.integrations}</dd>
                </div>
              </dl>
              <TrialButton slug={slug} pos="pricing" small />
            </div>
          </div>
          <p className="vsp-note">{p.pricing.footnote}</p>
        </Section>

        {/* WHAT'S BILLED */}
        {p.billing && (
          <Section id="billing" label={p.billing.label}>
            <H2 {...p.billing.heading} />
            <p className="lede reveal d2">{p.billing.lede}</p>
            <Billing bl={p.billing} aName={a.name} bName={b.name} />
            {p.billing.airbridgeNote && (
              <Nudge link={p.billing.airbridgeLink}>
                {p.billing.airbridgeNote}
              </Nudge>
            )}
          </Section>
        )}

        {/* FAQ */}
        <Section id="faq" label="FAQ" light>
          <h2 className="reveal d1">
            {a.name} vs {b.name}: FAQ
          </h2>
          <div className="va-faq vsp-faq reveal d2">
            {p.faq.map((f, i) => (
              <details key={f.q} open={i < 2}>
                <summary>
                  <h3>{f.q}</h3>
                  <span aria-hidden="true">+</span>
                </summary>
                <p>
                  <Rich text={f.a} />
                </p>
              </details>
            ))}
          </div>
        </Section>

        {/* RELATED */}
        <Section id="related" label="Related">
          <h2 className="reveal d1">Related comparisons and guides.</h2>
          <ul className="va-links va-detail reveal d2">
            {p.related.map((r) => (
              <li key={r.href}>
                <a className="link" href={r.href}>
                  {r.label} <span>→</span>
                </a>
                <span>{r.desc}</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* SOURCES */}
        <Section id="sources" label="Sources">
          <details className="vsp-sources-box">
            <summary>
              <h2>Sources: {p.sources.length} official pages</h2>
              <span aria-hidden="true">+</span>
            </summary>
            <ol className="vsp-sources">
              {p.sources.map((s) => (
                <li key={s.url}>
                  <a className="link" href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.label}
                  </a>
                </li>
              ))}
            </ol>
          </details>
          <p className="vsp-note">
            From each vendor's own pricing pages, help center and developer docs. Plans change, so confirm current terms with each vendor.{" "}
            {a.name} and {b.name} are trademarks of their owners. Airbridge publishes this comparison.
          </p>
        </Section>

          </div>
        </div>

        {/* FINAL CTA */}
        <section className="final reveal vsp-final">
          <span className="va-final-eb">Still comparing?</span>
          <h2>
            <span className="grad">Try Airbridge on your own app</span> <br />
            before you sign anything.
          </h2>
          <p className="lede">See campaigns, trials and subscription revenue in one place. From ${AIRBRIDGE.priceFrom} a month after the trial.</p>
          <div className="cta">
            <TrialButton slug={slug} pos="bottom" />
            <span className="fine">{AIRBRIDGE.trialDays} days free · No sales call · Cancel anytime</span>
          </div>
        </section>

        {/* Mobile sticky CTA */}
        <div className="vsp-sticky">
          <span>
            <b>Airbridge Core</b> from ${AIRBRIDGE.priceFrom}/mo
          </span>
          <TrialButton slug={slug} pos="sticky" small label={`${AIRBRIDGE.trialDays} days free`} />
        </div>
      </div>
    </>
  );
}

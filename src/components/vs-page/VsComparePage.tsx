import type { VsPage } from "@/content/vs-pages/types";
import VsCostEstimator from "./VsCostEstimator";
import "./vs-page.css";

// Markup mirrors the live /en/compare/airbridge-vs-* pages:
//   <div class="nhv2 dlp vap {font variables}"> → header.hero.va-hero → section.section > .wrap.grid > .side + .main
// It reuses the existing nhv2 / va-* classes, so it inherits the site's CSS.
// Only the parts the compare pages don't have (glance table, estimator, deep-dive list) are in vs-page.css.

const SIGNUP = "https://app.airbridge.io/signup";
const signup = (slug: string, pos: string) =>
  `${SIGNUP}?from=en_vs_${slug.replace(/-/g, "_")}_${pos}&selected_plan=ABR_CORE`;

function Arrow() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="7.25" stroke="url(#ig)" strokeWidth="1.1" />
      <path d="m5 8.2 2 2 4-4.4" stroke="#3E5BF2" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function H2({ grad, rest }: { grad: string; rest: string }) {
  return (
    <h2 className="reveal d1">
      <span className="grad">{grad}</span> <br />
      {rest}
    </h2>
  );
}

function Section({ label, light, children }: { label: string; light?: boolean; children: React.ReactNode }) {
  return (
    <section className={light ? "section dl-light" : "section"}>
      <div className="wrap grid">
        <div className="side reveal">
          <span className="label">{label}</span>
        </div>
        <div className="main">{children}</div>
      </div>
    </section>
  );
}

function CtaButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className="btn btn-primary btn-lg" target="_blank" rel="noopener noreferrer" href={href}>
      {children}
      <span className="ic">
        <Arrow />
      </span>
    </a>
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
      publisher: { "@type": "Organization", name: "Airbridge", url: "https://www.airbridge.io" },
      about: [p.a, p.b].map((v) => ({ "@type": "SoftwareApplication", name: v.name, applicationCategory: "BusinessApplication", url: `https://${v.site}` })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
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
  const { a, b } = p;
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
        <header className="hero va-hero">
          <div className="deco glow g-hero" aria-hidden="true" />
          <div className="deco streak" aria-hidden="true" />
          <div className="wrap hero-c">
            <h1 className="va-h1">
              <span className="label reveal">{p.hero.label}</span>{" "}
              <span className="va-h1-main reveal d1">
                <span className="grad">{p.hero.heading.grad}</span> <br />
                {p.hero.heading.rest}
              </span>
            </h1>
            <p className="lede reveal d2">{p.hero.lede}</p>
            <div className="cta reveal d3">
              <a className="btn btn-primary btn-lg" href="#cost">
                Estimate your first-year cost
                <span className="ic">
                  <Arrow />
                </span>
              </a>
              <span className="fine">Last verified {p.lastVerified} · Sources listed below</span>
              <ul className="dl-pills va-proof">
                {p.hero.pills.map((x) => (
                  <li key={x}>
                    <span>{x}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card va-hcard vsp-glance reveal d3">
              <span className="eb">At a glance</span>
              <table className="vsp-glance-t">
                <thead>
                  <tr>
                    <th scope="col"><span className="sr-only">Item</span></th>
                    <th scope="col">{a.name}</th>
                    <th scope="col">{b.name}</th>
                  </tr>
                </thead>
                <tbody>
                  {p.hero.glance.map((g) => (
                    <tr key={g.label}>
                      <th scope="row">{g.label}</th>
                      <td data-label={a.name}>{g.a}</td>
                      <td data-label={b.name}>{g.b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="va-note">
                <span className="ci" aria-hidden="true">i</span>
                <p>
                  <strong>{p.hero.note.strong}</strong> {p.hero.note.text}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* WHICH FITS */}
        <Section label="Which fits you">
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
          <p className="va-punch reveal d2">{p.fit.punch}</p>
        </Section>

        {/* PRICING */}
        <Section label="What you'll pay">
          <H2 {...p.pricing.heading} />
          <p className="lede reveal d2">{p.pricing.lede}</p>
          <div className="va-price reveal d2">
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
          </div>
          <p className="va-small va-revnote reveal d2">{p.pricing.footnote}</p>
        </Section>

        {/* COST ESTIMATOR (client island) */}
        {p.estimator && (
          <section className="section" id="cost">
            <div className="wrap grid">
              <div className="side reveal">
                <span className="label">Cost at your volume</span>
              </div>
              <div className="main">
                <H2 {...p.estimator.heading} />
                <p className="lede reveal d2">{p.estimator.lede}</p>
                <VsCostEstimator config={p.estimator} aName={a.name} bName={b.name} />
                <p className="va-small va-revnote">{p.estimator.footnote}</p>
              </div>
            </div>
          </section>
        )}

        {/* FEATURE TABLE */}
        <Section label="Side by side">
          <H2 {...p.table.heading} />
          <div className="va-table-wrap reveal d2">
            <table className="va-table">
              <thead>
                <tr>
                  <th scope="col"><span className="sr-only">Feature</span></th>
                  <th scope="col">{a.name}</th>
                  <th scope="col">{b.name}</th>
                </tr>
              </thead>
              <tbody>
                {p.table.rows.map(([label, av, bv]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    <td data-label={a.name}>{av}</td>
                    <td data-label={b.name}>{bv}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="va-sources reveal d2">
            <b>Last verified: {p.lastVerified}</b> · {p.table.sourcesNote}
          </p>
        </Section>

        {/* MID CTA: Airbridge as a disclosed third option */}
        <section className="section dl-light va-mid-sec">
          <div className="wrap">
            <div className="va-mid reveal">
              <div>
                <span className="eb">{p.airbridge.eb}</span>
                <h2>{p.airbridge.title}</h2>
                <p>{p.airbridge.body}</p>
              </div>
              <div className="cta">
                <CtaButton href={signup(p.slug, "mid")}>Start free for 14 days</CtaButton>
                <span className="fine">{p.airbridge.fine}</span>
              </div>
            </div>
          </div>
        </section>

        {/* DEEP DIVES */}
        {p.deepDives.map((d) => (
          <Section label={d.label} key={d.label}>
            <H2 {...d.heading} />
            <p className="lede reveal d2">{d.lede}</p>
            <ul className="va-links vsp-dd reveal d2">
              {d.items.map((i) => (
                <li key={i.title}>
                  <b>{i.title}</b>
                  <span>{i.text}</span>
                </li>
              ))}
            </ul>
          </Section>
        ))}

        {/* SCENARIOS (reuses .va-stack) */}
        <Section label="By use case">
          <H2 {...p.scenarios.heading} />
          <div className="va-stack reveal d2">
            {p.scenarios.items.map((s) => (
              <div key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* RELATED (reuses .va-links.va-detail) */}
        <Section label="More comparisons">
          <h2 className="reveal d1">Compare in detail.</h2>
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

        {/* FAQ */}
        <Section label="FAQ" light>
          <h2 className="reveal d1">Questions, answered.</h2>
          <div className="va-faq reveal d2">
            {p.faq.map((f) => (
              <details key={f.q}>
                <summary>
                  <h3>{f.q}</h3>
                  <span aria-hidden="true">+</span>
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </Section>

        {/* SOURCES */}
        <Section label="Sources">
          <h2 className="reveal d1">Where every number comes from.</h2>
          <ol className="vsp-sources reveal d2">
            {p.sources.map((s) => (
              <li key={s.url}>
                <a className="link" href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
                <span>{s.url.replace(/^https?:\/\//, "")}</span>
              </li>
            ))}
          </ol>
          <p className="va-sources">
            Checked {p.lastVerified}. Plans and prices change; confirm current terms with each vendor. {a.name} and {b.name} are trademarks of
            their owners. Disclosure: Airbridge publishes this comparison.
          </p>
        </Section>

        {/* FINAL CTA */}
        <section className="final reveal">
          <span className="va-final-eb">Still deciding?</span>
          <h2>
            <span className="grad">Test it on your own app,</span> before you sign.
          </h2>
          <p className="lede">Add one SDK and see campaigns, trials, and subscription revenue in one place.</p>
          <div className="cta">
            <CtaButton href={signup(p.slug, "bottom")}>Start free for 14 days</CtaButton>
            <span className="fine">14 days free · Plans start at $40/mo · Cancel anytime</span>
          </div>
        </section>
      </div>
    </>
  );
}

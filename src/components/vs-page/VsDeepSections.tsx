import type { Cell, Ladder, VsPage } from "@/content/vs-pages/types";

// Server-rendered "deep comparison" blocks. Data comes from the page JSON; no client JS needed.
// Hover tips on chart segments are CSS-only (data-tip + :hover / :focus-visible), so they work without hydration.

export function TableCell({ c }: { c: Cell }) {
  return (
    <>
      {c.tier && <span className={`vsp-tier ${c.tier.kind}`}>{c.tier.label}</span>}
      <span className="vsp-cell">{c.text}</span>
    </>
  );
}

function Yes() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" aria-label="Included" role="img">
      <circle cx="8" cy="8" r="7.25" fill="#e3f6ec" />
      <path d="m5 8.2 2 2 4-4.4" stroke="#116b3d" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function No() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" aria-label="Not included" role="img">
      <path d="M5 8h6" stroke="#aaabb2" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Stacked bars: per category, features on every plan / added in plan 2 / only in plan 3. Ordinal blue ramp. */
export function CoverageChart({ cov, vendor }: { cov: NonNullable<VsPage["coverage"]>; vendor: string }) {
  const rows = cov.groups.map((g) => {
    const c = [0, 0, 0];
    g.rows.forEach((r) => r.p.forEach((v, i) => (c[i] += v)));
    return { name: g.name, total: g.rows.length, s: [c[0], c[1] - c[0], g.rows.length - c[1]] };
  });
  const tot = rows.reduce((a, r) => [a[0] + r.s[0], a[1] + r.s[1], a[2] + r.s[2], a[3] + r.total], [0, 0, 0, 0]);
  const max = Math.max(...rows.map((r) => r.total));
  const pct = Math.round((tot[2] / tot[3]) * 100);
  const [p1, p2, p3] = cov.plans;

  return (
    <div className="vsp-cov reveal d2">
      <div className="vsp-stats">
        <div>
          <span>{vendor} {p1}</span>
          <b>{tot[0]}</b>
          <small>of {tot[3]} features</small>
        </div>
        <div>
          <span>{vendor} {p2}</span>
          <b>{tot[0] + tot[1]}</b>
          <small>of {tot[3]} features</small>
        </div>
        <div>
          <span>{vendor} {p3}</span>
          <b>{tot[3]}</b>
          <small>of {tot[3]} features</small>
        </div>
        <div className="hl">
          <span>Only in {p3}</span>
          <b>{pct}%</b>
          <small>{tot[2]} of {tot[3]} features</small>
        </div>
      </div>

      <div className="vsp-legend-row" aria-hidden="true">
        {cov.legend.map((l, i) => (
          <span key={l}>
            <i className={`k-o${i + 1}`} />
            {l}
          </span>
        ))}
      </div>
      <ul className="vsp-stack-chart" aria-label={`${vendor} features by category and plan`}>
        {rows.map((r) => (
          <li key={r.name}>
            <span className="nm">{r.name}</span>
            <span className="bar" style={{ width: `${(r.total / max) * 100}%` }}>
              {r.s.map((v, i) =>
                v > 0 ? (
                  <i
                    key={i}
                    className={`o${i + 1}`}
                    style={{ flex: `${v} 1 0px` }}
                    tabIndex={0}
                    data-tip={`${r.name}: ${v} ${i === 0 ? `on every plan` : i === 1 ? `added in ${p2}` : `only in ${p3}`}`}
                    aria-label={`${r.name}: ${v} ${cov.legend[i].toLowerCase()}`}
                  >
                    {v >= 2 && <em>{v}</em>}
                  </i>
                ) : null,
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Full plan grid, grouped and collapsible: doubles as the table view for the chart above. */
export function FeatureGrid({ cov, vendor }: { cov: NonNullable<VsPage["coverage"]>; vendor: string }) {
  return (
    <div className="vsp-grid reveal d2">
      <h3>
        Every {vendor} feature, plan by plan <span>({cov.groups.reduce((a, g) => a + g.rows.length, 0)} features)</span>
      </h3>
      {cov.groups.map((g) => {
        const ent = g.rows.filter((r) => !r.p[1]).length;
        return (
          <details key={g.name}>
            <summary>
              <b>{g.name}</b>
              <span>
                {g.rows.length} features{ent ? ` · ${ent} only in ${cov.plans[2]}` : ""}
              </span>
              <span className="pl" aria-hidden="true">+</span>
            </summary>
            <table>
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  {cov.plans.map((p) => (
                    <th scope="col" key={p}>
                      {p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {g.rows.map((r) => (
                  <tr key={r.f}>
                    <th scope="row">
                      {r.f}
                      {r.note && <small>{r.note}</small>}
                    </th>
                    {r.p.map((v, i) => (
                      <td key={i}>{v ? <Yes /> : <No />}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        );
      })}
    </div>
  );
}

export function Packages({ pk }: { pk: NonNullable<VsPage["packages"]> }) {
  return (
    <>
      <div className="va-table-wrap vsp-table vsp-pk reveal d2">
        <table className="va-table">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Package</span>
              </th>
              {pk.plans.map((p) => (
                <th scope="col" key={p}>
                  {p}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pk.rows.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                {r.cells.map((c, i) => (
                  <td key={i} data-label={pk.plans[i]}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="vsp-h3">
        {pk.addonsHeading}{pk.addonsBadge !== "" && <> <span className="vsp-tier addon">{pk.addonsBadge ?? "Paid add-on"}</span></>}
      </h3>
      <ul className="vsp-addons reveal d2">
        {pk.addons.map((x) => (
          <li key={x.name}>
            <b>{x.name}</b>
            <span>{x.text}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function LadderCol({ l }: { l: Ladder }) {
  return (
    <div className="vsp-ladder">
      <h4>{l.product}</h4>
      <ol>
        {l.steps.map((s, i) => (
          <li key={s.name}>
            <span className="st" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <div className="hd">
                <b>{s.name}</b>
                <span className="pr">{s.price}</span>
                {s.tag && <span className="vsp-tier paid">{s.tag}</span>}
              </div>
              <ul>
                {s.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Ladders({ ld }: { ld: NonNullable<VsPage["ladders"]> }) {
  return (
    <>
      {ld.pairs.map((p) => (
        <div className="vsp-ladders reveal d2" key={p.title}>
          <h3 className="vsp-h3">{p.title}</h3>
          <div className="vsp-ladders-g">
            <LadderCol l={p.a} />
            <LadderCol l={p.b} />
          </div>
        </div>
      ))}
    </>
  );
}

export function Billing({ bl, aName, bName }: { bl: NonNullable<VsPage["billing"]>; aName: string; bName: string }) {
  return (
    <>
      <div className="va-table-wrap vsp-table reveal d2">
        <table className="va-table">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Activity</span>
              </th>
              <th scope="col">{aName}</th>
              <th scope="col">{bName}</th>
            </tr>
          </thead>
          <tbody>
            {bl.rows.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                <td data-label={aName}>
                  <TableCell c={r.a} />
                </td>
                <td data-label={bName}>
                  <TableCell c={r.b} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {bl.example && (
        <div className="vsp-example reveal d2">
          <div>
            <h3>{bl.example.title}</h3>
            <p>{bl.example.text}</p>
          </div>
          <table>
            <thead>
              <tr>
                {bl.example.cols.map((c, i) => (
                  <th key={i} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bl.example.rows.map((r) => (
                <tr key={r[0]}>
                  {r.map((c, i) =>
                    i === 0 ? (
                      <th key={i} scope="row">
                        {c}
                      </th>
                    ) : (
                      <td key={i} className={i === r.length - 1 ? "b" : c === r[r.length - 1] ? "hit" : ""}>
                        {c}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={bl.example.cols.length}>{bl.example.total}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </>
  );
}

export function Platforms({ pf, aName, bName }: { pf: NonNullable<VsPage["platforms"]>; aName: string; bName: string }) {
  const all = Array.from(new Set([...pf.sdks.a, ...pf.sdks.b]));
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/x$/, "");
  const has = (list: string[], s: string) => list.some((x) => norm(x) === norm(s));
  const merged = all.filter((s, i) => all.findIndex((x) => norm(x) === norm(s)) === i);
  return (
    <>
      <div className="va-table-wrap vsp-table vsp-sdk reveal d2">
        <table className="va-table">
          <thead>
            <tr>
              <th scope="col">SDK</th>
              <th scope="col">
                {aName} <small>({pf.sdks.a.length})</small>
              </th>
              <th scope="col">
                {bName} <small>({pf.sdks.b.length})</small>
              </th>
            </tr>
          </thead>
          <tbody>
            {merged.map((s) => (
              <tr key={s}>
                <th scope="row">{s}</th>
                <td data-label={aName}>{has(pf.sdks.a, s) ? <Yes /> : <No />}</td>
                <td data-label={bName}>{has(pf.sdks.b, s) ? <Yes /> : <No />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="vsp-h3">Beyond mobile</h3>
      <div className="va-table-wrap vsp-table reveal d2">
        <table className="va-table">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Platform</span>
              </th>
              <th scope="col">{aName}</th>
              <th scope="col">{bName}</th>
            </tr>
          </thead>
          <tbody>
            {pf.rows.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                <td data-label={aName}>
                  <TableCell c={r.a} />
                </td>
                <td data-label={bName}>
                  <TableCell c={r.b} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

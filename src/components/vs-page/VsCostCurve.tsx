"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { VsPage } from "@/content/vs-pages/types";
import { airbridgeAt, fmtN, fmtUsd, priceAt, UNIT_LABEL, type Inputs, type PriceModel } from "@/content/vs-pages/pricing-math";

type Est = NonNullable<VsPage["estimator"]>;
type Curve = NonNullable<VsPage["costCurve"]>;

const short = (x: number, money: boolean) => (money ? "$" : "") + (x >= 1000 ? `${+(x / 1000).toFixed(1)}K` : `${x}`);

// Monthly cost vs one driver (paid installs, MAU or monthly revenue).
//  A vendor with a published price is a line. A vendor with quote-only tiers is a row of bands under the axis, never a line.
//  Airbridge is a line only when the pair compares it as an alternative ("compare").
// Colours are validated categorical slots 1-3 (dataviz palette): A blue, Airbridge orange, B aqua.
function isLine(m: PriceModel, maxX: number, toInputs: (x: number) => Inputs) {
  if (m.kind === "quote") return false;
  if (m.kind !== "tiers") return true;
  const top = toInputs(maxX)[m.unit];
  return m.tiers.every((t, i) => t.monthly != null || (i > 0 && (m.tiers[i - 1].upTo ?? Infinity) >= top));
}

export default function VsCostCurve({ est, curve, aName, bName }: { est: Est; curve: Curve; aName: string; bName: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(760);
  const [hx, setHx] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(300, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toInputs = (x: number): Inputs => {
    const paid = curve.xUnit === "paidInstalls" ? x : curve.xUnit === "mau" ? x / curve.mauPerPaid : x / curve.revenuePerMau / curve.mauPerPaid;
    const mau = curve.xUnit === "mau" ? x : curve.xUnit === "paidInstalls" ? x * curve.mauPerPaid : x / curve.revenuePerMau;
    const revenue = curve.xUnit === "revenue" ? x : mau * curve.revenuePerMau;
    return { paidInstalls: paid, mau, revenue, eventsPerDay: curve.eventsPerDay };
  };
  const maxX = curve.maxX;
  const money = curve.xUnit === "revenue";

  type S = { key: string; name: string; cls: string; f: (x: number) => number | null };
  const series: S[] = [];
  const bandRows: { name: string; m: PriceModel; cls: string }[] = [];
  for (const [m, name, cls] of [
    [est.a, aName, "a"],
    [est.b, bName, "b"],
  ] as const) {
    if (isLine(m, maxX, toInputs)) series.push({ key: cls, name, cls, f: (x) => priceAt(m, toInputs(x)).monthly });
    else bandRows.push({ name, m, cls });
  }
  if (est.airbridge === "compare") series.push({ key: "ab", name: "Airbridge Core", cls: "ab", f: (x) => airbridgeAt(toInputs(x)).monthly });

  const narrow = w < 560;
  const bandsH = bandRows.length * 34;
  const H = (narrow ? 280 : 340) + bandsH;
  const m = { l: narrow ? 46 : 64, r: narrow ? 14 : 132, t: 18, b: 44 + bandsH };
  const pw = w - m.l - m.r;
  const ph = H - m.t - m.b;

  const xs = Array.from({ length: 121 }, (_, i) => (maxX * i) / 120);
  const peak = Math.max(1, ...series.flatMap((s) => xs.map((x) => s.f(x) ?? 0)));
  const rawStep = peak / 5;
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= rawStep)!;
  const maxY = Math.ceil(peak / step) * step;
  const X = (v: number) => m.l + (v / maxX) * pw;
  const Y = (v: number) => m.t + ph - (v / maxY) * ph;
  const path = (s: S) => xs.map((x, i) => `${i ? "L" : "M"}${X(x).toFixed(1)},${Y(s.f(x) ?? 0).toFixed(1)}`).join("");
  const yTicks = Array.from({ length: Math.round(maxY / step) + 1 }, (_, i) => i * step);
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxX);

  // End labels, pushed apart so they never overlap
  const ends = series
    .map((s) => ({ s, v: s.f(maxX) ?? 0, y: Y(s.f(maxX) ?? 0) }))
    .sort((p, q) => p.y - q.y)
    .map((e, i, arr) => e);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 38) ends[i].y = ends[i - 1].y + 38;

  const setFromClient = (clientX: number, rect: DOMRect) => {
    const px = ((clientX - rect.left) / rect.width) * w;
    const v = Math.min(maxX, Math.max(0, ((px - m.l) / pw) * maxX));
    const snap = maxX / 200;
    setHx(Math.round(v / snap) * snap);
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => setFromClient(e.clientX, e.currentTarget.getBoundingClientRect());
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    setHx((h) => Math.min(maxX, Math.max(0, (h ?? maxX / 4) + (d * maxX) / (e.shiftKey ? 10 : 50))));
  };

  const xLabel = curve.xUnit === "revenue" ? "monthly revenue" : `${UNIT_LABEL[curve.xUnit]} a month`.replace("monthly active users a month", "monthly active users");
  const bandTop = m.t + ph + 34;
  const tipLeft = hx != null ? (X(hx) / w) * 100 : 0;
  const all = [
    ...series.map((s) => ({ name: s.name, cls: s.cls, at: (x: number) => s.f(x) })),
    ...bandRows.map((b) => ({ name: b.name, cls: b.cls, at: (x: number) => priceAt(b.m, toInputs(x)).monthly })),
  ].sort((p, q) => (p.cls === "ab" ? 1 : q.cls === "ab" ? -1 : 0));

  return (
    <figure className="vsp-curve reveal d2">
      <div className="vsp-legend-row" aria-hidden="true">
        {series.map((s) => (
          <span key={s.key}>
            <i className={`k-${s.cls}`} />
            {s.name}
          </span>
        ))}
        {bandRows.map((b) => (
          <span key={b.cls}>
            <i className={`k-band-${b.cls}`} />
            {b.name} tiers (no published price)
          </span>
        ))}
      </div>
      <div className="vsp-curve-plot" ref={wrapRef}>
        <svg
          width={w}
          height={H}
          viewBox={`0 0 ${w} ${H}`}
          role="img"
          aria-label={`Monthly cost by ${xLabel}. ${series.map((s) => `${s.name} ${fmtUsd(s.f(maxX) ?? 0)}`).join(", ")} at ${money ? fmtUsd(maxX) : fmtN(maxX)}. Use left and right arrow keys to read values.`}
          tabIndex={0}
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHx(null)}
          onKeyDown={onKey}
          onBlur={() => setHx(null)}
        >
          {yTicks.map((t) => (
            <g key={t}>
              <line className="grid" x1={m.l} x2={m.l + pw} y1={Y(t)} y2={Y(t)} />
              <text className="tick" x={m.l - 8} y={Y(t) + 4} textAnchor="end">
                {narrow || t >= 10000 ? short(t, true) : fmtUsd(t)}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={t} className="tick" x={X(t)} y={m.t + ph + 18} textAnchor={t === 0 ? "start" : t === maxX ? "end" : "middle"}>
              {short(t, money)}
            </text>
          ))}
          <text className="axis-t" x={m.l + pw} y={m.t + ph + 32} textAnchor="end">
            {xLabel}
          </text>

          {series
            .filter((s) => s.cls === "a")
            .map((s) => (
              <path key="area" className="area-a" d={`${path(s)}L${X(maxX)},${Y(0)}L${X(0)},${Y(0)}Z`} />
            ))}
          {series.map((s) => (
            <path key={s.key} className={`ln ln-${s.cls}`} d={path(s)} />
          ))}

          {bandRows.map((b, i) => {
            const y = bandTop + i * 34 + 14;
            const mdl = b.m;
            const segs =
              mdl.kind === "tiers"
                ? mdl.tiers.map((t, j) => {
                    const lo = j === 0 ? 0 : mdl.tiers[j - 1].upTo ?? 0;
                    const hi = t.upTo ?? Infinity;
                    // convert tier limits (in the model's unit) to x
                    const k = toInputs(1)[mdl.unit] || 1;
                    return { from: lo / k, to: Math.min(hi / k, maxX), label: t.monthly == null ? `${t.name} · quote` : `${t.name} · ${fmtUsd(t.monthly)}`, q: t.monthly == null, j };
                  })
                : [{ from: 0, to: maxX, label: `${mdl.plan ?? "All volumes"} · quote`, q: true, j: 0 }];
            return (
              <g key={b.cls}>
                <text className="axis-t" x={m.l} y={y - 4}>
                  {b.name}
                </text>
                {segs
                  .filter((sg) => sg.to > sg.from && sg.from < maxX)
                  .map((sg) => {
                    const x1 = X(sg.from) + (sg.from > 0 ? 1 : 0);
                    const bw = Math.max(2, X(sg.to) - 1 - x1);
                    return (
                      <g key={sg.j}>
                        <rect className={`band ${b.cls} ${sg.q ? (sg.j % 2 ? "q2" : "q1") : "p"}`} x={x1} y={y} width={bw} height={16} rx={4} />
                        {bw > sg.label.length * 6.4 + 12 && (
                          <text className="band-t" x={x1 + 8} y={y + 12}>
                            {sg.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
              </g>
            );
          })}

          {!narrow &&
            ends.map((e) => (
              <g key={e.s.key}>
                <circle className={`dot-${e.s.cls}`} cx={X(maxX)} cy={Y(e.v)} r={4.5} />
                <text className="end" x={X(maxX) + 12} y={e.y + 4}>
                  <tspan className="end-n">{e.s.name.replace(" Core", "")}</tspan>
                  <tspan x={X(maxX) + 12} dy="17" className="end-v">
                    {fmtUsd(e.v)}/mo
                  </tspan>
                </text>
              </g>
            ))}

          {hx != null && (
            <g className="hover" aria-hidden="true">
              <line x1={X(hx)} x2={X(hx)} y1={m.t} y2={H - 6} />
              {series.map((s) => (
                <circle key={s.key} className={`dot-${s.cls}`} cx={X(hx)} cy={Y(s.f(hx) ?? 0)} r={5} />
              ))}
            </g>
          )}
        </svg>
        {hx != null && (
          <div className={tipLeft > 60 ? "vsp-tip left" : "vsp-tip"} style={{ left: `${tipLeft}%` }} aria-hidden="true">
            <b>
              {money ? fmtUsd(hx) : fmtN(hx)} {xLabel}
            </b>
            {all.map((v) => {
              const p = v.at(hx);
              return (
                <span key={v.cls}>
                  <i className={`k-${v.cls}`} />
                  {v.name}
                  <em>{p == null ? "Quote" : `${fmtUsd(p)}/mo`}</em>
                </span>
              );
            })}
          </div>
        )}
      </div>
      <figcaption className="vsp-note">{curve.assumption}</figcaption>

      <details className="vsp-tableview">
        <summary>Show the numbers as a table</summary>
        <div className="va-table-wrap">
          <table className="va-table">
            <thead>
              <tr>
                <th scope="col">{xLabel[0].toUpperCase() + xLabel.slice(1)}</th>
                <th scope="col">{aName} a month</th>
                {est.a.kind === "perUnit" && est.a.freeAnnualFirstYear != null && <th scope="col">{aName} year one</th>}
                <th scope="col">{bName} a month</th>
                {est.airbridge === "compare" && <th scope="col">Airbridge Core a month</th>}
              </tr>
            </thead>
            <tbody>
              {curve.volumes.map((v) => {
                const inp = toInputs(v);
                const a = priceAt(est.a, inp);
                const b = priceAt(est.b, inp);
                const cell = (p: typeof a) => (p.monthly == null ? `Quote${p.tier ? ` (${p.tier})` : ""}` : `${fmtUsd(p.monthly)}${p.tier && p.monthly === 0 ? ` (${p.tier})` : ""}`);
                return (
                  <tr key={v}>
                    <th scope="row">{money ? fmtUsd(v) : fmtN(v)}</th>
                    <td data-label={`${aName} a month`}>{cell(a)}</td>
                    {est.a.kind === "perUnit" && est.a.freeAnnualFirstYear != null && <td data-label={`${aName} year one`}>{fmtUsd(a.yearOne ?? 0)}</td>}
                    <td data-label={`${bName} a month`}>{cell(b)}</td>
                    {est.airbridge === "compare" && <td data-label="Airbridge Core a month">{fmtUsd(airbridgeAt(inp).monthly ?? 0)}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { VsPage } from "@/content/vs-pages/types";
import { airbridgeMonthly } from "@/content/vs-pages/airbridge";
import { perConversion, quoteTier } from "@/content/vs-pages/pricing-math";

type Est = NonNullable<VsPage["estimator"]>;
type Curve = NonNullable<VsPage["costCurve"]>;

const n = (x: number) => Math.round(x).toLocaleString("en-US");
const usd = (x: number) => "$" + Math.round(x).toLocaleString("en-US");
const short = (x: number) => (x >= 1000 ? `${x / 1000}K` : `${x}`);

// Monthly cost vs monthly paid installs.
//  A: list price line (per conversion). B: no published price, so tier bands under the axis, never a line.
//  Airbridge: data-point price under the stated MAU/events assumption.
// Colours are validated categorical slots 1-3 (see dataviz palette): A blue, Airbridge orange, B aqua.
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

  const narrow = w < 560;
  const H = narrow ? 300 : 360;
  const m = { l: narrow ? 46 : 60, r: narrow ? 14 : 132, t: 18, b: 78 };
  const pw = w - m.l - m.r;
  const ph = H - m.t - m.b;
  const maxX = curve.maxPaid;

  const ab = (paid: number) => airbridgeMonthly(paid * curve.mauPerPaid, curve.eventsPerDay).cost;
  const aMax = perConversion(est, maxX).monthly;
  const step = aMax > 4000 ? 1000 : 500;
  const maxY = Math.ceil(aMax / step) * step;
  const X = (v: number) => m.l + (v / maxX) * pw;
  const Y = (v: number) => m.t + ph - (v / maxY) * ph;

  const xs = Array.from({ length: 101 }, (_, i) => (maxX * i) / 100);
  const path = (f: (v: number) => number) => xs.map((v, i) => `${i ? "L" : "M"}${X(v).toFixed(1)},${Y(f(v)).toFixed(1)}`).join("");
  const yTicks = Array.from({ length: maxY / step + 1 }, (_, i) => i * step).filter((_, i, arr) => arr.length <= 8 || i % 2 === 0);
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxX);

  // B tier bands (monthly volume)
  const coreMax = (est.bTiers[1]?.maxAnnual ?? 0) / 12;
  const entMin = (est.bTiers[2]?.minAnnual ?? Infinity) / 12;
  const bands = [
    { from: 0, to: est.bFreeMonthly, label: "Free", cls: "free" },
    { from: est.bFreeMonthly, to: Math.min(coreMax, maxX), label: "Core · quote", cls: "core" },
    { from: coreMax, to: Math.min(entMin, maxX), label: "No published tier · quote", cls: "gap" },
    ...(entMin < maxX ? [{ from: entMin, to: maxX, label: "Enterprise · quote", cls: "ent" }] : []),
  ].filter((b) => b.to > b.from);
  const bandY = m.t + ph + 40;

  const setFromClient = (clientX: number, rect: DOMRect) => {
    const px = ((clientX - rect.left) / rect.width) * w;
    const v = Math.min(maxX, Math.max(0, ((px - m.l) / pw) * maxX));
    setHx(Math.round(v / 500) * 500);
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => setFromClient(e.clientX, e.currentTarget.getBoundingClientRect());
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    setHx((h) => Math.min(maxX, Math.max(0, (h ?? 15000) + d * (e.shiftKey ? 10000 : 1000))));
  };

  const hv = hx ?? null;
  const tip =
    hv != null
      ? { a: perConversion(est, hv).monthly, b: quoteTier(est, hv), ab: ab(hv), left: (X(hv) / w) * 100 }
      : null;

  const aEnd = perConversion(est, maxX).monthly;
  const abEnd = ab(maxX);

  return (
    <figure className="vsp-curve reveal d2">
      <div className="vsp-legend-row" aria-hidden="true">
        <span><i className="k-a" />{aName} list price</span>
        <span><i className="k-ab" />Airbridge Core</span>
        <span><i className="k-b" />{bName} tiers (no published price)</span>
      </div>
      <div className="vsp-curve-plot" ref={wrapRef}>
        <svg
          width={w}
          height={H}
          viewBox={`0 0 ${w} ${H}`}
          role="img"
          aria-label={`Monthly cost by paid installs. At ${n(maxX)} paid installs a month: ${aName} ${usd(aEnd)}, Airbridge Core ${usd(abEnd)}, ${bName} quote only. Use left and right arrow keys to read values.`}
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
                {narrow ? `$${short(t)}` : usd(t)}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={t} className="tick" x={X(t)} y={m.t + ph + 18} textAnchor={t === 0 ? "start" : t === maxX ? "end" : "middle"}>
              {short(t)}
            </text>
          ))}
          <text className="axis-t" x={m.l + pw} y={m.t + ph + 32} textAnchor="end">
            paid installs a month
          </text>

          <path className="area-a" d={`${path((v) => perConversion(est, v).monthly)}L${X(maxX)},${Y(0)}L${X(0)},${Y(0)}Z`} />
          <path className="ln ln-a" d={path((v) => perConversion(est, v).monthly)} />
          <path className="ln ln-ab" d={path(ab)} />

          {/* B tier bands */}
          <text className="axis-t" x={m.l} y={bandY - 6}>
            {bName}
          </text>
          {bands.map((b) => {
            const x1 = X(b.from) + (b.from > 0 ? 1 : 0);
            const x2 = X(b.to) - 1;
            const bw = Math.max(2, x2 - x1);
            return (
              <g key={b.cls}>
                <rect className={`band ${b.cls}`} x={x1} y={bandY} width={bw} height={16} rx={4} />
                {bw > b.label.length * 6.6 + 12 && (
                  <text className="band-t" x={x1 + 8} y={bandY + 12}>
                    {b.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* end labels */}
          {!narrow && (
            <>
              <circle className="dot-a" cx={X(maxX)} cy={Y(aEnd)} r={4.5} />
              <text className="end" x={X(maxX) + 12} y={Y(aEnd) + 4}>
                <tspan className="end-n">{aName}</tspan>
                <tspan x={X(maxX) + 12} dy="17" className="end-v">{usd(aEnd)}/mo</tspan>
              </text>
              <circle className="dot-ab" cx={X(maxX)} cy={Y(abEnd)} r={4.5} />
              <text className="end" x={X(maxX) + 12} y={Y(abEnd) - 10}>
                <tspan className="end-n">Airbridge</tspan>
                <tspan x={X(maxX) + 12} dy="17" className="end-v">{usd(abEnd)}/mo</tspan>
              </text>
            </>
          )}

          {hv != null && (
            <g className="hover" aria-hidden="true">
              <line x1={X(hv)} x2={X(hv)} y1={m.t} y2={bandY + 16} />
              <circle className="dot-a" cx={X(hv)} cy={Y(perConversion(est, hv).monthly)} r={5} />
              <circle className="dot-ab" cx={X(hv)} cy={Y(ab(hv))} r={5} />
            </g>
          )}
          <rect x={m.l} y={m.t} width={pw} height={bandY + 16 - m.t} fill="transparent" />
        </svg>
        {tip && hv != null && (
          <div className={tip.left > 60 ? "vsp-tip left" : "vsp-tip"} style={{ left: `${tip.left}%` }} aria-hidden="true">
            <b>{n(hv)} paid installs a month</b>
            <span><i className="k-a" />{aName}<em>{usd(tip.a)}/mo</em></span>
            <span><i className="k-b" />{bName}<em>{tip.b.free ? "$0" : "Quote"}</em></span>
            <span><i className="k-ab" />Airbridge Core<em>{usd(tip.ab)}/mo</em></span>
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
                <th scope="col">Paid installs a month</th>
                <th scope="col">{aName} a month</th>
                <th scope="col">{aName} year one</th>
                <th scope="col">{bName}</th>
                <th scope="col">Airbridge Core a month</th>
              </tr>
            </thead>
            <tbody>
              {curve.volumes.map((v) => {
                const a = perConversion(est, v);
                const b = quoteTier(est, v);
                return (
                  <tr key={v}>
                    <th scope="row">{n(v)}</th>
                    <td data-label={`${aName} a month`}>{usd(a.monthly)}</td>
                    <td data-label={`${aName} year one`}>{usd(a.yearOne)}</td>
                    <td data-label={bName}>{b.free ? `$0 (${b.tier})` : `Quote (${b.tier})`}</td>
                    <td data-label="Airbridge Core a month">{usd(ab(v))}</td>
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

"use client";

import { useId, useState } from "react";
import type { VsPage } from "@/content/vs-pages/types";

type Config = NonNullable<VsPage["estimator"]>;

const n = (x: number) => x.toLocaleString("en-US");
const usd = (x: number) => "$" + Math.round(x).toLocaleString("en-US");

// List-price math only. Vendor A: free annual allowance in year one, then a flat rate per conversion.
// Vendor B: free monthly allowance in year one, then quote-only tiers (we name the tier, never invent a price).
export default function VsCostEstimator({ config: c, aName, bName }: { config: Config; aName: string; bName: string }) {
  const [monthly, setMonthly] = useState(c.defaultValue);
  const id = useId();
  const annual = monthly * 12;

  const aYear1 = Math.max(0, annual - c.aFreeAnnual) * c.aRate;
  const aYear2 = annual * c.aRate;
  const aMax = c.max * 12 * c.aRate;

  const bFree = monthly <= c.bFreeMonthly;
  const bTier =
    c.bTiers.find((t) => (t.minAnnual == null || annual > t.minAnnual) && (t.maxAnnual == null || annual <= t.maxAnnual))?.name ??
    `Between published tiers; ask ${bName}`;

  return (
    <div className="card va-est reveal d2">
      <div className="va-est-top">
        <label htmlFor={id} className="eb">
          Monthly conversions
        </label>
        <div className="va-big">
          {n(monthly)}
          <small>
            / month · {n(annual)} a year
          </small>
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={c.min}
        max={c.max}
        step={c.step}
        value={monthly}
        onChange={(e) => setMonthly(Number(e.target.value))}
        aria-valuetext={`${n(monthly)} conversions a month`}
      />
      <div className="va-est-ticks" aria-hidden="true">
        <span>{n(c.min)}</span>
        <span>{n(c.max / 4)}</span>
        <span>{n(c.max / 2)}</span>
        <span>{n((c.max * 3) / 4)}</span>
        <span>{n(c.max)}</span>
      </div>

      <div className="va-est-out" aria-live="polite">
        <div className="va-est-box">
          <h3>{aName}</h3>
          <div className="va-est-num">{usd(aYear1)}</div>
          <p>
            Year one: {n(c.aFreeAnnual)} free conversions, then ${c.aRate.toFixed(2)} each.
          </p>
          <div className="va-est-bar">
            <i style={{ width: `${(aYear1 / aMax) * 100}%` }} />
          </div>
          <p>
            Year two at the same volume: <b>{usd(aYear2)}</b>
          </p>
        </div>
        <div className="va-est-box">
          <h3>{bName}</h3>
          <div className={bFree ? "va-est-num" : "va-est-num q"}>{bFree ? "$0" : "Quote"}</div>
          <p>
            {bFree
              ? `Within the free plan: up to ${n(c.bFreeMonthly)} conversions a month in year one.`
              : `Above the free ${n(c.bFreeMonthly)} a month, so a paid tier applies. ${bName} doesn't publish its price.`}
          </p>
          <div className="va-est-bar">
            <i className="b" style={{ width: bFree ? "0%" : "100%" }} />
          </div>
          <p>
            Tier: <b>{bFree ? c.bTiers[0]?.name ?? "Free" : bTier}</b>
          </p>
        </div>
      </div>
    </div>
  );
}

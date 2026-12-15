"use client";

import { useId, useState } from "react";
import type { VsPage } from "@/content/vs-pages/types";
import { AIRBRIDGE, airbridgeMonthly } from "@/content/vs-pages/airbridge";

type Config = NonNullable<VsPage["estimator"]>;

const n = (x: number) => Math.round(x).toLocaleString("en-US");
const usd = (x: number) => "$" + Math.round(x).toLocaleString("en-US");

// List-price math only.
//  A (per-conversion vendor): monthly = paid installs × rate (after the free allowance); year one subtracts the free allowance.
//  B (quote vendor): free under its free monthly allowance, otherwise we name the tier and never invent a price.
//  Airbridge: same estimate as airbridge.io/pricing (MAU × events per user per day × 2.4 data points).
export default function VsCostEstimator({
  config: c,
  aName,
  bName,
  signupHref,
}: {
  config: Config;
  aName: string;
  bName: string;
  signupHref: string;
}) {
  const [paid, setPaid] = useState(c.defaults.paidInstalls);
  const [mau, setMau] = useState(c.defaults.mau);
  const [epd, setEpd] = useState(c.defaults.eventsPerDay);
  const ids = { paid: useId(), mau: useId(), epd: useId() };

  const annual = paid * 12;
  const aMonthly = paid * c.aRate;
  const aYear1 = Math.max(0, annual - c.aFreeAnnual) * c.aRate;

  const bFree = paid <= c.bFreeMonthly;
  const bTier = bFree
    ? c.bTiers[0]?.name ?? "Free"
    : c.bTiers.find((t) => t !== c.bTiers[0] && (t.minAnnual == null || annual > t.minAnnual) && (t.maxAnnual == null || annual <= t.maxAnnual))?.name ??
      "Between published tiers. Ask for a quote";

  const ab = airbridgeMonthly(mau, epd);
  const times = ab.cost > 0 ? aMonthly / ab.cost : 0;
  const maxBar = Math.max(aMonthly, ab.cost, 1);

  return (
    <div className="card va-est vsp-est reveal d2">
      <div className="vsp-est-inputs">
        <div className="vsp-est-in">
          <label htmlFor={ids.paid}>Paid installs a month</label>
          <output htmlFor={ids.paid}>{n(paid)}</output>
          <input id={ids.paid} type="range" min={500} max={200000} step={500} value={paid} onChange={(e) => setPaid(+e.target.value)} />
          <small>Billed by {aName} and {bName}</small>
        </div>
        <div className="vsp-est-in">
          <label htmlFor={ids.mau}>Monthly active users</label>
          <output htmlFor={ids.mau}>{n(mau)}</output>
          <input id={ids.mau} type="range" min={1000} max={300000} step={1000} value={mau} onChange={(e) => setMau(+e.target.value)} />
          <small>Everyone who opens your app, paid or organic</small>
        </div>
        <div className="vsp-est-in">
          <label htmlFor={ids.epd}>Events per user per day</label>
          <output htmlFor={ids.epd}>{epd}</output>
          <input id={ids.epd} type="range" min={1} max={20} step={1} value={epd} onChange={(e) => setEpd(+e.target.value)} />
          <small>4 to 8 is typical</small>
        </div>
      </div>

      <div className="vsp-est-out" aria-live="polite">
        <div className="vsp-est-box">
          <h3>{aName}</h3>
          <div className="vsp-est-num">
            {usd(aMonthly)}
            <small>/ month</small>
          </div>
          <div className="vsp-est-bar">
            <i style={{ width: `${(aMonthly / maxBar) * 100}%` }} />
          </div>
          <p>
            {n(paid)} × ${c.aRate.toFixed(2)} after the Welcome Package. Year one: <b>{usd(aYear1)}</b>
          </p>
        </div>

        <div className="vsp-est-box">
          <h3>{bName}</h3>
          <div className={bFree ? "vsp-est-num" : "vsp-est-num q"}>
            {bFree ? "$0" : "Quote"}
            {bFree && <small>/ month, year one</small>}
          </div>
          <div className="vsp-est-bar">
            <i className="q" style={{ width: bFree ? "0%" : "100%" }} />
          </div>
          <p>
            {bFree ? `Within ${bName}'s free ${n(c.bFreeMonthly)} a month.` : `${bName} doesn't publish this price.`} Tier: <b>{bTier}</b>
          </p>
        </div>

        <div className="vsp-est-box ab">
          <h3>Airbridge Core</h3>
          <div className="vsp-est-num">
            {usd(ab.cost)}
            <small>/ month</small>
          </div>
          <div className="vsp-est-bar">
            <i className="ab" style={{ width: `${Math.max(1.5, (ab.cost / maxBar) * 100)}%` }} />
          </div>
          <p>
            {n(ab.dataPoints)} data points
            {ab.dataPoints <= AIRBRIDGE.includedDataPoints ? `, within the ${n(AIRBRIDGE.includedDataPoints)} included.` : `, ${n(ab.dataPoints - AIRBRIDGE.includedDataPoints)} over at $0.0001 each.`}
          </p>
          {times >= 1.5 && (
            <p className="vsp-est-save">
              <b>{times >= 10 ? Math.round(times) : times.toFixed(1)}× less</b> than {aName}'s list price · saves {usd(aMonthly - ab.cost)} a month
            </p>
          )}
          <a className="btn vsp-btn-orange sm" href={signupHref} target="_blank" rel="noopener noreferrer">
            Start free for {AIRBRIDGE.trialDays} days
          </a>
        </div>
      </div>
    </div>
  );
}

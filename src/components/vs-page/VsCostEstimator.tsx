"use client";

import { useId, useState } from "react";
import type { VsPage } from "@/content/vs-pages/types";
import { AIRBRIDGE } from "@/content/vs-pages/airbridge";
import { airbridgeAt, fmtN, fmtUsd, priceAt, unitsUsed, type Inputs, type Price, type Unit } from "@/content/vs-pages/pricing-math";

type Config = NonNullable<VsPage["estimator"]>;

// List-price math only (pricing-math.ts). Shows a slider for each unit the two vendors bill on,
// plus MAU and events per day when Airbridge is shown. Unpublished prices show "Quote" with the tier name.
const SLIDERS: Record<Unit | "eventsPerDay", { label: string; min: number; max: number; step: number; hint: string; money?: boolean }> = {
  paidInstalls: { label: "Paid installs a month", min: 500, max: 200000, step: 500, hint: "Installs from ads" },
  mau: { label: "Monthly active users", min: 1000, max: 500000, step: 1000, hint: "Everyone who opens your app, paid or organic" },
  revenue: { label: "Monthly app revenue", min: 0, max: 300000, step: 1000, hint: "In-app purchases and subscriptions", money: true },
  eventsPerDay: { label: "Events per user per day", min: 1, max: 20, step: 1, hint: "4 to 8 is typical" },
};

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
  const [x, setX] = useState<Inputs>({ ...c.defaults });
  const baseId = useId();

  const keys: (Unit | "eventsPerDay")[] = unitsUsed(c.a, c.b);
  if (c.airbridge !== "none") {
    if (!keys.includes("mau")) keys.push("mau");
    keys.push("eventsPerDay");
  }

  const pa = priceAt(c.a, x);
  const pb = priceAt(c.b, x);
  const ab = c.airbridge !== "none" ? airbridgeAt(x) : null;
  const priced = [pa.monthly, pb.monthly, ab?.monthly].filter((v): v is number => v != null);
  const maxBar = Math.max(1, ...priced);

  // Savings only against a vendor with a published price, only in "compare" mode, and only when it's meaningful.
  const ref = [
    { name: aName, p: pa.monthly },
    { name: bName, p: pb.monthly },
  ]
    .filter((v): v is { name: string; p: number } => v.p != null)
    .sort((m, n) => n.p - m.p)[0];
  const times = c.airbridge === "compare" && ab?.monthly && ref ? ref.p / ab.monthly : 0;

  return (
    <div className="card va-est vsp-est reveal d2">
      <div className="vsp-est-inputs" style={{ ["--cols" as string]: Math.min(keys.length, 3) }}>
        {keys.map((k) => {
          const s = SLIDERS[k];
          const id = `${baseId}-${k}`;
          return (
            <div className="vsp-est-in" key={k}>
              <label htmlFor={id}>{s.label}</label>
              <output htmlFor={id}>{s.money ? fmtUsd(x[k]) : fmtN(x[k])}</output>
              <input id={id} type="range" min={s.min} max={s.max} step={s.step} value={x[k]} onChange={(e) => setX({ ...x, [k]: +e.target.value })} />
              <small>{s.hint}</small>
            </div>
          );
        })}
      </div>

      <div className="vsp-est-out" style={{ ["--cols" as string]: ab ? 3 : 2 }} aria-live="polite">
        <Box name={aName} p={pa} maxBar={maxBar} cls="a" />
        <Box name={bName} p={pb} maxBar={maxBar} cls="b" />
        {ab && (
          <div className="vsp-est-box ab">
            <h3>{c.airbridge === "addon" ? "Add attribution: Airbridge Core" : "Airbridge Core"}</h3>
            <div className="vsp-est-num">
              {fmtUsd(ab.monthly ?? 0)}
              <small>/ month</small>
            </div>
            <div className="vsp-est-bar">
              <i className="ab" style={{ width: `${Math.max(1.5, ((ab.monthly ?? 0) / maxBar) * 100)}%` }} />
            </div>
            <p>{ab.detail}</p>
            {times >= 1.5 && (
              <p className="vsp-est-save">
                <b>{times >= 10 ? Math.round(times) : times.toFixed(1)}× less</b> than {ref!.name}'s list price · saves {fmtUsd(ref!.p - ab.monthly!)} a month
              </p>
            )}
            <a className="btn vsp-btn-orange sm" href={signupHref} target="_blank" rel="noopener noreferrer">
              Start free for {AIRBRIDGE.trialDays} days
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

function Box({ name, p, maxBar, cls }: { name: string; p: Price; maxBar: number; cls: string }) {
  const q = p.monthly == null;
  return (
    <div className="vsp-est-box">
      <h3>{name}</h3>
      <div className={q ? "vsp-est-num q" : "vsp-est-num"}>
        {q ? "Quote" : fmtUsd(p.monthly!)}
        {!q && <small>/ month</small>}
      </div>
      <div className="vsp-est-bar">
        <i className={q ? "q" : cls} style={{ width: q ? "100%" : `${(p.monthly! / maxBar) * 100}%` }} />
      </div>
      <p>
        {p.detail}
        {p.yearOne != null && (
          <>
            {" "}
            Year one: <b>{fmtUsd(p.yearOne)}</b>
          </>
        )}
        {p.tier && (
          <>
            {" "}
            Plan: <b>{p.tier}</b>
          </>
        )}
      </p>
    </div>
  );
}

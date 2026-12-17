import { AIRBRIDGE, airbridgeMonthly } from "./airbridge";

// One small pricing engine for every pair. Each vendor's published pricing is described as a PriceModel in the
// pair JSON; the calculator and the cost chart both read it through priceAt(), so they always agree.
// A price that isn't published is never invented: those cases return { monthly: null } and show "Quote".

export type Unit = "paidInstalls" | "mau" | "revenue";

export type PriceModel =
  /** Rate per unit (e.g. $0.07 per paid install). Optional free units per month, or a one-off free allowance in year one. */
  | { kind: "perUnit"; unit: Unit; rate: number; freeMonthly?: number; freeAnnualFirstYear?: number; minMonthly?: number; plan?: string }
  /** Share of revenue (e.g. 1% of tracked revenue). `over: "excess"` charges only revenue above the free threshold. */
  | { kind: "revShare"; pct: number; freeUpToMonthlyRevenue?: number; over?: "all" | "excess"; flatMonthly?: number; plan?: string; /** true when a month exactly at the threshold is still free */ freeInclusive?: boolean }
  /** Published tiers by monthly volume. monthly: null means that tier is quote-only. upTo: null means no upper limit. */
  | { kind: "tiers"; unit: Unit; tiers: { upTo: number | null; monthly: number | null; name: string }[] }
  | { kind: "free"; plan?: string }
  | { kind: "quote"; plan?: string };

export type Inputs = { paidInstalls: number; mau: number; revenue: number; eventsPerDay: number };

export type Price = { monthly: number | null; tier?: string; detail: string; yearOne?: number };

const n = (x: number) => Math.round(x).toLocaleString("en-US");
const usd = (x: number) => "$" + (x < 10 && x % 1 ? x.toFixed(2) : Math.round(x).toLocaleString("en-US"));
export const UNIT_LABEL: Record<Unit, string> = { paidInstalls: "paid installs", mau: "monthly active users", revenue: "monthly revenue" };

export function unitsUsed(...models: (PriceModel | undefined)[]): Unit[] {
  const s = new Set<Unit>();
  for (const m of models) if (m && "unit" in m) s.add(m.unit);
  for (const m of models) if (m?.kind === "revShare") s.add("revenue");
  return (["paidInstalls", "mau", "revenue"] as Unit[]).filter((u) => s.has(u));
}

export function priceAt(m: PriceModel, x: Inputs): Price {
  switch (m.kind) {
    case "perUnit": {
      const v = x[m.unit];
      const billable = Math.max(0, v - (m.freeMonthly ?? 0));
      const monthly = Math.max(m.minMonthly ?? 0, billable * m.rate);
      const yearOne = m.freeAnnualFirstYear != null ? Math.max(0, v * 12 - m.freeAnnualFirstYear) * m.rate : undefined;
      const unit = m.unit === "revenue" ? "" : ` ${UNIT_LABEL[m.unit]}`;
      return {
        monthly,
        yearOne,
        tier: m.plan,
        detail: `${n(billable)}${unit} × ${usd(m.rate)}${m.freeMonthly ? ` after ${n(m.freeMonthly)} free a month` : ""}${m.freeAnnualFirstYear ? `, once the first ${n(m.freeAnnualFirstYear)} free are used` : ""}.`,
      };
    }
    case "revShare": {
      const r = x.revenue;
      const free = m.freeUpToMonthlyRevenue ?? 0;
      if (r < free || (m.freeInclusive && r === free)) return { monthly: m.flatMonthly ?? 0, tier: m.plan, detail: `Free up to ${usd(free)} of monthly revenue.` };
      const base = m.over === "excess" ? r - free : r;
      return {
        monthly: (base * m.pct) / 100 + (m.flatMonthly ?? 0),
        tier: m.plan,
        detail: `${m.pct}% of ${m.over === "excess" ? `revenue above ${usd(free)}` : `${usd(r)} monthly revenue`}${m.flatMonthly ? ` + ${usd(m.flatMonthly)}` : ""}.`,
      };
    }
    case "tiers": {
      const v = x[m.unit];
      const t = m.tiers.find((t) => t.upTo == null || v <= t.upTo) ?? m.tiers[m.tiers.length - 1];
      return t.monthly == null
        ? { monthly: null, tier: t.name, detail: `${n(v)} ${UNIT_LABEL[m.unit]}: no published price.` }
        : { monthly: t.monthly, tier: t.name, detail: `${n(v)} ${UNIT_LABEL[m.unit]} fits ${t.name}.` };
    }
    case "free":
      return { monthly: 0, tier: m.plan, detail: "No charge." };
    case "quote":
      return { monthly: null, tier: m.plan, detail: "No published price." };
  }
}

export function airbridgeAt(x: Inputs): Price {
  const r = airbridgeMonthly(x.mau, x.eventsPerDay);
  return {
    monthly: r.cost,
    tier: AIRBRIDGE.name,
    detail:
      `${n(r.dataPoints)} data points` +
      (r.dataPoints <= AIRBRIDGE.includedDataPoints
        ? `, within the ${n(AIRBRIDGE.includedDataPoints)} included.`
        : `, ${n(r.dataPoints - AIRBRIDGE.includedDataPoints)} over at $0.0001 each.`),
  };
}

export const fmtUsd = usd;
export const fmtN = n;

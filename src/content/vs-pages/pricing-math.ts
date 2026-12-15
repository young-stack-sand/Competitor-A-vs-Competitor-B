import type { VsPage } from "./types";

type Est = NonNullable<VsPage["estimator"]>;

/** Per-conversion vendor (A): list price per month, and year one after the free allowance. */
export function perConversion(c: Est, paidPerMonth: number) {
  const annual = paidPerMonth * 12;
  return { monthly: paidPerMonth * c.aRate, yearOne: Math.max(0, annual - c.aFreeAnnual) * c.aRate };
}

/** Quote-only vendor (B): free under its free allowance, otherwise the named tier. Never a price. */
export function quoteTier(c: Est, paidPerMonth: number) {
  const annual = paidPerMonth * 12;
  if (paidPerMonth <= c.bFreeMonthly) return { free: true, tier: c.bTiers[0]?.name ?? "Free" };
  const t = c.bTiers.find(
    (t) => t !== c.bTiers[0] && (t.minAnnual == null || annual > t.minAnnual) && (t.maxAnnual == null || annual <= t.maxAnnual),
  );
  return { free: false, tier: t?.name ?? "no published tier at this volume" };
}

// Airbridge's own offer, shared by every vs page. Keep in sync with https://www.airbridge.io/en/pricing.
// The data-point estimate uses the same formula as the calculator on that page:
//   data points / month = monthly active users × events per user per day × 2.4
export const AIRBRIDGE = {
  name: "Airbridge Core",
  priceFrom: 40, // USD per month
  includedDataPoints: 500_000,
  overagePerDataPoint: 0.0001,
  dataPointFactor: 2.4,
  trialDays: 14,
  channels: "Meta, Google Ads, Apple Ads and TikTok",
  integrations: "RevenueCat, Adapty or Superwall",
  signup: (slug: string, pos: string) =>
    `https://app.airbridge.io/signup?from=en_vs_${slug.replace(/-/g, "_")}_${pos}&selected_plan=ABR_CORE`,
  pricingUrl: "/en/pricing", usageDoc: "https://help.airbridge.io/en/guides/plans-and-payments",
} as const;

export function airbridgeMonthly(mau: number, eventsPerDay: number) {
  const dataPoints = Math.round(mau * eventsPerDay * AIRBRIDGE.dataPointFactor);
  const over = Math.max(0, dataPoints - AIRBRIDGE.includedDataPoints);
  return { dataPoints, cost: AIRBRIDGE.priceFrom + over * AIRBRIDGE.overagePerDataPoint };
}

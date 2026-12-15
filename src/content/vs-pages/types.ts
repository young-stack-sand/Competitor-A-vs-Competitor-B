// Content schema for "[Competitor A] vs [Competitor B]" pages.
// One JSON file per pair in this folder. Every claim in a page lives in its JSON,
// and every claim should be traceable to an entry in `sources`.

export type Vendor = { name: string; site: string };

export type Heading = {
  /** First line, rendered with the `.grad` gradient */
  grad: string;
  /** Second line, plain ink */
  rest: string;
};

export type Source = { label: string; url: string };

export type VsPage = {
  slug: string; // "appsflyer-vs-adjust"
  locale: "en";
  category: string; // "MMP" | "Subscription/paywall" | "Deep linking" | "Analytics" | "Cross-category"
  lastVerified: string; // "December 15, 2026"
  lastVerifiedIso: string; // "2026-12-15"
  a: Vendor;
  b: Vendor;

  seo: { title: string; description: string };

  hero: {
    label: string;
    heading: Heading;
    lede: string;
    pills: string[];
    glance: { label: string; a: string; b: string }[];
    note: { strong: string; text: string };
  };

  fit: {
    heading: Heading;
    aPoints: string[];
    bPoints: string[];
    both: string[];
    punch: string;
  };

  pricing: {
    heading: Heading;
    lede: string;
    cards: { co: string; big: string; small: string; rows: [string, string][] }[];
    footnote: string;
  };

  estimator: {
    heading: Heading;
    lede: string;
    /** AppsFlyer-style: free conversions in year one, then a per-conversion rate */
    aFreeAnnual: number;
    aRate: number;
    /** Adjust-style: free monthly allowance in year one, then quote-based tiers */
    bFreeMonthly: number;
    bTiers: { name: string; maxAnnual: number | null; minAnnual?: number }[];
    min: number;
    max: number;
    step: number;
    defaultValue: number;
    footnote: string;
  } | null; // null for pairs where neither vendor publishes usage pricing

  table: {
    heading: Heading;
    rows: [string, string, string][];
    sourcesNote: string;
  };

  deepDives: {
    label: string;
    heading: Heading;
    lede: string;
    items: { title: string; text: string }[];
  }[];

  scenarios: {
    heading: Heading;
    items: { title: string; text: string }[];
  };

  airbridge: { eb: string; title: string; body: string; fine: string };

  faq: { q: string; a: string }[];

  related: { label: string; href: string; desc: string }[];

  sources: Source[];
};

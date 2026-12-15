// Content schema for "[Competitor A] vs [Competitor B]" pages.
// One JSON file per pair in this folder. Every claim lives in the JSON and is traceable to `sources`.
// Pages are written to be timeless: no years in visible copy. `lastVerifiedIso` only feeds dateModified in JSON-LD.

export type Vendor = { name: string; site: string };
export type Heading = { grad: string; rest: string };
export type Source = { label: string; url: string };

/** Plan badge shown in the feature table. kind sets the colour. */
export type Tier = { label: string; kind: "all" | "paid" | "top" | "addon" | "none" };
export type Cell = { tier?: Tier; text: string };

export type VsPage = {
  slug: string;
  locale: "en";
  category: string;
  lastVerifiedIso: string;
  a: Vendor;
  b: Vendor;

  seo: { title: string; description: string };

  hero: { label: string; heading: Heading; lede: string };

  /** "Summary" box under the hero + prompt for the Summarize-with-AI buttons */
  summary: { bullets: string[]; aiPrompt: string };

  /** Three mini price tiles in the summary box */
  priceStrip: { a: { big: string; small: string }; b: { big: string; small: string } };

  estimator: {
    heading: Heading;
    lede: string;
    aFreeAnnual: number;
    aRate: number;
    bFreeMonthly: number;
    bTiers: { name: string; maxAnnual: number | null; minAnnual?: number }[];
    defaults: { paidInstalls: number; mau: number; eventsPerDay: number };
    footnote: string;
  } | null;

  pricing: {
    heading: Heading;
    lede: string;
    cards: { co: string; big: string; small: string; rows: [string, string][] }[];
    footnote: string;
  };

  fit: { heading: Heading; aPoints: string[]; bPoints: string[]; both: string[]; neither: string };

  table: { heading: Heading; rows: { label: string; a: Cell; b: Cell }[]; sourcesNote: string };

  deepDives: {
    label: string;
    heading: Heading;
    lede: string;
    items: { title: string; text: string }[];
    /** Optional one-line Airbridge note with a CTA */
    airbridgeNote?: string;
  }[];

  scenarios: { heading: Heading; items: { title: string; text: string }[] };

  faq: { q: string; a: string }[];
  related: { label: string; href: string; desc: string }[];
  sources: Source[];
};

// Content schema for "[Competitor A] vs [Competitor B]" pages.
// One JSON file per pair in this folder. Every claim lives in the JSON and is traceable to `sources`.
// Pages are written to be timeless: no years in visible copy. `lastVerifiedIso` only feeds dateModified in JSON-LD.

import type { PriceModel, Unit } from "./pricing-math";

export type Vendor = { name: string; site: string };
export type Heading = { grad: string; rest: string };
export type Source = { label: string; url: string };
/** Link shown on an Airbridge note: an internal page (/en/...) or an Airbridge Help Center doc */
export type AbLink = { href: string; text: string };

/** Plan badge shown in the feature table. kind sets the colour. */
export type Tier = { label: string; kind: "all" | "paid" | "top" | "addon" | "none" };
export type Cell = { tier?: Tier; text: string };

export type Ladder = { product: string; steps: { name: string; price: string; tag?: string; items: string[] }[] };

export type VsPage = {
  slug: string;
  locale: "en";
  category: string;
  lastVerifiedIso: string;
  a: Vendor;
  b: Vendor;

  seo: { title: string; description: string };

  /** Byline under the hero lede; also Article.author in JSON-LD */
  author?: { name: string; role?: string; url?: string };

  /** One line under the byline saying who publishes the page */
  disclosure?: string;

  hero: { label: string; heading: Heading; lede: string };

  /** "Summary" box under the hero + prompt for the Summarize-with-AI buttons */
  summary: { verdict?: string; bullets: string[]; aiPrompt: string };

  /** Three mini price tiles in the summary box */
  priceStrip: { a: { big: string; small: string }; b: { big: string; small: string } };

  /** Cost calculator. Each vendor's published pricing as a PriceModel (see pricing-math.ts).
   *  airbridge: "compare" = Airbridge Core shown as an alternative (MMP pairs);
   *             "addon"   = shown as what attribution would add (paywall / analytics pairs);
   *             "none"    = not shown. */
  estimator: {
    heading: Heading;
    lede: string;
    a: PriceModel;
    b: PriceModel;
    airbridge: "compare" | "addon" | "none";
    defaults: { paidInstalls: number; mau: number; eventsPerDay: number; revenue: number };
    footnote: string;
  } | null;

  pricing: {
    heading: Heading;
    lede: string;
    cards: { co: string; big: string; small: string; rows: [string, string][] }[];
    footnote: string;
  };

  fit: { heading: Heading; aPoints: string[]; bPoints: string[]; both: string[]; neither: string; airbridgeLink?: AbLink };

  table: { heading: Heading; rows: { label: string; a: Cell; b: Cell }[]; sourcesNote: string };

  deepDives: {
    label: string;
    heading: Heading;
    lede: string;
    items: { title: string; text: string }[];
    /** Optional one-line Airbridge note with a CTA */
    airbridgeNote?: string;
    airbridgeLink?: AbLink;
  }[];

  scenarios: { heading: Heading; items: { title: string; text: string }[] };

  /** Cost-vs-volume line chart (client island). Uses estimator rates. */
  costCurve?: {
    label: string;
    heading: Heading;
    lede: string;
    /** What the x axis is, and its max */
    xUnit: Unit;
    maxX: number;
    /** How the other units follow from x: MAU per monthly paid install, and monthly revenue per MAU (ARPU) */
    mauPerPaid: number;
    revenuePerMau: number;
    eventsPerDay: number;
    /** Volumes (in xUnit) for the table view */
    volumes: number[];
    assumption: string;
    footnote: string;
  };

  /** Plan-by-plan feature grid for a vendor that publishes one. p = [plan1, plan2, plan3] 1/0 */
  coverage?: {
    /** Whose plan grid this is. Defaults to "a". */
    vendor?: "a" | "b";
    label: string;
    heading: Heading;
    lede: string;
    plans: [string, string, string];
    legend: [string, string, string];
    groups: { name: string; rows: { f: string; p: [number, number, number]; note?: string }[] }[];
    note: string;
  };

  /** Packages + add-ons for a quote-only vendor */
  packages?: {
    /** Whose packages these are. Defaults to "b". */
    vendor?: "a" | "b";
    label: string;
    heading: Heading;
    lede: string;
    plans: string[];
    rows: { label: string; cells: string[] }[];
    addonsHeading: string;
    /** Badge next to the add-ons heading. Defaults to "Paid add-on"; "" hides it. */
    addonsBadge?: string;
    addons: { name: string; text: string }[];
    note: string;
  };

  /** Side-by-side tier ladders (deep linking, ad spend…) */
  ladders?: {
    label: string;
    heading: Heading;
    lede: string;
    pairs: { title: string; a: Ladder; b: Ladder }[];
    airbridgeNote?: string;
    airbridgeLink?: AbLink;
  };

  /** What each vendor bills for */
  billing?: {
    label: string;
    heading: Heading;
    lede: string;
    rows: { label: string; a: Cell; b: Cell }[];
    example?: { title: string; text: string; cols: string[]; rows: string[][]; total: string };
    airbridgeNote?: string;
    airbridgeLink?: AbLink;
  };

  platforms?: {
    label: string;
    heading: Heading;
    sdks: { a: string[]; b: string[] };
    rows: { label: string; a: Cell; b: Cell }[];
    note: string;
  };

  faq: { q: string; a: string }[];
  related: { label: string; href: string; desc: string }[];
  sources: Source[];
};

import type { VsPage } from "./types";

/** Pair pages live at /<locale>/<a>-vs-<b>. Links to pairs that aren't published yet are dropped, so the page never links to a 404. */
const PAIR = /^\/[a-z]{2}\/([a-z0-9-]+-vs-[a-z0-9-]+)$/;

export function onlyPublished(page: VsPage, published: string[]): VsPage {
  const ok = new Set(published);
  return {
    ...page,
    related: page.related.filter((r) => {
      const m = PAIR.exec(r.href);
      return !m || ok.has(m[1]);
    }),
  };
}

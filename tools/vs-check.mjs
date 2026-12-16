// Checks every pair JSON (or the ones given) before publishing.
//   node tools/vs-check.mjs                 → all pages + cross-page uniqueness report
//   node tools/vs-check.mjs <slug> [...]    → just those pages (uniqueness still compared against all)
// Exit code 1 if any ERROR.
import fs from "node:fs";
import path from "node:path";

const DIR = "src/content/vs-pages";
const allSlugs = fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
const want = process.argv.slice(2).length ? process.argv.slice(2) : allSlugs;
const live = new Set(fs.readFileSync("tools/internal-links.txt", "utf8").split("\n").filter(Boolean));
const plannedPairs = new Set(
  fs.existsSync("tools/planned-pairs.txt") ? fs.readFileSync("tools/planned-pairs.txt", "utf8").split("\n").filter(Boolean) : [],
);
const KINDS = new Set(["perUnit", "revShare", "tiers", "free", "quote"]);
const UNITS = new Set(["paidInstalls", "mau", "revenue"]);
let errors = 0;

const pages = Object.fromEntries(allSlugs.map((s) => [s, JSON.parse(fs.readFileSync(path.join(DIR, s + ".json"), "utf8"))]));

function strings(o, keyPath = "", out = []) {
  if (typeof o === "string") out.push([keyPath, o]);
  else if (Array.isArray(o)) o.forEach((v, i) => strings(v, `${keyPath}[${i}]`, out));
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) strings(v, keyPath ? `${keyPath}.${k}` : k, out);
  return out;
}
const isUrlKey = (k) => /(^|\.)(url|href|site|lastVerifiedIso|slug)$/.test(k) || /sources\[\d+\]\.url$/.test(k);

function checkModel(m, where, E) {
  if (!m || !KINDS.has(m.kind)) return E(`${where}: bad price model kind`);
  if ("unit" in m && !UNITS.has(m.unit)) E(`${where}: bad unit ${m.unit}`);
  if (m.kind === "perUnit" && !(m.rate > 0)) E(`${where}: perUnit needs rate > 0`);
  if (m.kind === "revShare" && !(m.pct > 0)) E(`${where}: revShare needs pct > 0`);
  if (m.kind === "tiers") {
    if (!Array.isArray(m.tiers) || !m.tiers.length) E(`${where}: tiers empty`);
    else if (m.tiers[m.tiers.length - 1].upTo !== null) E(`${where}: last tier needs upTo: null`);
  }
}

for (const slug of want) {
  const p = pages[slug];
  const out = [];
  const E = (m) => out.push("ERROR " + m);
  const W = (m) => out.push("warn  " + m);
  if (!p) { console.log(`${slug}: no JSON`); errors++; continue; }
  if (p.slug !== slug) E(`slug field "${p.slug}" != file name`);
  for (const k of ["seo", "hero", "summary", "pricing", "fit", "table", "scenarios", "faq", "related", "sources", "author", "disclosure"])
    if (!p[k]) E(`missing ${k}`);
  if (p.seo?.description?.length > 155) E(`meta description ${p.seo.description.length} chars (max 155)`);
  if (p.seo?.title?.length > 65) W(`title ${p.seo.title.length} chars`);
  if (!p.summary?.verdict) E("missing summary.verdict");
  if ((p.table?.rows?.length ?? 0) < 10) W(`table has ${p.table?.rows?.length} rows (10+ recommended)`);
  if ((p.faq?.length ?? 0) < 6) W(`faq has ${p.faq?.length} (6+ recommended)`);
  if ((p.scenarios?.items?.length ?? 0) < 4) W(`scenarios has ${p.scenarios?.items?.length}`);
  if ((p.sources?.length ?? 0) < 12) W(`only ${p.sources?.length} sources`);
  if (p.estimator) {
    checkModel(p.estimator.a, "estimator.a", E);
    checkModel(p.estimator.b, "estimator.b", E);
    if (!["compare", "addon", "none"].includes(p.estimator.airbridge)) E("estimator.airbridge must be compare|addon|none");
    for (const k of ["paidInstalls", "mau", "eventsPerDay", "revenue"]) if (typeof p.estimator.defaults?.[k] !== "number") E(`estimator.defaults.${k} missing`);
  }
  if (p.costCurve) {
    if (!p.estimator) E("costCurve needs estimator");
    if (!UNITS.has(p.costCurve.xUnit)) E("costCurve.xUnit");
    if (p.costCurve.xUnit === "revenue" && !(p.costCurve.revenuePerMau > 0)) E("costCurve.revenuePerMau must be > 0 when xUnit is revenue");
  }
  // timeless copy: no years in visible text
  for (const [k, v] of strings(p)) {
    if (isUrlKey(k) || k.startsWith("summary.aiPrompt")) continue;
    const y = v.match(/\b(19|20)\d{2}\b/);
    if (y && !/^https?:/.test(v)) E(`year "${y[0]}" in ${k}`);
    if (/\b350\s?x\b/i.test(v)) E(`misleading "350x" claim in ${k}`);
    for (const m of v.matchAll(/<a href="([^"]*)">/g)) {
      const h = m[1];
      if (!(h.startsWith("/") || h.startsWith("https://help.airbridge.io/"))) E(`inline link not allowed: ${h} (${k})`);
      else if (h.startsWith("/") && !live.has(h)) E(`inline link not a live page: ${h} (${k})`);
    }
  }
  for (const r of p.related ?? []) {
    const pair = /^\/en\/([a-z0-9-]+-vs-[a-z0-9-]+)$/.exec(r.href);
    if (pair) { if (!allSlugs.includes(pair[1]) && !plannedPairs.has(pair[1])) W(`related pair not built or planned: ${r.href}`); }
    else if (!live.has(r.href)) E(`related link not a live page: ${r.href}`);
    if (/\b(19|20)\d{2}\b/.test(r.label)) E(`year in related label: ${r.label}`);
  }
  for (const s of p.sources ?? []) if (!/^https:\/\//.test(s.url)) E(`source not https: ${s.url}`);
  for (const key of ["fit", "ladders", "billing"]) {
    const l = p[key]?.airbridgeLink;
    if (l && l.href.startsWith("/") && !live.has(l.href)) E(`${key}.airbridgeLink not live: ${l.href}`);
  }
  for (const d of p.deepDives ?? []) if (d.airbridgeLink?.href.startsWith("/") && !live.has(d.airbridgeLink.href)) E(`deepDive airbridgeLink not live: ${d.airbridgeLink.href}`);
  const nErr = out.filter((o) => o.startsWith("ERROR")).length;
  errors += nErr;
  console.log(`\n${slug}: ${nErr ? nErr + " error(s)" : "ok"}`);
  out.forEach((o) => console.log("  " + o));
}

// Uniqueness: sentences (8+ words) that appear on more than one page, and 5-word shingle overlap between pages.
const sent = {};
const shingles = {};
for (const [slug, p] of Object.entries(pages)) {
  const text = strings(p)
    .filter(([k]) => !isUrlKey(k) && !k.startsWith("sources") && !k.startsWith("coverage.groups") && !k.startsWith("related"))
    .map(([, v]) => v.replace(/<[^>]+>/g, ""))
    .join(" \n ");
  for (const s of text.split(/(?<=[.!?])\s+|\n/)) {
    const t = s.trim().toLowerCase();
    if (t.split(/\s+/).length >= 8) (sent[t] ??= new Set()).add(slug);
  }
  const w = text.toLowerCase().replace(/[^a-z0-9$%.\s]/g, " ").split(/\s+/).filter(Boolean);
  shingles[slug] = new Set(w.slice(0, -4).map((_, i) => w.slice(i, i + 5).join(" ")));
}
const dup = Object.entries(sent).filter(([, s]) => s.size > 1 && [...s].some((x) => want.includes(x)));
console.log(`\nUniqueness: ${dup.length} repeated sentence(s) across pages`);
dup.slice(0, 15).forEach(([t, s]) => console.log(`  [${[...s].join(", ")}] ${t.slice(0, 110)}`));
const sl = Object.keys(pages);
let worst = [];
for (let i = 0; i < sl.length; i++)
  for (let j = i + 1; j < sl.length; j++) {
    if (!want.includes(sl[i]) && !want.includes(sl[j])) continue;
    const A = shingles[sl[i]], B = shingles[sl[j]];
    let inter = 0;
    for (const x of A) if (B.has(x)) inter++;
    worst.push([inter / Math.min(A.size, B.size), sl[i], sl[j]]);
  }
worst.sort((a, b) => b[0] - a[0]);
console.log("Highest 5-word overlap between pages (share of the smaller page):");
worst.slice(0, 8).forEach(([v, a, b]) => console.log(`  ${(v * 100).toFixed(1)}%  ${a} ~ ${b}${v > 0.15 ? "   ← too similar (>15%)" : ""}`));
if (worst.some(([v]) => v > 0.15)) errors++;
process.exit(errors ? 1 : 0);

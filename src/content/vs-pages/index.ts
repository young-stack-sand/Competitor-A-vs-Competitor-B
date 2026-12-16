import fs from "node:fs";
import path from "node:path";
import type { VsPage } from "./types";
import { onlyPublished } from "./links";

// Reads src/content/vs-pages/*.json at build time (server only).
// Adding a pair = adding one JSON file; no code changes.
const DIR = path.join(process.cwd(), "src/content/vs-pages");

export function getVsSlugs(): string[] {
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""));
}

export function getVsPage(slug: string): VsPage | null {
  const file = path.join(DIR, `${slug}.json`);
  if (!/^[a-z0-9-]+$/.test(slug) || !fs.existsSync(file)) return null;
  return onlyPublished(JSON.parse(fs.readFileSync(file, "utf8")) as VsPage, getVsSlugs());
}

export type { VsPage } from "./types";

// Preview build: node tools/preview/build.mjs <slug>
// Needs: npm i -D esbuild react react-dom   (already in any Next.js app)
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const slug = process.argv[2] ?? "appsflyer-vs-adjust";
const root = process.cwd();
const cache = path.join(root, "tools/preview/.cache");
fs.mkdirSync(cache, { recursive: true });

// 1) Live compare-page CSS from airbridge.io (the chunks that hold .nhv2 / .va-* rules). Font files are dropped.
const siteCssFile = path.join(cache, "site.css");
if (!fs.existsSync(siteCssFile)) {
  const html = await (await fetch("https://www.airbridge.io/en/compare/airbridge-vs-appsflyer")).text();
  const hrefs = [...new Set(html.match(/\/_next\/static\/[^"]+\.css/g))];
  let css = "";
  for (const h of hrefs) {
    const t = await (await fetch("https://www.airbridge.io" + h)).text();
    if (t.includes(".nhv2")) css += t.replace(/@font-face\{[^}]*\}/g, "") + "\n";
  }
  fs.writeFileSync(siteCssFile, css);
}

const alias = { "@": path.join(root, "src") };
const common = { bundle: true, jsx: "automatic", alias, logLevel: "warning", loader: { ".css": "empty" } };

// 2) Client island bundle (estimator), with the page JSON injected
const page = fs.readFileSync(path.join(root, "src/content/vs-pages", `${slug}.json`), "utf8");
await build({ ...common, entryPoints: ["tools/preview/client.tsx"], outfile: path.join(cache, "client.js"), platform: "browser", minify: true, format: "iife", define: { __PAGE__: page, "process.env.NODE_ENV": '"production"' } });

// 3) Server render
await build({ ...common, entryPoints: ["tools/preview/render.tsx"], outfile: path.join(cache, "render.cjs"), platform: "node", format: "cjs" });
execFileSync("node", [path.join(cache, "render.cjs"), slug], { stdio: "inherit" });

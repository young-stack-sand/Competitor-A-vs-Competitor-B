// Renders the real <VsComparePage> to one static HTML file for review, without a Next.js app.
// It inlines the live airbridge.io compare-page CSS chunks, so what you see is what the component produces on the site.
//
//   node tools/preview/build.mjs appsflyer-vs-adjust   → tools/preview/out/appsflyer-vs-adjust.html
//
import fs from "node:fs";
import path from "node:path";
import { renderToString } from "react-dom/server";
import VsComparePage from "../../src/components/vs-page/VsComparePage";
import { getVsPage } from "../../src/content/vs-pages";

const slug = process.argv[2] ?? "appsflyer-vs-adjust";
const root = process.cwd();
const page = getVsPage(slug);
if (!page) throw new Error(`No page for ${slug}`);
// Same data the client bundle hydrates with (unpublished pair links already dropped)
fs.writeFileSync(path.join(root, "tools/preview/.cache/page.json"), JSON.stringify(page));
if (process.argv[3] === "--data") process.exit(0);
const siteCss = fs.readFileSync(path.join(root, "tools/preview/.cache/site.css"), "utf8");
const ownCss = fs.readFileSync(path.join(root, "src/components/vs-page/vs-page.css"), "utf8");
const client = fs.readFileSync(path.join(root, "tools/preview/.cache/client.js"), "utf8");

const body = renderToString(<VsComparePage page={page} fontClassName="pv-fonts" />);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.seo.title} (draft preview)</title>
<meta name="claude:search" content="Draft preview of an Airbridge comparison page for ${page.a.name} vs ${page.b.name}: pricing cards, an interactive first-year cost slider, a sourced feature table, use cases and FAQ, styled with the airbridge.io compare-page design system.">
<meta name="description" content="${page.seo.description}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@500;600&family=Geist+Mono:wght@400;500&family=Manrope:wght@400;500;600&display=swap" rel="stylesheet">
<style>
/* minimal Tailwind-preflight equivalent (the live site gets this from its Tailwind bundle) */
*,:after,:before{box-sizing:border-box;margin:0;padding:0;border:0 solid}
html{-webkit-text-size-adjust:100%;line-height:1.5}body{background:#fbfaf7}
a{color:inherit;text-decoration:inherit}ol,ul{list-style:none}table{border-collapse:collapse}
h1,h2,h3,p{font-size:inherit;font-weight:inherit}svg{display:block;vertical-align:middle}
.absolute{position:absolute}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
/* next/font variables (live site sets these via generated classes) */
.pv-fonts{--font-nhv2-display:"Geist";--font-nhv2-mono:"Geist Mono";--font-nhv2-sans:"Manrope"}
/* preview-only chrome */
.pv-bar{position:relative;z-index:60;background:#16171d;color:#fff;font:500 13px/1.4 Manrope,system-ui,sans-serif;padding:10px 20px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap;text-align:center}
.pv-bar b{color:#9fb0ff;font-weight:600}
/* preview has no site header, so the sticky nav sits at the top */
.nhv2.vsp.pv-fonts{--vsp-top:24px}
@media (max-width:900px){.nhv2.vsp.pv-fonts{--vsp-top:0px}}
</style>
<style>/* airbridge.io compare-page CSS (nhv2 + va-*), inlined from the live site */
${siteCss}</style>
<style>/* src/components/vs-page/vs-page.css */
${ownCss}</style>
</head>
<body>
<div class="pv-bar"><span><b>Draft preview</b> · not live on airbridge.io · rendered from <code>VsComparePage.tsx</code> + <code>${slug}.json</code></span></div>
<main id="vsp-root">${body}</main>
<script>${client}</script>
</body>
</html>`;

fs.mkdirSync(path.join(root, "tools/preview/out"), { recursive: true });
fs.writeFileSync(path.join(root, "tools/preview/out", `${slug}.html`), html);
console.log("wrote tools/preview/out/" + slug + ".html", (html.length / 1024).toFixed(0) + " KB");

"""Build [Competitor A] vs [Competitor B] pages from data/pairs/*.json.

Usage: python3 build.py            # builds every pair
       python3 build.py appsflyer-vs-adjust
Output: dist/<url>/index.html  (e.g. dist/en/appsflyer-vs-adjust/index.html)
"""
import json, sys, pathlib
from markupsafe import Markup
from jinja2 import Environment, FileSystemLoader, select_autoescape

ROOT = pathlib.Path(__file__).parent
env = Environment(loader=FileSystemLoader(ROOT / "templates"), autoescape=select_autoescape(["html", "j2"]))
tpl = env.get_template("vs.html.j2")


def ld(obj):
    # JSON-LD inside <script>: escape "</" so content can't close the tag
    return Markup(json.dumps(obj, ensure_ascii=False).replace("</", "<\\/"))


def build(path):
    p = json.loads(path.read_text())
    url = "https://www.airbridge.io" + p["url"]
    article = {
        "@context": "https://schema.org", "@type": "Article",
        "headline": p["seo"]["title"], "description": p["seo"]["description"],
        "dateModified": p["last_verified_iso"], "mainEntityOfPage": url,
        "publisher": {"@type": "Organization", "name": "Airbridge", "url": "https://www.airbridge.io"},
        "about": [{"@type": "SoftwareApplication", "name": p["a"]["name"], "applicationCategory": "BusinessApplication"},
                  {"@type": "SoftwareApplication", "name": p["b"]["name"], "applicationCategory": "BusinessApplication"}],
    }
    faq = {"@context": "https://schema.org", "@type": "FAQPage",
           "mainEntity": [{"@type": "Question", "name": f["q"],
                           "acceptedAnswer": {"@type": "Answer", "text": f["a"]}} for f in p["faq"]]}
    crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.airbridge.io/en"},
        {"@type": "ListItem", "position": 2, "name": "Compare", "item": "https://www.airbridge.io/en/compare"},
        {"@type": "ListItem", "position": 3, "name": f'{p["a"]["name"]} vs {p["b"]["name"]}', "item": url}]}
    html = tpl.render(p=p, jsonld_article=ld(article), jsonld_faq=ld(faq), jsonld_crumbs=ld(crumbs),
                      estimator_json=json.dumps(p["estimator"]))
    out = ROOT / "dist" / p["url"].strip("/") / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html)
    print("built", out.relative_to(ROOT))


if __name__ == "__main__":
    names = sys.argv[1:]
    files = [ROOT / "data/pairs" / f"{n}.json" for n in names] if names else sorted((ROOT / "data/pairs").glob("*.json"))
    for f in files:
        build(f)

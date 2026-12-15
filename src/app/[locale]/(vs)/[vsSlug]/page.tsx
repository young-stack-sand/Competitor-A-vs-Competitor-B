// Route: /[locale]/[a]-vs-[b]   e.g. /en/appsflyer-vs-adjust
// Static routes (e.g. /en/pricing) still win over this dynamic segment in the App Router,
// and dynamicParams = false means only slugs that have a JSON file are served (anything else 404s).
//
// TODO(implementer): wrap with the same font variables the /compare pages use.
// On the live site the wrapper carries next/font classes for --font-nhv2-display (Geist),
// --font-nhv2-mono (Geist Mono) and --font-nhv2-sans (Manrope). Import that module here and
// pass its className(s) via `fontClassName`, exactly as the compare page does.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getVsPage, getVsSlugs } from "@/content/vs-pages";
import VsComparePage from "@/components/vs-page/VsComparePage";

export const dynamicParams = false;

export function generateStaticParams() {
  return getVsSlugs().map((vsSlug) => ({ locale: "en", vsSlug }));
}

type Props = { params: Promise<{ locale: string; vsSlug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, vsSlug } = await params;
  const p = getVsPage(vsSlug);
  if (!p) return {};
  const url = `https://www.airbridge.io/${locale}/${p.slug}`;
  return {
    title: p.seo.title,
    description: p.seo.description,
    alternates: { canonical: url },
    openGraph: { title: p.seo.title, description: p.seo.description, url, type: "article" },
  };
}

export default async function Page({ params }: Props) {
  const { vsSlug } = await params;
  const page = getVsPage(vsSlug);
  if (!page) notFound();
  return <VsComparePage page={page} /* fontClassName={nhv2Fonts} */ />;
}

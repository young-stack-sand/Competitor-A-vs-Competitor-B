// Preview-only hydration of the estimator island (Next.js does this automatically for "use client" components).
import { hydrateRoot } from "react-dom/client";
import VsCostEstimator from "../../src/components/vs-page/VsCostEstimator";

declare const __PAGE__: import("../../src/content/vs-pages/types").VsPage;

const el = document.querySelector(".va-est")?.parentElement;
if (el && __PAGE__.estimator) {
  // Hydrate only the estimator card: wrap it in a container the same shape React rendered.
  const host = document.createElement("div");
  const card = document.querySelector(".va-est")!;
  card.replaceWith(host);
  host.appendChild(card);
  hydrateRoot(host, <VsCostEstimator config={__PAGE__.estimator} aName={__PAGE__.a.name} bName={__PAGE__.b.name} />);
}

// Preview-only: hydrate the server-rendered page so the client islands (calculator, AI-summary buttons) work.
// In Next.js this happens automatically for the "use client" components.
import { hydrateRoot } from "react-dom/client";
import VsComparePage from "../../src/components/vs-page/VsComparePage";

declare const __PAGE__: import("../../src/content/vs-pages/types").VsPage;

const root = document.getElementById("vsp-root");
if (root) hydrateRoot(root, <VsComparePage page={__PAGE__} fontClassName="pv-fonts" />);

"use client";

import { useState } from "react";

// "Summarize this page with" buttons. ChatGPT, Claude and Perplexity accept a prefilled prompt (?q=),
// matching the "Ask AI" links in the airbridge.io footer. Gemini has no supported prefill parameter,
// so its button copies the prompt first and then opens Gemini.
export default function VsAiSummary({ prompt, pageUrl }: { prompt: string; pageUrl: string }) {
  const [copied, setCopied] = useState(false);
  const q = encodeURIComponent(prompt.includes(pageUrl) ? prompt : `${prompt} ${pageUrl}`);
  const links = [
    { name: "ChatGPT", href: `https://chatgpt.com/?q=${q}`, icon: <ChatGptIcon /> },
    { name: "Claude", href: `https://claude.ai/new?q=${q}`, icon: <ClaudeIcon /> },
    { name: "Perplexity", href: `https://www.perplexity.ai/search?q=${q}`, icon: <PerplexityIcon /> },
  ];

  async function openGemini(e: React.MouseEvent<HTMLAnchorElement>) {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 4000);
    } catch {
      /* clipboard refused: still open Gemini */
    }
    void e;
  }

  return (
    <div className="vsp-ai">
      <span className="vsp-ai-label">Summarize this page with</span>
      <div className="vsp-ai-btns">
        {links.slice(0, 2).map((l) => (
          <a key={l.name} href={l.href} target="_blank" rel="noopener noreferrer">
            {l.icon}
            {l.name}
          </a>
        ))}
        <a href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer" onClick={openGemini}>
          <GeminiIcon />
          Gemini
        </a>
        <a href={links[2].href} target="_blank" rel="noopener noreferrer">
          {links[2].icon}
          {links[2].name}
        </a>
      </div>
      <span className="vsp-ai-copied" role="status">
        {copied ? "Prompt copied. Paste it into Gemini." : ""}
      </span>
    </div>
  );
}

function ChatGptIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M12 3.5a4 4 0 0 1 6.6 3 4 4 0 0 1 1.9 6.7 4 4 0 0 1-4.6 5.3 4 4 0 0 1-6.6-3 4 4 0 0 1-1.9-6.7A4 4 0 0 1 12 3.5Z" />
      <path d="m9 9.5 3-1.7 3 1.7v4l-3 1.7-3-1.7z" />
    </svg>
  );
}
function ClaudeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="#D97757" aria-hidden="true">
      {[0, 30, 60, 90, 120, 150].map((r) => (
        <rect key={r} x="11" y="2.5" width="2" height="19" rx="1" transform={`rotate(${r} 12 12)`} />
      ))}
    </svg>
  );
}
function GeminiIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2c.6 5.4 4.6 9.4 10 10-5.4.6-9.4 4.6-10 10-.6-5.4-4.6-9.4-10-10 5.4-.6 9.4-4.6 10-10Z" fill="#4F7CF7" />
    </svg>
  );
}
function PerplexityIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#20808D" strokeWidth="1.6" aria-hidden="true">
      <path d="M12 2v20M5 8h14v8H5zM5 8l7-6 7 6M5 16l7 6 7-6" />
    </svg>
  );
}

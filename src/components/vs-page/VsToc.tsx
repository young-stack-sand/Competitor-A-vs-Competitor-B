"use client";

import { useEffect, useRef, useState } from "react";

export type TocGroup = { title: string; items: [id: string, label: string][] };

// Section navigation. Desktop: sticky rail in the left column, current section highlighted.
// Mobile: sticky horizontal strip at the top of the content; the current chip scrolls into view.
export default function VsToc({ groups }: { groups: TocGroup[] }) {
  const ids = groups.flatMap((g) => g.items.map(([id]) => id));
  const [active, setActive] = useState<string>(ids[0] ?? "");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    // A section is "current" once its top passes 35% of the viewport height.
    const pick = () => {
      const line = window.innerHeight * 0.35;
      let cur = els[0].id;
      for (const el of els) if (el.getBoundingClientRect().top <= line) cur = el.id;
      setActive(cur);
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => {
      window.removeEventListener("scroll", pick);
      window.removeEventListener("resize", pick);
    };
    // ids are derived from props and stable for a page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mobile strip: keep the active chip visible without moving the page.
  useEffect(() => {
    const box = listRef.current;
    const a = box?.querySelector<HTMLElement>(`a[href="#${active}"]`);
    if (!box || !a || box.scrollWidth <= box.clientWidth) return;
    box.scrollTo({ left: box.scrollLeft + a.getBoundingClientRect().left - box.getBoundingClientRect().left - 20, behavior: "smooth" });
  }, [active]);

  return (
    <nav className="vsp-rail" aria-label="On this page">
      <span className="vsp-rail-h">On this page</span>
      <div className="vsp-rail-list" ref={listRef}>
        {groups.map((g) => (
          <div className="vsp-rail-g" key={g.title}>
            <span className="vsp-rail-gt">{g.title}</span>
            {g.items.map(([id, label]) => (
              <a key={id} href={`#${id}`} className={id === active ? "on" : undefined} aria-current={id === active ? "location" : undefined}>
                {label}
              </a>
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
}

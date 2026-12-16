import { useEffect, useState } from "react";

export interface TocHeading {
  id: string;
  text: string;
}

export default function PostToc({ headings }: { headings: TocHeading[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    setActiveId(null);
    const passed = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) passed.add(entry.target.id);
          else passed.delete(entry.target.id);
        }
        setActiveId(headings.filter((h) => passed.has(h.id)).at(-1)?.id ?? null);
      },
      // The huge top margin keeps every heading above the line "intersecting", so a
      // fast jump down the page cannot skip one.
      { rootMargin: "1000000px 0px -70% 0px" },
    );
    for (const { id } of headings) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [headings]);

  return (
    <nav aria-label="On this page" className="post-toc">
      <p className="label-mono text-slate">On this page</p>
      <ul>
        {headings.map(({ id, text }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={activeId === id ? "location" : undefined}>
              {text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

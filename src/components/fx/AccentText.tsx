import { useCallback, useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { useMotionPaused } from "@/lib/motion-pref";

const FACES = ["accent-pixel", "accent-mono", "accent-serif"] as const;

interface AccentTextProps {
  children: string;
  className?: string;
  /** Which typeface to open on: 0 pixel, 1 mono, 2 serif italic. */
  start?: 0 | 1 | 2;
}

/**
 * The orange phrase in a heading. It re-renders itself in a different
 * typeface every few seconds (and on hover), flickering through the others on
 * the way, like a terminal settling on a font.
 */
export default function AccentText({ children, className = "", start = 0 }: AccentTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [face, setFace] = useState<number>(start);
  const timers = useRef<number[]>([]);
  const inView = useInView(ref, { margin: "-10% 0px -10% 0px" });
  const paused = useMotionPaused();

  const advance = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    // Flicker: two faces ahead, back to where we were, then land one ahead.
    setFace((f) => (f + 2) % FACES.length);
    timers.current = [
      window.setTimeout(() => setFace((f) => (f + 1) % FACES.length), 70),
      window.setTimeout(() => setFace((f) => (f + 1) % FACES.length), 140),
    ];
  }, []);

  useEffect(() => {
    if (!inView || paused) return;
    // Offset each instance so headings on screen together don't switch in sync.
    const period = 4200 + (children.length % 5) * 380;
    const id = window.setInterval(advance, period);
    return () => window.clearInterval(id);
  }, [inView, paused, advance, children]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  return (
    <span
      ref={ref}
      className={`accent ${FACES[face]} ${className}`}
      onMouseEnter={paused ? undefined : advance}
    >
      {children}
    </span>
  );
}

import { useEffect, useRef, type ElementType } from "react";
import { useInView } from "framer-motion";
import { useMotionPaused } from "@/lib/motion-pref";

const GLYPHS = "#$%&/<>=+*01[]{}";

/**
 * Decode `text` left to right. The real text never leaves the DOM (crawlers,
 * screen readers and the pre-render snapshot always see it); the scramble is
 * painted through a `data-s` attribute, see `.fx-text` in index.css.
 */
function playScramble(el: HTMLElement, text: string, duration = 520): () => void {
  const start = performance.now();
  let raf = 0;
  let lastTick = -1;

  const frame = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const tick = Math.floor((now - start) / 42);
    if (tick !== lastTick) {
      lastTick = tick;
      const revealed = Math.floor(t * text.length);
      let out = text.slice(0, revealed);
      for (let i = revealed; i < text.length; i++) {
        const ch = text[i];
        out += ch === " " ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      el.dataset.s = out;
    }
    if (t < 1) {
      raf = requestAnimationFrame(frame);
    } else {
      delete el.dataset.s;
    }
  };

  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    delete el.dataset.s;
  };
}

interface ScrambleTextProps {
  text: string;
  className?: string;
  as?: ElementType;
  /** Delay before the first decode, in ms. */
  delay?: number;
  /** Replay when hovered. */
  hover?: boolean;
  /** Change this value to replay the decode. */
  playKey?: string | number;
}

export default function ScrambleText({
  text,
  className = "",
  as: Tag = "span",
  delay = 0,
  hover = false,
  playKey,
}: ScrambleTextProps) {
  const ref = useRef<HTMLElement>(null);
  const cancel = useRef<(() => void) | null>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });
  const paused = useMotionPaused();

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView || paused) return;
    const timer = window.setTimeout(() => {
      cancel.current?.();
      cancel.current = playScramble(el, text);
    }, delay);
    return () => {
      window.clearTimeout(timer);
      cancel.current?.();
      cancel.current = null;
    };
  }, [inView, paused, text, delay, playKey]);

  const replay = () => {
    const el = ref.current;
    if (!el || paused) return;
    cancel.current?.();
    cancel.current = playScramble(el, text, 360);
  };

  return (
    <Tag ref={ref} className={`fx-text ${className}`} onMouseEnter={hover ? replay : undefined}>
      {text}
    </Tag>
  );
}

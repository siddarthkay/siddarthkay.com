import { useEffect, useRef } from "react";
import { useInView } from "framer-motion";
import { useMotionPaused } from "@/lib/motion-pref";

interface CountUpProps {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
  duration?: number;
}

/**
 * Counts up to `value` once it scrolls into view. Like ScrambleText, the real
 * figure stays in the DOM and the running count is painted through `data-s`.
 */
export default function CountUp({ value, decimals = 0, suffix = "", className = "", duration = 1100 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });
  const paused = useMotionPaused();
  const final = value.toFixed(decimals) + suffix;

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView || paused) return;
    const start = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      if (t < 1) {
        el.dataset.s = (value * eased).toFixed(decimals) + suffix;
        raf = requestAnimationFrame(frame);
      } else {
        delete el.dataset.s;
      }
    };

    el.dataset.s = (0).toFixed(decimals) + suffix;
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      delete el.dataset.s;
    };
  }, [inView, paused, value, decimals, suffix, duration]);

  return (
    <span ref={ref} className={`fx-text tabular-nums ${className}`}>
      {final}
    </span>
  );
}

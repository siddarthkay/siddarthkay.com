import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { animate, motion, useTransform, type MotionValue } from "framer-motion";
import { clamp01, easeOutExpo, visibleWhenShown } from "@/lib/motion";

/** viewBox of the mark, cropped from the 512 logo grid with room for the handle's pulse. */
const VB = { x: 96, y: 78, w: 312, h: 364 };

/** Travel of the bottom dot along its bar. */
const SLIDE_FROM = 137;
const SLIDE_LEN = 151;

/** Centre line of the top stroke, walked from its open end round to where the dot rests. */
const TRACK: [number, number][] = [
  [294, 221],
  [155, 221],
  [155, 115],
  [363, 115],
  [363, 178],
];

const TRACK_LENGTHS = TRACK.slice(1).map(([x, y], i) => Math.abs(x - TRACK[i][0]) + Math.abs(y - TRACK[i][1]));
const TRACK_TOTAL = TRACK_LENGTHS.reduce((a, b) => a + b, 0);

function pointOnTrack(t: number): { x: number; y: number } {
  let remaining = clamp01(t) * TRACK_TOTAL;
  for (let i = 0; i < TRACK_LENGTHS.length; i++) {
    const len = TRACK_LENGTHS[i];
    if (remaining <= len) {
      const k = remaining / len;
      return {
        x: TRACK[i][0] + (TRACK[i + 1][0] - TRACK[i][0]) * k,
        y: TRACK[i][1] + (TRACK[i + 1][1] - TRACK[i][1]) * k,
      };
    }
    remaining -= len;
  }
  const last = TRACK[TRACK.length - 1];
  return { x: last[0], y: last[1] };
}

const STROKES = ["M363 178 V115 H155 V221 H294", "M212 301 H362", "M137 399 H288"];
const PARCHMENT = "hsl(38 25% 94%)";
const BURNT = "hsl(25 67% 50%)";

/** The mark at rest: strokes draw in once, dots in their home positions. For page headers. */
export function StaticMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} className={className} role="img" aria-label="Siddarth Kumar mark">
      <g fill="none" stroke={PARCHMENT} strokeWidth={44} strokeLinecap="round" strokeLinejoin="round">
        {STROKES.map((d, i) => (
          <motion.path
            key={d}
            d={d}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: i === 0 ? 1.1 : 0.7, ease: easeOutExpo, delay: 0.25 + i * 0.2 }}
          />
        ))}
      </g>
      <motion.g fill={BURNT} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.4 }}>
        <circle cx={363} cy={178} r={22} />
        <circle cx={SLIDE_FROM + SLIDE_LEN} cy={399} r={22} />
      </motion.g>
    </svg>
  );
}

interface HeroMarkProps {
  /** Combined slide progress, 0 (off) to 1 (on). Drives both dots. */
  t: MotionValue<number>;
  /** The part of `t` the visitor controls by dragging. */
  drag: MotionValue<number>;
  /** Fired once when the dot is slid all the way across. */
  onComplete: () => void;
  /** Whether the handle accepts input (false once the intro has played out). */
  interactive: MotionValue<"auto" | "none">;
}

/**
 * The SK mark, redrawn as live SVG. Its lower bar is a switch: slide the dot
 * across and the page starts. The upper dot rides its stroke in step.
 */
export default function HeroMark({ t, drag, onComplete, interactive }: HeroMarkProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const grab = useRef<number | null>(null);
  const done = useRef(false);

  const handleX = useTransform(t, (v) => SLIDE_LEN * v);
  const topX = useTransform(t, (v) => pointOnTrack(v).x);
  const topY = useTransform(t, (v) => pointOnTrack(v).y);
  const strokeOpacity = useTransform(t, [0, 1], [0.5, 1]);
  const hintOpacity = useTransform(t, [0, 0.35], [1, 0]);
  const hintVisibility = useTransform(hintOpacity, visibleWhenShown);

  const toT = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return 0;
    const r = svg.getBoundingClientRect();
    const x = VB.x + ((clientX - r.left) / r.width) * VB.w;
    return (x - SLIDE_FROM) / SLIDE_LEN;
  };

  const complete = () => {
    if (done.current) return;
    done.current = true;
    animate(drag, 1, { duration: 0.2, ease: easeOutExpo });
    onComplete();
    // Re-arm once the scripted scroll has taken over.
    window.setTimeout(() => {
      done.current = false;
    }, 1800);
  };

  const onPointerDown = (e: PointerEvent<SVGGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = toT(e.clientX) - t.get();
  };

  const onPointerMove = (e: PointerEvent<SVGGElement>) => {
    if (grab.current === null) return;
    const next = clamp01(toT(e.clientX) - grab.current);
    drag.set(next);
    if (next >= 0.985) {
      grab.current = null;
      complete();
    }
  };

  const onPointerUp = () => {
    if (grab.current === null) return;
    grab.current = null;
    if (drag.get() > 0.6) complete();
    else animate(drag, 0, { duration: 0.5, ease: easeOutExpo });
  };

  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight" || e.key === "End") {
      e.preventDefault();
      complete();
    }
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`}
      className="block h-full w-full overflow-visible"
      role="img"
      aria-label="Siddarth Kumar mark"
    >
      <motion.g
        fill="none"
        stroke="hsl(38 25% 94%)"
        strokeWidth={44}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ opacity: strokeOpacity }}
      >
        <motion.path
          d="M363 178 V115 H155 V221 H294"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: easeOutExpo, delay: 0.1 }}
        />
        <motion.path
          d="M212 301 H362"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, ease: easeOutExpo, delay: 0.45 }}
        />
        <motion.path
          d="M137 399 H288"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, ease: easeOutExpo, delay: 0.6 }}
        />
      </motion.g>

      {/* Slide-this-way chevrons, printed on the lower bar */}
      <motion.g
        style={{ opacity: hintOpacity, visibility: hintVisibility }}
        fill="none"
        stroke="hsl(222 48% 10%)"
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {[196, 222, 248].map((x, i) => (
          <path key={x} d={`M${x} 389 l10 10 l-10 10`} className="mark-chevron" style={{ animationDelay: i * 0.18 + "s" }} />
        ))}
      </motion.g>

      {/* Upper dot rides the stroke */}
      <motion.circle cx={topX} cy={topY} r={22} fill="hsl(25 67% 50%)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1, duration: 0.4 }} />

      {/* Lower dot: the handle */}
      <motion.g
        role="button"
        tabIndex={0}
        aria-label="Start: slide the dot to the right, or press Enter"
        className="mark-handle"
        style={{ pointerEvents: interactive, x: handleX }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.1, duration: 0.4 }}
      >
        <motion.circle cx={SLIDE_FROM} cy={399} r={22} fill="none" stroke="hsl(25 67% 50%)" strokeWidth={2} className="mark-pulse" style={{ opacity: hintOpacity, visibility: hintVisibility }} />
        <circle cx={SLIDE_FROM} cy={399} r={22} fill="hsl(25 67% 50%)" />
        <circle cx={SLIDE_FROM} cy={399} r={30} fill="none" stroke="hsl(38 25% 94%)" strokeWidth={3} className="mark-focus" />
        {/* Generous hit area for thumbs */}
        <circle cx={SLIDE_FROM} cy={399} r={46} fill="transparent" />
      </motion.g>
    </svg>
  );
}

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { mulberry32 } from "@/lib/motion";

type Cell = "pass" | "open" | "fail";

interface Chain {
  left: number;
  top: number;
  cells: Cell[];
  duration: number;
  delay: number;
}

function buildChains(): Chain[] {
  const rand = mulberry32(73);
  const chains: Chain[] = [];
  const rows = 13;
  for (let row = 0; row < rows; row++) {
    const perRow = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < perRow; i++) {
      const count = 3 + Math.floor(rand() * 6);
      const cells: Cell[] = Array.from({ length: count }, () => {
        const r = rand();
        return r < 0.62 ? "pass" : r < 0.9 ? "open" : "fail";
      });
      chains.push({
        left: (i / perRow) * 100 + rand() * (100 / perRow) * 0.6,
        top: 4 + (row / rows) * 94 + rand() * 3,
        cells,
        duration: 16 + rand() * 14,
        delay: -rand() * 20,
      });
    }
  }
  return chains;
}

/** How far the pointer's influence reaches, in px. */
const REACH = 300;
/** How far a strip leans toward the pointer at point-blank range, in px. */
const PULL = 10;

/**
 * Scattered run histories: each strip is a pipeline, each cell a stage that
 * passed, is pending, or failed.
 *
 * Give it the section it sits in (`hostRef`) and it answers the mouse: a soft
 * light follows the pointer, and strips within reach brighten and lean toward
 * it. It all stays behind the content; nothing is drawn over the text.
 */
export default function RunChains({ hostRef }: { hostRef?: RefObject<HTMLElement> }) {
  const chains = useMemo(buildChains, []);
  const fieldRef = useRef<HTMLDivElement>(null);
  const stripsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef?.current;
    const field = fieldRef.current;
    const strips = stripsRef.current;
    if (!host || !field || !strips) return;
    // Only for devices with a real hovering pointer.
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const els = [...strips.children] as HTMLElement[];
    const near = new Float32Array(els.length);
    let centers: { x: number; y: number }[] = [];
    const measure = () => {
      centers = els.map((el) => ({ x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2 }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(strips);

    let raf = 0;
    let px = 0;
    let py = 0;

    const apply = () => {
      raf = 0;
      field.style.setProperty("--glow-x", px.toFixed(0) + "px");
      field.style.setProperty("--glow-y", py.toFixed(0) + "px");
      els.forEach((el, i) => {
        const dx = px - centers[i].x;
        const dy = py - centers[i].y;
        const d = Math.hypot(dx, dy);
        const n = d < REACH ? (1 - d / REACH) ** 1.5 : 0;
        if (n === near[i]) return;
        near[i] = n;
        el.style.setProperty("--near", n.toFixed(3));
        el.style.setProperty("--pull-x", (d > 1 ? (dx / d) * n * PULL : 0).toFixed(1) + "px");
        el.style.setProperty("--pull-y", (d > 1 ? (dy / d) * n * PULL : 0).toFixed(1) + "px");
      });
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = field.getBoundingClientRect();
      px = e.clientX - rect.left;
      py = e.clientY - rect.top;
      field.dataset.on = "true";
      if (!raf) raf = requestAnimationFrame(apply);
    };

    const onLeave = () => {
      field.dataset.on = "false";
      els.forEach((el, i) => {
        if (near[i] === 0) return;
        near[i] = 0;
        el.style.setProperty("--near", "0");
        el.style.setProperty("--pull-x", "0px");
        el.style.setProperty("--pull-y", "0px");
      });
    };

    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    return () => {
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      observer.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [hostRef]);

  return (
    <div ref={fieldRef} className="run-field" data-on="false" aria-hidden="true">
      <div className="run-glow" />
      <div ref={stripsRef} className="run-chains">
        {chains.map((chain, i) => (
          <span
            key={i}
            className="run-chain"
            style={{ left: chain.left + "%", top: chain.top + "%", animationDuration: chain.duration + "s", animationDelay: chain.delay + "s" }}
          >
            {chain.cells.map((cell, j) => (
              <i key={j} data-cell={cell} />
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ScrambleText from "@/components/fx/ScrambleText";
import { ease } from "@/lib/motion";
import { scrollToStage, setActiveStage, type Stage } from "@/lib/stages";

/** Distance of the rail from the left edge of the page. */
const RAIL_X = 28;
/** The thread's head sits this far down the viewport. Keep in step with `view-timeline-inset` in index.css. */
const HEAD = 0.75;
/** Corner radius where a branch leaves the rail. */
const R = 16;
/** Height of the fixed nav above the stage bar. */
const NAV_H = 51;

interface Geometry {
  nodes: number[];
  branches: ({ y: number; w: number } | null)[];
}

/**
 * Wraps the stages of a page and draws the run through them: a rail down the
 * left edge whose fill follows the scroll, a branch into each stage as the
 * head reaches it, a chip riding the head, and the stage bar under the nav.
 * Each stage is an element with the stage's id; the branch aims at the
 * `[data-thread-anchor]` inside it.
 *
 * `syncNav` is for pages whose stages are already links in the main nav (the
 * home page): the nav marks the current stage, and the stage bar only shows
 * on phones, where the nav's links are folded away.
 */
export default function ScrollThread({
  stages,
  syncNav = false,
  children,
}: {
  stages: Stage[];
  syncNav?: boolean;
  children: ReactNode;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const geoRef = useRef<Geometry>({ nodes: [], branches: [] });
  const stagesRef = useRef(stages);
  stagesRef.current = stages;
  // Re-measure when the set of stages changes (a filtered list, say), not on every render.
  const stageKey = stages.map((s) => s.id).join("|");

  const [geo, setGeo] = useState<Geometry>({ nodes: [], branches: [] });
  const [active, setActive] = useState(-1);
  const [reached, setReached] = useState(0);
  const [inScope, setInScope] = useState(false);
  const [barOn, setBarOn] = useState(false);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    // The CSS scroll-driven fill covers browsers that support it; drive it by hand elsewhere.
    const nativeFill =
      typeof CSS !== "undefined" && CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
    const allowMotion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    const manualFill = !nativeFill && allowMotion;

    const measure = () => {
      const box = wrap.getBoundingClientRect();
      const next: Geometry = { nodes: [], branches: [] };
      for (const stage of stagesRef.current) {
        const section = document.getElementById(stage.id);
        if (!section) {
          next.nodes.push(Number.POSITIVE_INFINITY);
          next.branches.push(null);
          continue;
        }
        const s = section.getBoundingClientRect();
        next.nodes.push(Math.round(s.top - box.top));
        const anchor = section.querySelector<HTMLElement>("[data-thread-anchor]");
        if (anchor) {
          const a = anchor.getBoundingClientRect();
          const w = Math.round(a.left - box.left - RAIL_X - 14);
          next.branches.push(w > R * 2 ? { y: Math.round(a.top + a.height / 2 - box.top), w } : null);
        } else {
          next.branches.push(null);
        }
      }
      geoRef.current = next;
      setGeo((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };

    let raf = 0;
    const update = () => {
      raf = 0;
      const box = wrap.getBoundingClientRect();
      const headY = window.innerHeight * HEAD - box.top;
      const { nodes, branches } = geoRef.current;

      let nextActive = -1;
      nodes.forEach((y, i) => {
        if (y <= headY) nextActive = i;
      });
      setActive(nextActive);
      setReached(branches.filter((b) => b && b.y <= headY).length);
      setInScope(headY >= 0 && headY <= box.height);
      setBarOn(box.top <= NAV_H + 1 && box.bottom > NAV_H + 80);

      if (manualFill && fillRef.current) {
        const k = Math.min(1, Math.max(0, headY / box.height));
        fillRef.current.style.transform = "scaleY(" + k + ")";
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const remeasure = () => {
      measure();
      update();
    };
    remeasure();

    const observer = new ResizeObserver(remeasure);
    observer.observe(wrap);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", remeasure);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", remeasure);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [stageKey]);

  const stage = active >= 0 ? stages[active] ?? null : null;
  const stageId = stage?.id ?? null;

  useEffect(() => {
    if (!syncNav) return;
    setActiveStage(stageId);
    return () => setActiveStage(null);
  }, [syncNav, stageId]);

  return (
    <div ref={wrapRef} className="relative">
      {/* Rail, nodes and branches: desktop gutters only */}
      <div className="pointer-events-none absolute inset-0 z-20 hidden xl:block" aria-hidden="true">
        <div className="thread-rail" style={{ left: RAIL_X }}>
          <div ref={fillRef} className="thread-fill" />
        </div>
        {geo.nodes.map((y, i) =>
          Number.isFinite(y) && stages[i] ? (
            <span key={stages[i].id} className="thread-node" data-on={i <= active} style={{ top: y, left: RAIL_X }} />
          ) : null
        )}
        {geo.branches.map((b, i) =>
          b && stages[i] ? (
            <svg
              key={stages[i].id}
              className="thread-branch"
              data-on={i < reached}
              style={{ top: b.y - R, left: RAIL_X, width: b.w, height: R + 4 }}
            >
              <path d={`M0.5 0 Q0.5 ${R} ${R} ${R} H${b.w - 5}`} pathLength={1} />
              <rect x={b.w - 5} y={R - 2.5} width={5} height={5} />
            </svg>
          ) : null
        )}
      </div>

      {children}

      <StageBar stages={stages} active={active} on={barOn} phoneOnly={syncNav} />

      {/* The head of the thread, and the chip that rides it */}
      <AnimatePresence>
        {inScope && stage && (
          <motion.div
            key="head"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none fixed z-30 hidden xl:block"
            style={{ left: RAIL_X, top: HEAD * 100 + "vh" }}
          >
            <span className="absolute -left-[5px] -top-[5px] block h-[11px] w-[11px] bg-burnt" />
            <span className="absolute left-[6px] top-0 hidden h-px w-[11px] bg-burnt min-[1440px]:block" />
            <div className="thread-chip absolute left-[17px] top-0 hidden -translate-y-1/2 min-[1440px]:block">
              <motion.div
                key={stage.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease }}
              >
                <p className="mb-1.5 flex items-center gap-1.5 font-mono text-[0.625rem] leading-none text-parchment/50">
                  <span className="text-burnt">$</span>
                  <ScrambleText text={stage.chip.cmd} playKey={stage.id} />
                </p>
                <p className="font-sans text-[0.9375rem] font-medium leading-tight text-parchment">{stage.chip.title}</p>
                <p className="mt-1.5 font-mono text-[0.625rem] leading-none text-parchment/40">{stage.chip.meta}</p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Sticky stepper under the nav: where you are in the run, and a way to jump. */
function StageBar({
  stages,
  active,
  on,
  phoneOnly,
}: {
  stages: Stage[];
  active: number;
  on: boolean;
  phoneOnly: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  // On narrow screens the bar scrolls sideways; keep the current stage in view.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const item = scroller?.children[active] as HTMLElement | undefined;
    if (!scroller || !item) return;
    scroller.scrollTo({ left: item.offsetLeft - 24, behavior: "smooth" });
  }, [active]);

  return (
    <motion.nav
      aria-label="Sections"
      aria-hidden={!on}
      initial={false}
      animate={
        on
          ? { y: 0, opacity: 1, visibility: "visible" }
          : { y: -44, opacity: 0, transitionEnd: { visibility: "hidden" } }
      }
      transition={{ duration: 0.35, ease }}
      className={`fixed left-0 right-0 top-[51px] z-40 border-b border-parchment/10 bg-midnight ${phoneOnly ? "md:hidden" : ""}`}
    >
      <div
        ref={scrollerRef}
        className="no-scrollbar relative mx-auto flex h-10 max-w-5xl items-center gap-7 overflow-x-auto px-6 md:grid md:gap-0 md:px-8 md:[grid-template-columns:repeat(var(--stages),minmax(0,1fr))]"
        style={{ "--stages": Math.max(stages.length, 6) } as CSSProperties}
      >
        {stages.map((s, i) => {
          const current = i === active;
          return (
            <button
              key={s.id}
              type="button"
              aria-current={current ? "step" : undefined}
              onClick={() => scrollToStage(s.id)}
              className="group flex shrink-0 items-baseline gap-2 text-left"
            >
              <span
                className={`font-mono text-[0.625rem] tabular-nums transition-colors duration-300 ${
                  current ? "text-burnt" : "text-parchment/35"
                }`}
              >
                {s.index}
              </span>
              <span
                className={`font-sans text-[0.875rem] transition-colors duration-300 ${
                  current ? "text-parchment" : "text-parchment/50 group-hover:text-parchment/85"
                }`}
              >
                {s.label}
              </span>
            </button>
          );
        })}
      </div>
    </motion.nav>
  );
}

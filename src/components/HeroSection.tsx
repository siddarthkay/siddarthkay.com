import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type AnimationPlaybackControls,
} from "framer-motion";
import PageViews from "@/components/PageViews";
import LogStream from "@/components/fx/LogStream";
import Magnetic from "@/components/fx/Magnetic";
import ScrambleText from "@/components/fx/ScrambleText";
import HeroMark from "@/components/hero/HeroMark";
import RunChains from "@/components/hero/RunChains";
import { clamp01, lerp, range, smooth, visibleWhenShown } from "@/lib/motion";
import { scrollToStage } from "@/lib/stages";

/** Where the mark settles once the intro has played, relative to the stage centre. */
interface Rest {
  dx: number;
  dy: number;
  scale: number;
  /** False on narrow screens, where there is no slot and the mark fades out instead. */
  settles: boolean;
}

const NO_REST: Rest = { dx: 0, dy: 0, scale: 0.5, settles: true };

/** Offset of `el` inside `ancestor`, from layout only (ignores transforms mid-animation). */
function offsetWithin(el: HTMLElement, ancestor: HTMLElement) {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== ancestor) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

/**
 * The opening. While pinned, scroll position scrubs one continuous move: a
 * wall of build output with the mark at its centre resolves into the hero.
 * Sliding the mark's dot plays the same move for you. Plays every time the
 * home page opens; skipped entirely for visitors who prefer reduced motion.
 */
export default function HeroSection() {
  const wrapRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const scripted = useRef<AnimationPlaybackControls | null>(null);

  const reducedMotion = useReducedMotion();
  const pinned = !reducedMotion;

  const { scrollYProgress } = useScroll({ target: wrapRef, offset: ["start start", "end end"] });
  const p = useTransform(scrollYProgress, (v) => (pinned ? clamp01(v) : 1));

  // Where the mark comes to rest, measured from the layout. Held in state on
  // purpose: a re-render recomputes every transform below, which matters when
  // the intro is skipped and no scroll ever arrives to refresh them.
  const [rest, setRest] = useState<Rest>(NO_REST);

  useLayoutEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      const mark = markRef.current;
      const slot = slotRef.current;
      if (!stage || !mark) return;
      const next: Rest =
        !slot || slot.offsetParent === null
          ? { ...NO_REST, settles: false }
          : (() => {
              const o = offsetWithin(slot, stage);
              return {
                dx: Math.round(o.x + slot.offsetWidth / 2 - stage.clientWidth / 2),
                dy: Math.round(o.y + slot.offsetHeight / 2 - stage.clientHeight / 2),
                scale: Math.round((slot.offsetHeight / mark.offsetHeight) * 1000) / 1000,
                settles: true,
              };
            })();
      setRest((prev) =>
        prev.dx === next.dx && prev.dy === next.dy && prev.scale === next.scale && prev.settles === next.settles
          ? prev
          : next
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (stageRef.current) observer.observe(stageRef.current);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => observer.disconnect();
  }, [pinned]);

  // The slide: whichever is further along, the visitor's drag or their scroll.
  const drag = useMotionValue(0);
  const slide = useTransform(() => Math.max(drag.get(), range(p.get(), 0, 0.3)));

  const move = useTransform(p, (v) => smooth(range(v, 0.26, 0.92)));
  const markX = useTransform(move, (m) => rest.dx * m);
  const markY = useTransform(move, (m) => rest.dy * m);
  const markScale = useTransform(move, (m) => lerp(1, rest.scale, m));
  // No slot (narrow screens): the mark bows out as the name comes in.
  const markOpacity = useTransform(p, (v) => (rest.settles ? 1 : 1 - range(v, 0.3, 0.6)));

  const introOpacity = useTransform(p, [0, 0.16], [1, 0]);
  const introEvents = useTransform(p, (v) => (v < 0.2 ? "auto" : "none"));
  const streamOpacity = useTransform(p, [0.12, 0.8], [1, 0]);
  const chainsOpacity = useTransform(p, [0.4, 0.95], [0, 1]);

  const eyebrowOpacity = useTransform(p, [0.4, 0.68], [0, 1]);
  const line1Y = useTransform(p, [0.42, 0.78], ["130%", "0%"]);
  const line2Y = useTransform(p, [0.5, 0.86], ["130%", "0%"]);
  const ruleScale = useTransform(p, [0.6, 0.9], [0, 1]);
  const bodyOpacity = useTransform(p, [0.64, 0.94], [0, 1]);
  const bodyY = useTransform(p, [0.64, 0.94], [18, 0]);
  const mastOpacity = useTransform(p, [0.72, 0.98], [0, 1]);
  const contentEvents = useTransform(p, (v) => (v > 0.7 ? "auto" : "none"));

  // Faded-out layers are also taken out of rendering, tab order and the pre-render snapshot.
  const introVisibility = useTransform(introOpacity, visibleWhenShown);
  const streamVisibility = useTransform(streamOpacity, visibleWhenShown);
  const chainsVisibility = useTransform(chainsOpacity, visibleWhenShown);
  const eyebrowVisibility = useTransform(eyebrowOpacity, visibleWhenShown);
  const bodyVisibility = useTransform(bodyOpacity, visibleWhenShown);
  const mastVisibility = useTransform(mastOpacity, visibleWhenShown);
  const markVisibility = useTransform(markOpacity, visibleWhenShown);

  useMotionValueEvent(p, "change", (v) => {
    // Scroll owns the slide from here; let go of the drag so scrolling back up rewinds cleanly.
    if (v >= 0.3 && drag.get() !== 0) drag.set(0);
  });

  const pinEnd = () => {
    const wrap = wrapRef.current;
    return wrap ? wrap.offsetTop + wrap.offsetHeight - window.innerHeight : 0;
  };

  /** Play the intro by scrolling the page through the pinned range. */
  const playIntro = useCallback((duration: number) => {
    scripted.current?.stop();
    scripted.current = animate(window.scrollY, pinEnd(), {
      duration,
      ease: [0.6, 0, 0.2, 1],
      onUpdate: (v) => window.scrollTo({ top: v, behavior: "instant" }),
    });
  }, []);

  // Any scroll input from the visitor takes the wheel back.
  useEffect(() => {
    const stop = () => scripted.current?.stop();
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    return () => {
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      stop();
    };
  }, []);

  // Keyboard users tabbing into the hero shouldn't land on invisible controls.
  const revealOnFocus = () => {
    if (pinned && p.get() < 0.9) window.scrollTo({ top: pinEnd(), behavior: "instant" });
  };

  return (
    <section ref={wrapRef} className={pinned ? "relative h-[190svh]" : "relative"}>
      <div
        ref={stageRef}
        className={`${
          pinned ? "sticky top-0 h-[100svh]" : "relative min-h-[100svh] py-16"
        } flex flex-col justify-center overflow-hidden bg-midnight text-parchment`}
      >
        {/* Backdrop */}
        <div className="hero-glow" aria-hidden="true" />
        <motion.div className="absolute inset-0" style={{ opacity: streamOpacity, visibility: streamVisibility }}>
          <LogStream />
        </motion.div>
        <motion.div className="absolute inset-0" style={{ opacity: chainsOpacity, visibility: chainsVisibility }}>
          <RunChains hostRef={stageRef} />
        </motion.div>

        {/* Hero */}
        <motion.div
          className="relative z-10 mx-auto w-full max-w-5xl px-6 pt-[51px] md:px-8"
          style={{ pointerEvents: contentEvents }}
          onFocusCapture={revealOnFocus}
        >
          <motion.div
            style={{ opacity: mastOpacity, visibility: mastVisibility }}
            className="mb-[clamp(1.25rem,4.5svh,2.5rem)] flex items-center justify-between border-b border-t border-parchment/15 py-2 [@media(max-height:700px)]:hidden"
          >
            <span className="label-mono text-parchment/45">Vol. XII · Est. 2014</span>
            <span className="label-mono hidden text-parchment/45 sm:block">Infrastructure Engineering</span>
            <span className="flex items-center gap-4">
              <PageViews className="text-parchment/35" />
              <span className="label-mono text-burnt">Currently heads-down · Requests considered</span>
            </span>
          </motion.div>

          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-[1fr_auto] md:gap-16">
            <div>
              <motion.p style={{ opacity: eyebrowOpacity, visibility: eyebrowVisibility }} className="label-mono mb-4 text-burnt">
                DevOps · CI/CD Pipelines · Ethereum Infrastructure
              </motion.p>

              <h1 className="hero-name font-serif font-medium text-parchment">
                <span className="block overflow-hidden pb-[0.08em] pt-[0.1em]">
                  <motion.span style={{ y: line1Y }} className="block">
                    Siddarth
                  </motion.span>
                </span>
                <span className="block overflow-hidden pb-[0.12em] pt-[0.02em]">
                  <motion.span style={{ y: line2Y }} className="block">
                    Kumar<span className="text-burnt">.</span>
                  </motion.span>
                </span>
              </h1>

              <motion.div
                style={{ scaleX: ruleScale, originX: 0 }}
                className="mb-[clamp(1rem,3svh,2rem)] mt-[clamp(0.75rem,2.5svh,1.75rem)] h-px max-w-lg bg-parchment/20"
              />

              <motion.div style={{ opacity: bodyOpacity, y: bodyY, visibility: bodyVisibility }}>
                <p className="max-w-[52ch] font-serif text-lg leading-[1.6] text-parchment/85 md:text-[1.3rem]">
                  I build and maintain the infrastructure behind decentralized software: CI/CD pipelines,
                  multi-platform build systems, and Ethereum validator nodes. Currently at{" "}
                  <a
                    href="https://free.technology"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-underline text-burnt"
                  >
                    IFT
                  </a>
                  , previously shipping across mobile, desktop, and blockchain.
                </p>

                <div className="mt-[clamp(1.25rem,4svh,2.5rem)] flex flex-wrap items-center gap-4">
                  <Magnetic>
                    <a
                      href="#experience"
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToStage("experience");
                      }}
                      className="btn-solid"
                    >
                      View Work
                    </a>
                  </Magnetic>
                  <a
                    href="#contact"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToStage("contact");
                    }}
                    className="btn-ghost"
                  >
                    Get in Touch
                  </a>
                </div>
              </motion.div>
            </div>

            {/* Where the mark settles, plus its caption */}
            <div className="hidden flex-col items-center gap-6 md:flex">
              <div ref={slotRef} className="aspect-[312/364] h-[clamp(140px,24svh,210px)]" />
              <motion.div
                style={{ opacity: mastOpacity, visibility: mastVisibility, writingMode: "vertical-rl" }}
                className="flex flex-col items-center gap-3"
              >
                <span className="label-mono text-[0.6rem] text-parchment/35">siddarthkay.com</span>
                <span className="block h-10 w-px self-center bg-parchment/15" />
                <span className="label-mono text-[0.6rem] text-parchment/35">KK · Remote</span>
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* The mark: centre stage in the intro, then it travels to its slot */}
        <div
          ref={markRef}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 aspect-[312/364] h-[clamp(190px,42svh,380px)] -translate-x-1/2 -translate-y-1/2"
        >
          <motion.div className="h-full w-full" style={{ x: markX, y: markY, scale: markScale, opacity: markOpacity, visibility: markVisibility }}>
            <HeroMark t={slide} drag={drag} interactive={introEvents} onComplete={() => playIntro(1.9)} />

            <motion.div
              style={{ opacity: introOpacity, visibility: introVisibility }}
              className="absolute left-[calc(13.1%-9px)] top-full flex items-start gap-2 pt-1"
              aria-hidden="true"
            >
              <svg width="34" height="40" viewBox="0 0 34 40" fill="none" className="mt-[-6px] shrink-0 text-parchment/70">
                <path d="M30 34 C 14 34, 8 22, 9 5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
                <path d="M3.5 11 L9 4 L15 10.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="pt-3">
                <span className="block whitespace-nowrap font-serif text-[1.35rem] italic leading-none text-parchment">
                  slide the dot
                </span>
                <span className="label-mono mt-2 block whitespace-nowrap text-[0.6rem] text-parchment/45">
                  or scroll the page
                </span>
              </span>
            </motion.div>
          </motion.div>
        </div>

        {pinned && (
          <motion.button
            type="button"
            style={{ opacity: introOpacity, visibility: introVisibility, pointerEvents: introEvents }}
            onClick={() => playIntro(1.1)}
            className="label-mono group absolute bottom-6 right-6 z-30 text-parchment/50 transition-colors hover:text-parchment md:right-8"
          >
            <ScrambleText text="Skip intro" hover delay={1400} />
            <span className="ml-2 inline-block transition-transform duration-200 group-hover:translate-x-1">→</span>
          </motion.button>
        )}
      </div>
    </section>
  );
}

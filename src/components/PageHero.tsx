import { useRef, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import ScrambleText from "@/components/fx/ScrambleText";
import { StaticMark } from "@/components/hero/HeroMark";
import RunChains from "@/components/hero/RunChains";
import { ease } from "@/lib/motion";

interface PageHeroProps {
  /** The ruled strip across the top: publication, section, and whatever sits on the right. */
  masthead: { left: string; center?: string; right?: ReactNode };
  eyebrow: string;
  /** Contents of the h1. */
  title: ReactNode;
  lead: ReactNode;
  back: { to: string; label: string };
  /** Two vertical captions under the mark (wide screens). */
  caption?: [string, string];
  children?: ReactNode;
}

/** The dark opening band shared by the inner pages: same backdrop and mark as the home hero, without the intro. */
export default function PageHero({ masthead, eyebrow, title, lead, back, caption, children }: PageHeroProps) {
  const ref = useRef<HTMLElement>(null);

  return (
    <section ref={ref} className="relative overflow-hidden bg-midnight text-parchment">
      <div className="hero-glow" aria-hidden="true" />
      <div className="absolute inset-0 opacity-60">
        <RunChains hostRef={ref} />
      </div>

      <div className="relative mx-auto max-w-5xl px-6 pb-14 pt-[calc(51px+2.5rem)] md:px-8 md:pb-20 md:pt-[calc(51px+4rem)]">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease }}
          className="mb-10 flex items-center justify-between gap-4 border-b border-t border-parchment/15 py-2 md:mb-14"
        >
          <span className="label-mono text-parchment/45">{masthead.left}</span>
          {masthead.center && <span className="label-mono hidden text-parchment/45 sm:block">{masthead.center}</span>}
          <span className="flex items-center gap-4">{masthead.right}</span>
        </motion.div>

        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_auto] lg:gap-16">
          <div>
            <motion.p
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease }}
              className="label-mono mb-4 text-burnt"
            >
              <ScrambleText text={eyebrow} delay={250} />
            </motion.p>

            <h1 className="page-title font-serif font-medium text-parchment">
              <span className="block overflow-hidden pb-[0.14em] pt-[0.08em]">
                <motion.span
                  initial={{ y: "130%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.8, delay: 0.15, ease }}
                  className="block"
                >
                  {title}
                </motion.span>
              </span>
            </h1>

            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.6, delay: 0.42, ease }}
              style={{ originX: 0 }}
              className="mb-6 mt-4 h-px max-w-lg bg-parchment/20"
            />

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5, ease }}
            >
              <p className="max-w-[52ch] font-serif text-lg leading-[1.6] text-parchment/85 md:text-[1.3rem]">{lead}</p>

              {children}

              <Link
                to={back.to}
                className="label-mono group mt-8 inline-flex items-center gap-2 text-parchment/50 transition-colors duration-200 hover:text-parchment"
              >
                <span className="transition-transform duration-200 group-hover:-translate-x-1">←</span>
                <ScrambleText text={back.label} hover />
              </Link>
            </motion.div>
          </div>

          <div className="hidden flex-col items-center gap-6 lg:flex">
            <StaticMark className="h-[150px] w-auto overflow-visible" />
            {caption && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.9 }}
                className="flex flex-col items-center gap-3"
                style={{ writingMode: "vertical-rl" }}
              >
                <span className="label-mono text-[0.6rem] text-parchment/35">{caption[0]}</span>
                <span className="block h-10 w-px self-center bg-parchment/15" />
                <span className="label-mono text-[0.6rem] text-parchment/35">{caption[1]}</span>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import AccentText from "@/components/fx/AccentText";
import SectionHeader from "@/components/SectionHeader";
import { ease, easeOutExpo } from "@/lib/motion";
import { experience, type Experience } from "@/data/experience";

const THIS_YEAR = new Date().getFullYear();

/** "2022–2024" or "2024–Now" to a [start, end] pair of years. */
function parsePeriod(period: string): [number, number] {
  const [from, to] = period.split("–");
  const start = parseInt(from, 10);
  const end = /now/i.test(to ?? "") ? THIS_YEAR + 1 : parseInt(to, 10);
  return [start, Number.isFinite(end) ? end : start + 1];
}

const periods = experience.map((e) => parsePeriod(e.year));
const SCALE_START = Math.min(...periods.map(([s]) => s));
const SCALE_END = THIS_YEAR + 1;
const SPAN = SCALE_END - SCALE_START;

function ExperienceRow({ item, i }: { item: Experience; i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [start, end] = periods[i];
  const current = /now/i.test(item.year);

  const body = (
    <>
      <div className="pt-1.5">
        <span className="font-mono text-sm font-medium text-burnt">{item.index}</span>
      </div>

      <div>
        <div className="mb-2 flex items-start justify-between gap-4">
          <h3
            className="font-serif font-medium leading-tight text-navy transition-colors duration-200 group-hover:text-burnt"
            style={{ fontSize: "clamp(1.4rem, 2.5vw, 2rem)" }}
          >
            {item.name}
          </h3>
          {item.href && (
            <span className="mt-1 flex-shrink-0 font-mono text-base text-slate/40 transition-all duration-200 group-hover:translate-x-1 group-hover:text-burnt md:hidden">
              →
            </span>
          )}
        </div>

        <p className="mb-4 max-w-2xl font-sans text-base leading-relaxed text-slate">{item.description}</p>

        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {item.tags.map((tag) => (
            <span key={tag} className="font-mono text-[0.65rem] uppercase tracking-wider text-slate/60">
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Where this role sits on the timeline */}
      <div className="col-start-2 md:col-start-3 md:pt-2.5">
        <div className="flex items-center justify-between gap-3">
          <span className="label-mono text-slate/70 transition-colors duration-200 group-hover:text-navy">{item.year}</span>
          {item.href && (
            <span className="hidden font-mono text-base leading-none text-slate/40 transition-all duration-200 group-hover:translate-x-1 group-hover:text-burnt md:block">
              →
            </span>
          )}
        </div>
        <div className="relative mt-3 h-1 max-w-[14rem] rounded-full bg-navy/[0.08] md:max-w-none" aria-hidden="true">
          <motion.span
            className={`absolute bottom-0 top-0 origin-left rounded-full transition-colors duration-300 group-hover:bg-burnt ${
              current ? "bg-burnt" : "bg-navy/55"
            }`}
            style={{ left: ((start - SCALE_START) / SPAN) * 100 + "%", width: ((end - start) / SPAN) * 100 + "%" }}
            initial={{ scaleX: 0 }}
            animate={inView ? { scaleX: 1 } : {}}
            transition={{ duration: 0.9, delay: 0.2 + i * 0.07, ease: easeOutExpo }}
          />
        </div>
      </div>
    </>
  );

  const rowClass =
    "group grid grid-cols-[3rem_1fr] gap-x-6 gap-y-5 py-9 border-b border-navy/[0.08] hover:bg-navy/[0.025] transition-colors duration-200 -mx-4 px-4 rounded-sm no-underline hover:no-underline md:grid-cols-[5rem_1fr_11rem] md:gap-x-10";

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 10 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay: i * 0.07, ease }}
    >
      {item.href ? (
        <a href={item.href} target="_blank" rel="noopener noreferrer" className={`${rowClass} cursor-pointer`}>
          {body}
        </a>
      ) : (
        <div className={rowClass}>{body}</div>
      )}
    </motion.div>
  );
}

export default function ExperienceSection() {
  const headRef = useRef<HTMLDivElement>(null);
  const headIn = useInView(headRef, { once: true, margin: "-60px" });

  return (
    <section id="experience" className="px-6 py-24 md:px-8 md:py-32">
      <div className="mx-auto max-w-5xl">
        <SectionHeader id="experience" index="03" label="Experience" />

        <motion.h2
          ref={headRef}
          initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
          animate={headIn ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
          transition={{ duration: 0.7, ease }}
          className="mb-14 font-serif font-medium leading-[1.02] text-navy"
          style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.25rem)" }}
        >
          Where the
          <br />
          <AccentText start={2}>hours went.</AccentText>
        </motion.h2>

        {/* Column labels */}
        <div className="grid grid-cols-[3rem_1fr] gap-x-6 border-t border-navy/[0.1] pb-1 pt-3 md:grid-cols-[5rem_1fr_11rem] md:gap-x-10">
          <span className="label-mono text-slate/40">#</span>
          <span className="label-mono text-slate/40">Role</span>
          <span className="label-mono hidden justify-between text-slate/40 md:flex">
            <span>{SCALE_START}</span>
            <span>Now</span>
          </span>
        </div>

        {experience.map((item, i) => (
          <ExperienceRow key={item.index} item={item} i={i} />
        ))}
      </div>
    </section>
  );
}

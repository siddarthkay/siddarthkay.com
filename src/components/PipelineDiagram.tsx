import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import PixelIcon, { PixelGlyph, type IconName } from "@/components/fx/PixelIcon";
import { easeOutExpo } from "@/lib/motion";
import { useMotionPaused } from "@/lib/motion-pref";

/** What lands on the desk. */
const INBOX = ["Builds", "Deploys", "Incidents", "Tooling", "Toil"];

const STEPS: { n: string; title: string; caption: [string, string]; icon: IconName }[] = [
  { n: "01", title: "Triage", caption: ["Fires first,", "then the queue."], icon: "flame" },
  { n: "02", title: "Automate", caption: ["Done twice by hand?", "Script it."], icon: "bolt" },
  { n: "03", title: "Delegate", caption: ["AI agents take", "the grind."], icon: "bot" },
  { n: "04", title: "Ship", caption: ["Nix, Jenkins, Fastlane.", "Out the door."], icon: "ship" },
];

/** Index of the stage that hands work to the agents. */
const DELEGATE = 2;

const NAVY = "hsl(222 45% 19%)";
const BURNT = "hsl(25 67% 50%)";
const PARCHMENT = "hsl(38 25% 94%)";
const LINE = "hsl(222 45% 19% / 0.22)";

/* Geometry of the wide diagram, in a 1024 x 404 box */
const ROW_Y = 150;
const INBOX_Y = (i: number) => 78 + i * 36;
const NODE_X = [292, 478, 664, 850];
const NODE = 56;
const MERGE_X = 232;
const fanIn = (i: number) => `M132 ${INBOX_Y(i)} C 190 ${INBOX_Y(i)}, 186 ${ROW_Y}, ${MERGE_X} ${ROW_Y} H${NODE_X[0] - NODE / 2}`;
const segment = (k: number) => `M${NODE_X[k] + NODE / 2} ${ROW_Y} H${NODE_X[k + 1] - NODE / 2}`;
const LOOP_Y = 366;
const LOOP = `M${NODE_X[3] + NODE / 2} ${ROW_Y} H960 Q984 ${ROW_Y} 984 ${ROW_Y + 24} V${LOOP_Y - 24} Q984 ${LOOP_Y} 960 ${LOOP_Y} H60 Q36 ${LOOP_Y} 36 ${LOOP_Y - 24} V266`;

/* The crew: three agents fanned out above Delegate, each on its own line */
const HUB_X = NODE_X[DELEGATE];
const HUB_TOP = ROW_Y - NODE / 2;
const AGENT = 28;
const AGENTS = [
  { x: HUB_X - 58, y: 62, d: `M${HUB_X} ${HUB_TOP} C ${HUB_X} ${HUB_TOP - 22}, ${HUB_X - 58} ${HUB_TOP - 18}, ${HUB_X - 58} ${62 + AGENT / 2}` },
  { x: HUB_X, y: 44, d: `M${HUB_X} ${HUB_TOP} V${44 + AGENT / 2}` },
  { x: HUB_X + 58, y: 62, d: `M${HUB_X} ${HUB_TOP} C ${HUB_X} ${HUB_TOP - 22}, ${HUB_X + 58} ${HUB_TOP - 18}, ${HUB_X + 58} ${62 + AGENT / 2}` },
];

/** Time spent in each phase: fan-in, four stages, the return loop, then a beat of rest. */
const PHASE_MS = [950, 1250, 1250, 1700, 1250, 1700, 500];
const RETURN = 5;
const REST = 6;

/**
 * Fig. 1. How work moves: something lands in the inbox, gets triaged,
 * automated, handed to a crew of AI agents, and shipped. Whatever breaks in
 * production comes back round as the next thing to automate.
 * Runs on its own while in view; hovering a stage or inbox item holds it there.
 */
export default function PipelineDiagram() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-15% 0px -15% 0px" });
  const paused = useMotionPaused();

  const [source, setSource] = useState(0);
  const [phase, setPhase] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [held, setHeld] = useState<number | null>(null);

  useEffect(() => {
    if (!inView || paused || held !== null) return;
    const id = window.setTimeout(() => {
      if (phase === REST) {
        setSource((s) => (s + 1) % INBOX.length);
        setCycle((c) => c + 1);
        setPhase(0);
      } else {
        setPhase(phase + 1);
      }
    }, PHASE_MS[phase]);
    return () => window.clearTimeout(id);
  }, [phase, inView, paused, held]);

  // With motion paused the figure sits fully drawn; a held stage wins over the timer.
  const shown = paused ? RETURN : held ?? phase;
  const activeStep = shown >= 1 && shown <= 4 && !paused ? shown - 1 : -1;
  const crewBusy = activeStep === DELEGATE;
  const crewDone = shown > DELEGATE + 1 && shown !== REST;

  const pickSource = (i: number) => {
    if (paused) return;
    setSource(i);
    setCycle((c) => c + 1);
    setPhase(0);
  };

  const hold = (k: number | null) => {
    if (!paused) setHeld(k === null ? null : k + 1);
  };

  const release = () => {
    if (held !== null) setPhase(held);
    setHeld(null);
  };

  return (
    <div ref={ref}>
      <div className="mb-6 flex items-baseline justify-between border-b border-navy/10 pb-2">
        <p className="label-mono text-slate">
          <span className="text-burnt">Fig. 1</span> · From toil to autopilot
        </p>
        <p className="label-mono hidden text-slate/50 lg:block">Hover a stage to hold it</p>
      </div>

      {/* Wide: the full diagram */}
      <svg
        viewBox="0 0 1024 404"
        className="hidden w-full lg:block"
        role="img"
        aria-label="How the work moves: builds, deploys, incidents, tooling and toil are triaged, automated, delegated to AI agents working in parallel, and shipped. Production on-call feeds the next automation."
      >
        {/* Resting lines */}
        <g fill="none" stroke={LINE} strokeWidth={1}>
          {INBOX.map((_, i) => (
            <path key={i} d={fanIn(i)} />
          ))}
          {[0, 1, 2].map((k) => (
            <path key={k} d={segment(k)} />
          ))}
          {AGENTS.map((agent, i) => (
            <path key={i} d={agent.d} strokeDasharray="2 4" />
          ))}
          <path d={LOOP} />
          <path d="M30 273 L36 265 L42 273" />
          <path d={`M${NODE_X[0] - NODE / 2 - 12} ${ROW_Y - 5} l6 5 l-6 5`} />
          <path d={`M520 ${LOOP_Y - 5} l-6 5 l6 5`} />
        </g>

        {/* The run, drawn fresh each cycle */}
        <motion.g
          key={cycle}
          fill="none"
          stroke={BURNT}
          strokeWidth={1.5}
          strokeLinecap="round"
          animate={{ opacity: shown === REST ? 0 : 1 }}
          transition={{ duration: 0.4 }}
        >
          <motion.path
            d={fanIn(source)}
            initial={{ pathLength: paused ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, ease: easeOutExpo }}
          />
          {[0, 1, 2].map((k) => (
            <motion.path
              key={k}
              d={segment(k)}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: shown >= k + 2 ? 1 : 0 }}
              transition={{ duration: 0.55, ease: easeOutExpo }}
            />
          ))}
          {AGENTS.map((agent, i) => (
            <motion.path
              key={"agent-" + i}
              d={agent.d}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: shown >= DELEGATE + 1 ? 1 : 0 }}
              transition={{ duration: 0.5, delay: shown === DELEGATE + 1 ? 0.15 + i * 0.18 : 0, ease: easeOutExpo }}
            />
          ))}
          <motion.path
            d={LOOP}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: shown >= RETURN ? 1 : 0 }}
            transition={{ duration: shown >= RETURN ? 1.5 : 0.3, ease: [0.6, 0, 0.2, 1] }}
          />
        </motion.g>

        {/* Inbox */}
        <text x={0} y={42} className="fill-slate font-mono text-[11px] uppercase tracking-[0.1em]">
          Inbox
        </text>
        {INBOX.map((name, i) => {
          const on = i === source && !paused;
          return (
            <g key={name} onMouseEnter={() => pickSource(i)} className="cursor-default">
              <rect x={-8} y={INBOX_Y(i) - 15} width={136} height={30} fill="transparent" />
              <motion.rect
                x={-6}
                y={INBOX_Y(i) - 14}
                width={124}
                height={28}
                rx={14}
                fill="hsl(25 67% 50% / 0.1)"
                stroke="hsl(25 67% 50% / 0.45)"
                initial={false}
                animate={{ opacity: on ? 1 : 0 }}
                transition={{ duration: 0.25 }}
              />
              <rect x={8} y={INBOX_Y(i) - 3} width={6} height={6} fill={on ? BURNT : "hsl(222 10% 45% / 0.6)"} />
              <text x={26} y={INBOX_Y(i) + 5} className="font-sans text-[15px]" fill={on ? BURNT : "hsl(222 10% 38%)"}>
                {name}
              </text>
            </g>
          );
        })}

        {/* The crew above Delegate */}
        <g
          onMouseEnter={() => hold(DELEGATE)}
          onMouseLeave={release}
          className="cursor-default"
          aria-hidden="true"
        >
          <rect x={HUB_X - 90} y={0} width={180} height={HUB_TOP} fill="transparent" />
          <text x={HUB_X} y={18} textAnchor="middle" className="font-mono text-[11px] uppercase tracking-[0.1em]" fill={crewBusy ? BURNT : "hsl(222 10% 45%)"}>
            AI agents, in parallel
          </text>
          {AGENTS.map((agent, i) => (
            <g key={i}>
              {crewBusy && (
                <rect
                  x={agent.x - AGENT / 2}
                  y={agent.y - AGENT / 2}
                  width={AGENT}
                  height={AGENT}
                  rx={6}
                  fill="none"
                  stroke={BURNT}
                  strokeWidth={1.5}
                  className="pipe-pulse"
                  style={{ animationDelay: 0.3 + i * 0.18 + "s" }}
                />
              )}
              <motion.rect
                x={agent.x - AGENT / 2}
                y={agent.y - AGENT / 2}
                width={AGENT}
                height={AGENT}
                rx={6}
                strokeWidth={1.25}
                initial={false}
                animate={{
                  fill: crewBusy ? BURNT : PARCHMENT,
                  stroke: crewBusy || crewDone ? BURNT : "hsl(222 45% 19% / 0.45)",
                }}
                transition={{ duration: 0.3, delay: crewBusy ? 0.3 + i * 0.18 : 0 }}
              />
              <motion.g
                initial={false}
                animate={{ color: crewBusy ? PARCHMENT : crewDone ? BURNT : "hsl(222 45% 19% / 0.7)" }}
                transition={{ duration: 0.3, delay: crewBusy ? 0.3 + i * 0.18 : 0 }}
              >
                <PixelGlyph name="bot" x={agent.x - 7} y={agent.y - 7} size={14} fill="currentColor" />
              </motion.g>
            </g>
          ))}
        </g>

        {/* Stages */}
        {STEPS.map((step, k) => {
          const on = k === activeStep;
          const cx = NODE_X[k];
          return (
            <g
              key={step.n}
              tabIndex={0}
              role="group"
              aria-label={`${step.title}: ${step.caption.join(" ")}`}
              onMouseEnter={() => hold(k)}
              onMouseLeave={release}
              onFocus={() => hold(k)}
              onBlur={release}
              className="cursor-default outline-none"
            >
              {/* hit area covers the node and its caption */}
              <rect x={cx - 84} y={ROW_Y - 30} width={168} height={176} fill="transparent" />
              {on && (
                <rect
                  x={cx - NODE / 2}
                  y={ROW_Y - NODE / 2}
                  width={NODE}
                  height={NODE}
                  rx={10}
                  fill="none"
                  stroke={BURNT}
                  strokeWidth={2}
                  className="pipe-pulse"
                />
              )}
              <motion.rect
                x={cx - NODE / 2}
                y={ROW_Y - NODE / 2}
                width={NODE}
                height={NODE}
                rx={10}
                initial={false}
                animate={{ fill: on ? BURNT : NAVY }}
                transition={{ duration: 0.3 }}
              />
              <PixelGlyph name={step.icon} x={cx - 14} y={ROW_Y - 14} size={28} fill={PARCHMENT} />
              <text x={cx} y={ROW_Y + 62} textAnchor="middle" className="font-mono text-[11px]" fill={BURNT}>
                {step.n}
              </text>
              <text
                x={cx}
                y={ROW_Y + 96}
                textAnchor="middle"
                className="font-serif text-[27px] font-medium"
                fill={NAVY}
                style={{ letterSpacing: "-0.02em" }}
              >
                {step.title}
              </text>
              {step.caption.map((line, j) => (
                <text
                  key={j}
                  x={cx}
                  y={ROW_Y + 120 + j * 19}
                  textAnchor="middle"
                  className="font-sans text-[14.5px]"
                  fill="hsl(222 10% 40%)"
                >
                  {line}
                </text>
              ))}
            </g>
          );
        })}

        {/* The way back */}
        <g>
          <rect x={742} y={LOOP_Y - 18} width={36} height={36} rx={7} fill={PARCHMENT} stroke={NAVY} strokeWidth={1.25} />
          <PixelGlyph name="bell" x={751} y={LOOP_Y - 9} size={18} fill={shown >= RETURN && !paused ? BURNT : NAVY} />
          <text x={728} y={LOOP_Y - 9} textAnchor="end" className="font-serif text-[18px] font-medium" fill={NAVY}>
            Production, on-call
          </text>
          <text x={728} y={LOOP_Y + 22} textAnchor="end" className="font-mono text-[11px]" fill="hsl(222 10% 45%)">
            what breaks becomes the next automation
          </text>
        </g>
      </svg>

      {/* Narrow: the same run, stacked */}
      <div className="lg:hidden">
        <p className="label-mono mb-3 text-slate">Inbox</p>
        <ul className="mb-8 flex flex-wrap gap-2">
          {INBOX.map((name, i) => {
            const on = i === source && !paused;
            return (
              <li
                key={name}
                className={`rounded-full border px-3 py-1 font-sans text-sm transition-colors duration-300 ${
                  on ? "border-burnt/50 bg-burnt/10 text-burnt" : "border-navy/15 text-slate"
                }`}
              >
                {name}
              </li>
            );
          })}
        </ul>

        <ol className="relative">
          <span className="absolute bottom-6 left-[23px] top-6 w-px bg-navy/15" aria-hidden="true" />
          <motion.span
            className="absolute bottom-6 left-[23px] top-6 w-px origin-top bg-burnt"
            aria-hidden="true"
            initial={false}
            animate={{ scaleY: shown === REST ? 0 : Math.min(1, Math.max(0, shown - 1) / 4) }}
            transition={{ duration: 0.6, ease: easeOutExpo }}
          />
          {STEPS.map((step, k) => {
            const on = k === activeStep;
            return (
              <li key={step.n} className="relative flex items-center gap-5 py-3">
                <span
                  className={`relative z-[1] flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-parchment transition-colors duration-300 ${
                    on ? "bg-burnt" : "bg-navy"
                  }`}
                >
                  <PixelIcon name={step.icon} size={22} />
                </span>
                <span>
                  <span className="flex items-baseline gap-3">
                    <span className="font-mono text-[0.6875rem] text-burnt">{step.n}</span>
                    <span className="font-serif text-2xl font-medium leading-none text-navy">{step.title}</span>
                  </span>
                  <span className="mt-1 block font-sans text-[0.9375rem] leading-snug text-slate">
                    {step.caption.join(" ")}
                  </span>
                  {k === DELEGATE && (
                    <span className="mt-2 flex items-center gap-1.5" aria-hidden="true">
                      {AGENTS.map((_, i) => (
                        <span
                          key={i}
                          className={`flex h-6 w-6 items-center justify-center rounded border transition-colors duration-300 ${
                            on ? "border-burnt bg-burnt text-parchment" : "border-navy/30 text-navy/60"
                          }`}
                          style={{ transitionDelay: on ? i * 150 + "ms" : "0ms" }}
                        >
                          <PixelIcon name="bot" size={12} />
                        </span>
                      ))}
                      <span className="ml-1 font-mono text-[0.625rem] uppercase tracking-wider text-slate/70">in parallel</span>
                    </span>
                  )}
                </span>
              </li>
            );
          })}
          <li className="relative flex items-center gap-5 py-3">
            <span
              className={`relative z-[1] flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-navy bg-parchment transition-colors duration-300 ${
                shown >= RETURN && !paused ? "text-burnt" : "text-navy"
              }`}
            >
              <PixelIcon name="bell" size={18} />
            </span>
            <span>
              <span className="block font-serif text-xl font-medium leading-none text-navy">Production, on-call</span>
              <span className="mt-1.5 block font-mono text-[0.6875rem] text-slate">what breaks becomes the next automation</span>
            </span>
          </li>
        </ol>
      </div>
    </div>
  );
}

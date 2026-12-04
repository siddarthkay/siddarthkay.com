import { useRef, type ReactNode } from "react";
import { motion, useInView } from "framer-motion";
import { Link } from "react-router-dom";
import AccentText from "@/components/fx/AccentText";
import SectionHeader from "@/components/SectionHeader";
import { ease } from "@/lib/motion";
import { projects, type Project } from "@/data/projects";

/** Stand-in QR: three finder corners and a fixed scatter. Not scannable, on purpose. */
const QR = [
  "###.#.###",
  "#.#...#.#",
  "###.#.###",
  "..#.##...",
  "#.##..#.#",
  ".#..#.##.",
  "###..#.#.",
  "#.#.##..#",
  "###.#.#.#",
];

/** AppDrop in three beats: a build goes up, a link comes back, testers install. */
function AppDropMock() {
  return (
    <div className="flex items-center gap-4" aria-hidden="true">
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3 font-mono text-[0.6875rem] text-parchment/50">
          <span className="rounded-sm border border-parchment/15 bg-parchment/[0.05] px-1.5 py-0.5 text-parchment/80">
            app.ipa
          </span>
          <span>uploading build</span>
        </div>
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-parchment/10">
          <span className="mock-bar block h-full rounded-full bg-burnt" />
        </div>
        <p className="mock-reveal mt-3 flex items-center gap-2 font-mono text-[0.6875rem] text-parchment/80">
          <span className="h-1.5 w-1.5 rounded-full bg-burnt" />
          link ready · testers install directly
        </p>
      </div>
      <svg viewBox="0 0 9 9" className="mock-reveal h-14 w-14 shrink-0 rounded-sm bg-parchment p-1.5" shapeRendering="crispEdges">
        {QR.flatMap((row, r) =>
          [...row].map((ch, c) => (ch === "#" ? <rect key={r + "-" + c} x={c} y={r} width={1} height={1} fill="hsl(222 48% 10%)" /> : null))
        )}
      </svg>
    </div>
  );
}

/** SyncUp: files move straight between two devices. The cloud sits this one out. */
function SyncUpMock() {
  return (
    <div aria-hidden="true">
      <svg viewBox="0 0 320 76" className="w-full">
        {/* the cloud, crossed out */}
        <g transform="translate(138 2)" stroke="hsl(38 25% 94% / 0.3)" strokeWidth={1.25} fill="none">
          <path d="M10 22 H34 a7 7 0 0 0 1 -14 a10 10 0 0 0 -19 -3 a8 8 0 0 0 -6 17 Z" />
          <path d="M4 26 L40 0" stroke="hsl(25 67% 50%)" strokeWidth={1.5} strokeLinecap="round" />
        </g>
        {/* two devices */}
        <g stroke="hsl(38 25% 94% / 0.7)" strokeWidth={1.25} fill="hsl(38 25% 94% / 0.04)">
          <rect x={24} y={28} width={24} height={42} rx={4} />
          <rect x={272} y={28} width={24} height={42} rx={4} />
        </g>
        <g fill="hsl(38 25% 94% / 0.5)">
          <rect x={33} y={63} width={6} height={1.5} rx={0.75} />
          <rect x={281} y={63} width={6} height={1.5} rx={0.75} />
        </g>
        {/* direct line between them */}
        <path d="M56 49 H264" stroke="hsl(38 25% 94% / 0.18)" strokeWidth={1} strokeDasharray="2 5" />
        <rect className="mock-packet" x={56} y={46.5} width={5} height={5} fill="hsl(25 67% 50%)" />
        <rect className="mock-packet mock-packet--late" x={56} y={46.5} width={5} height={5} fill="hsl(25 67% 50%)" />
        <rect className="mock-packet mock-packet--back" x={259} y={46.5} width={5} height={5} fill="hsl(38 25% 94% / 0.8)" />
      </svg>
      <p className="mt-1 text-center font-mono text-[0.6875rem] text-parchment/50">device to device · no cloud in the middle</p>
    </div>
  );
}

const VM_STEPS = ["clone", "boot", "run", "destroy"];

/** The blade in BladeRunner: a light catches its edge each cycle, just before the VM is cut down. */
function Blade() {
  return (
    <svg viewBox="0 0 132 18" className="h-[18px] w-[132px] shrink-0 overflow-visible" fill="none">
      <defs>
        <clipPath id="blade-edge">
          <path d="M33 6 H112 C122 6 128 8 131 11.5 C124 12 116 12 112 12 H33 Z" />
        </clipPath>
      </defs>
      {/* grip, with its wrap */}
      <rect x={0} y={6} width={30} height={6} rx={1.5} fill="hsl(25 67% 50%)" />
      <path d="M5 6 l4 6 M11 6 l4 6 M17 6 l4 6 M23 6 l4 6" stroke="hsl(222 48% 10% / 0.55)" strokeWidth={1.25} />
      <rect x={0} y={5.5} width={2.5} height={7} rx={1} fill="hsl(38 25% 94% / 0.75)" />
      {/* guard */}
      <rect x={30} y={3} width={3} height={12} rx={1} fill="hsl(38 25% 94%)" />
      {/* blade */}
      <path d="M33 6 H112 C122 6 128 8 131 11.5 C124 12 116 12 112 12 H33 Z" fill="hsl(38 25% 94% / 0.9)" />
      <path d="M33 7.75 H120" stroke="hsl(222 48% 10% / 0.22)" strokeWidth={0.75} />
      <g clipPath="url(#blade-edge)">
        <rect className="mock-glint" x={20} y={-2} width={9} height={22} fill="white" transform="skewX(-24)" />
      </g>
    </svg>
  );
}

/** BladeRunner: one label in the workflow, then a VM that lives exactly as long as the job. */
function BladeRunnerMock() {
  return (
    <div aria-hidden="true">
      <div className="flex items-center justify-between gap-4">
        <p className="font-mono text-[0.6875rem] text-parchment/50">
          <span className="rounded-sm border border-parchment/15 bg-parchment/[0.05] px-1.5 py-0.5 text-parchment/80">
            runs-on: bladerunner-macos
          </span>
        </p>
        <Blade />
      </div>
      <ol className="mt-3 flex items-center gap-1.5">
        {VM_STEPS.map((step, i) => (
          <li key={step} className="flex flex-1 items-center gap-1.5">
            <span
              className="mock-step relative flex-1 overflow-hidden rounded-sm border border-parchment/30 bg-parchment/10 py-1.5 text-center font-mono text-[0.625rem] uppercase tracking-wider text-parchment/85"
              style={{ animationDelay: i * 0.9 + "s" }}
            >
              {step}
              {/* the cut, on the last step */}
              {i === VM_STEPS.length - 1 && <span className="mock-slash" />}
            </span>
            {i < VM_STEPS.length - 1 && <span className="h-px w-2 shrink-0 bg-parchment/25" />}
          </li>
        ))}
      </ol>
      <p className="mt-3 font-mono text-[0.6875rem] text-parchment/50">fresh macOS VM per job · gone when it exits</p>
    </div>
  );
}

const LOG_LINES = [
  { hash: "3f9a2c1", text: "shared a commit" },
  { hash: "81b7e04", text: "followed a developer" },
  { hash: "c02d6aa", text: "signed in with GitHub" },
];

/** null-pointer: devnull's feed reads like `git log --graph`. */
function NullPointerMock() {
  return (
    <ul aria-hidden="true" className="relative font-mono text-[0.6875rem] leading-none">
      <span className="absolute bottom-2 left-[3px] top-2 w-px bg-parchment/20" />
      {LOG_LINES.map((line, i) => (
        <li key={line.hash} className="mock-log relative flex items-center gap-3 py-2" style={{ animationDelay: i * 0.7 + "s" }}>
          <span className="h-[7px] w-[7px] shrink-0 bg-burnt" />
          <span className="text-burnt/90">{line.hash}</span>
          <span className="text-parchment/75">{line.text}</span>
        </li>
      ))}
    </ul>
  );
}

const MOCKS: Record<string, () => ReactNode> = {
  AppDrop: AppDropMock,
  SyncUp: SyncUpMock,
  BladeRunner: BladeRunnerMock,
  "null-pointer": NullPointerMock,
};

function ProjectCard({ project, i }: { project: Project; i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  const hasInternalPage = !!(project.slug && project.content);
  const hasLink = hasInternalPage || !!project.href;
  const Mock = MOCKS[project.name];

  const body = (
    <>
      <div className="flex flex-1 flex-col p-6 md:p-7">
        <div className="mb-6 flex items-center justify-between">
          <span className="font-mono text-sm font-medium text-burnt">{project.index}</span>
          <span className="label-mono text-parchment/40">
            {project.status ? project.status + " · " : ""}
            {project.year}
          </span>
        </div>

        <div className="mb-3 flex items-start justify-between gap-4">
          <h3
            className="font-serif font-medium leading-none text-parchment transition-colors duration-200 group-hover:text-burnt"
            style={{ fontSize: "clamp(1.75rem, 3vw, 2.4rem)" }}
          >
            {project.name}
          </h3>
          {hasLink && (
            <span className="mt-1 font-mono text-base text-parchment/35 transition-all duration-200 group-hover:translate-x-1 group-hover:text-burnt">
              →
            </span>
          )}
        </div>

        <p className="mb-5 font-sans text-base leading-relaxed text-parchment/65">{project.description}</p>

        <div className="mt-auto flex flex-wrap gap-x-3 gap-y-1">
          {project.tags.map((tag) => (
            <span key={tag} className="font-mono text-[0.65rem] uppercase tracking-wider text-parchment/40">
              {tag}
            </span>
          ))}
        </div>
      </div>

      {Mock && (
        <div className="flex min-h-[9.5rem] flex-col justify-center border-t border-parchment/10 bg-midnight/40 px-6 py-5 md:px-7">
          <Mock />
        </div>
      )}
    </>
  );

  const cardClass =
    "group flex h-full flex-col overflow-hidden rounded-md border border-parchment/10 bg-parchment/[0.035] no-underline transition-colors duration-300 hover:border-burnt/50 hover:bg-parchment/[0.05] hover:no-underline";

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 16 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay: i * 0.1, ease }}
    >
      {hasInternalPage ? (
        <Link to={`/projects/${project.slug}`} className={cardClass}>
          {body}
        </Link>
      ) : project.href ? (
        <a href={project.href} target="_blank" rel="noopener noreferrer" className={cardClass}>
          {body}
        </a>
      ) : (
        <div className={cardClass}>{body}</div>
      )}
    </motion.div>
  );
}

export default function ProjectsSection() {
  const headRef = useRef<HTMLDivElement>(null);
  const headIn = useInView(headRef, { once: true, margin: "-60px" });

  return (
    <section id="projects" className="section-dark px-6 py-24 md:px-8 md:py-32">
      <div className="mx-auto max-w-5xl">
        <SectionHeader id="projects" index="04" label="Projects" tone="dark" />

        <motion.h2
          ref={headRef}
          initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
          animate={headIn ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
          transition={{ duration: 0.7, ease }}
          className="mb-14 font-serif font-medium leading-[1.02] text-parchment"
          style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.25rem)" }}
        >
          Things I'm
          <br />
          <AccentText>building.</AccentText>
        </motion.h2>

        <div className="grid gap-5 md:grid-cols-2">
          {projects.map((project, i) => (
            <ProjectCard key={project.index} project={project} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

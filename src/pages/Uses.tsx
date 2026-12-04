import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import AccentText from "@/components/fx/AccentText";
import PageHero from "@/components/PageHero";
import ScrollThread from "@/components/ScrollThread";
import SectionHeader from "@/components/SectionHeader";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import sketchInfrastructure from "@/assets/sketch-infrastructure.png";
import sketchEthereum from "@/assets/sketch-ethereum.png";
import sketchDevtools from "@/assets/sketch-devtools.png";
import sketchHardware from "@/assets/sketch-hardware.png";
import sketchServices from "@/assets/sketch-services.png";
import sketchGames from "@/assets/sketch-games.png";
import steamData from "@/data/steam-data.json";
import { makeToolCategories, type ToolCategory } from "@/data/uses-tools";
import PageViews from "@/components/PageViews";
import { ease, easeOutExpo } from "@/lib/motion";
import type { Stage } from "@/lib/stages";

const toolCategories: ToolCategory[] = makeToolCategories({
  infrastructure: sketchInfrastructure,
  ethereum: sketchEthereum,
  devtools: sketchDevtools,
  hardware: sketchHardware,
  services: sketchServices,
});

const games = steamData.games;

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const GAMES_ID = "currently-playing";

/** Short names for the stage bar and chip; the full category names are too long for them. */
const SHORT: Record<string, string> = {
  "01": "Infrastructure",
  "02": "Ethereum",
  "03": "Dev tools",
  "04": "Hardware",
  "05": "Services",
};

const count = (n: number, noun: string) => n + " " + noun + (n === 1 ? "" : "s");

const stages: Stage[] = [
  ...toolCategories.map((cat) => {
    const short = SHORT[cat.index] ?? cat.category.split(" ")[0];
    return {
      id: slugify(cat.category),
      index: cat.index,
      label: short,
      chip: { cmd: "which", title: short, meta: count(cat.items.length, "tool") },
    };
  }),
  {
    id: GAMES_ID,
    index: String(toolCategories.length + 1).padStart(2, "0"),
    label: "Playing",
    chip: { cmd: "steam", title: "Playing", meta: count(games.length, "game") },
  },
];

function CategorySection({ cat }: { cat: ToolCategory }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const id = slugify(cat.category);

  return (
    <section id={id} className="border-b border-navy/[0.08] px-6 py-16 md:px-8 md:py-24">
      <div ref={ref} className="mx-auto grid max-w-5xl items-start gap-10 md:grid-cols-[5fr_7fr] md:gap-16">
        {/* Left: what this shelf is, and its sketch */}
        <div className="md:sticky md:top-28">
          <SectionHeader id={id} index={cat.index} label={cat.category} className="mb-6" />
          <p className="label-mono text-slate/50">{count(cat.items.length, "tool")}</p>

          <motion.img
            src={cat.sketch}
            alt={cat.sketchAlt}
            loading="lazy"
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={inView ? { opacity: 0.6, y: 0, filter: "blur(0px)" } : {}}
            transition={{ duration: 0.9, delay: 0.15, ease }}
            className="pointer-events-none mt-6 hidden w-full max-w-[280px] select-none mix-blend-multiply md:block"
          />
        </div>

        {/* Right: the tools */}
        <ul className="border-t border-navy/[0.1]">
          {cat.items.map((item, i) => (
            <motion.li
              key={item.name}
              initial={{ opacity: 0, y: 8 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.45, delay: 0.08 + i * 0.05, ease }}
              className="group -mx-4 grid grid-cols-[2.25rem_1fr_auto] gap-x-3 rounded-sm border-b border-navy/[0.07] px-4 py-5 transition-colors duration-150 hover:bg-navy/[0.025]"
            >
              <span className="pt-1.5 font-mono text-[0.6875rem] tabular-nums text-slate/40 transition-colors duration-200 group-hover:text-burnt">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="transition-transform duration-300 ease-out group-hover:translate-x-1.5">
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-underline font-serif text-xl font-medium leading-tight text-navy transition-colors duration-150 hover:text-burnt"
                  >
                    {item.name}
                  </a>
                ) : (
                  <span className="font-serif text-xl font-medium leading-tight text-navy">{item.name}</span>
                )}
                <p className="mt-1 max-w-prose font-sans text-[0.9375rem] leading-relaxed text-slate">{item.note}</p>
              </div>
              {item.url && (
                <span className="pt-1 font-mono text-sm text-slate/30 transition-all duration-200 group-hover:translate-x-1 group-hover:text-burnt" aria-hidden="true">
                  →
                </span>
              )}
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** "527h total" to 527 */
const hoursOf = (label: string) => parseFloat(label) || 0;
const MOST_HOURS = Math.max(1, ...games.map((game) => hoursOf(game.hours)));

function GamesSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <section id={GAMES_ID} className="section-dark px-6 py-20 md:px-8 md:py-28">
      <div ref={ref} className="mx-auto grid max-w-5xl items-start gap-12 md:grid-cols-[5fr_7fr] md:gap-16">
        <div>
          <SectionHeader id={GAMES_ID} index={String(toolCategories.length + 1).padStart(2, "0")} label="Currently Playing" tone="dark" />

          <motion.h2
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={inView ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
            transition={{ duration: 0.7, ease }}
            className="font-serif font-medium leading-[1.02] text-parchment"
            style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.25rem)" }}
          >
            Not everything
            <br />
            <AccentText start={1}>is infrastructure.</AccentText>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.12, ease }}
            className="mt-6 max-w-[38ch] font-sans text-lg leading-relaxed text-parchment/65"
          >
            I play games to turn my brain off. Mostly single-player stuff that I can pick up on the Steam Deck between
            builds.
          </motion.p>
          <p className="mt-4 font-mono text-xs text-parchment/35"># Steam · PC · Steam Deck</p>

          <motion.img
            src={sketchGames}
            alt=""
            aria-hidden="true"
            loading="lazy"
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 0.5 } : {}}
            transition={{ duration: 0.9, delay: 0.25, ease }}
            className="pointer-events-none -ml-6 mt-2 hidden w-full max-w-[300px] select-none mix-blend-screen md:block"
            style={{ filter: "invert(1)" }}
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.1, ease }}
        >
          <div className="flex items-baseline justify-between border-b border-parchment/10 pb-2.5">
            <h3 className="font-sans text-[0.9375rem] font-medium text-parchment">Game</h3>
            <span className="font-mono text-[0.6875rem] text-parchment/35">hours on record</span>
          </div>

          <ul>
            {games.map((game, i) => (
              <li key={game.appid} className="border-b border-parchment/[0.07]">
                <a
                  href={"https://store.steampowered.com/app/" + game.appid}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group -mx-3 grid grid-cols-[1fr_auto] items-center gap-x-4 rounded-sm px-3 py-4 no-underline transition-colors duration-200 hover:bg-parchment/[0.04] hover:no-underline sm:grid-cols-[1fr_8rem_4.5rem]"
                >
                  <div>
                    <p className="font-serif text-xl font-medium leading-tight text-parchment transition-colors duration-200 group-hover:text-burnt">
                      {game.name}
                    </p>
                    {game.playtime_2weeks_hours > 0 && (
                      <p className="mt-1 font-mono text-[0.6875rem] text-parchment/45">
                        {game.playtime_2weeks_hours}h in the last two weeks
                      </p>
                    )}
                  </div>
                  <span className="hidden h-1 overflow-hidden rounded-full bg-parchment/10 sm:block" aria-hidden="true">
                    <motion.span
                      className="block h-full origin-left rounded-full bg-burnt"
                      initial={{ scaleX: 0 }}
                      animate={inView ? { scaleX: hoursOf(game.hours) / MOST_HOURS } : {}}
                      transition={{ duration: 0.9, delay: 0.3 + i * 0.08, ease: easeOutExpo }}
                    />
                  </span>
                  <span className="text-right font-mono text-sm tabular-nums text-parchment/80">{game.hours.replace(" total", "")}</span>
                </a>
              </li>
            ))}
          </ul>

          <p className="mt-5 font-mono text-[0.65rem] text-parchment/30">
            Live via Steam API · Updated{" "}
            {new Date(steamData.updated_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
          </p>
        </motion.div>
      </div>
    </section>
  );
}

export default function Uses() {
  useDocumentTitle("Uses | Siddarth Kumar");

  return (
    <>
      <div className="paper-grain" aria-hidden="true" />
      <SiteNav />

      <main>
        <PageHero
          masthead={{
            left: "Field Notes",
            center: "Tools and Workflow",
            right: (
              <>
                <PageViews className="text-parchment/35" />
                <span className="label-mono text-burnt">Mar 2026</span>
              </>
            ),
          }}
          eyebrow="Hardware · Software · Services"
          title={
            <>
              What I <AccentText>use.</AccentText>
            </>
          }
          lead="A running log of the tools, hardware, and services that make up my daily workflow. Not aspirational, this is what actually runs."
          back={{ to: "/", label: "Back to portfolio" }}
          caption={["Field Notes", "Last updated Mar 2026"]}
        />

        <ScrollThread stages={stages}>
          {toolCategories.map((cat) => (
            <CategorySection key={cat.index} cat={cat} />
          ))}
          <GamesSection />
        </ScrollThread>
      </main>

      <SiteFooter playground />
    </>
  );
}

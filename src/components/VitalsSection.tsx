import { useId, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import whoopData from "@/data/whoop-data.json";
import AccentText from "@/components/fx/AccentText";
import CountUp from "@/components/fx/CountUp";
import SectionHeader from "@/components/SectionHeader";
import { ease, easeOutExpo } from "@/lib/motion";

type Maybe = number | null | undefined;

const latest = whoopData.latest;
const trends = whoopData.trends;
const workouts = (whoopData.recent_workouts ?? []).slice(0, 4);

/** Whoop's strain scale tops out at 21. */
const STRAIN_MAX = 21;

function recoveryZone(score: number): { label: string; color: string } {
  if (score >= 67) return { label: "Green zone", color: "#44aa99" };
  if (score >= 34) return { label: "Amber zone", color: "#d4702a" };
  return { label: "Red zone", color: "#d9534f" };
}

function shortDay(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Relative while it's recent, a plain date once it isn't. */
function daysAgo(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  const diff = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (diff <= 0) return "today";
  if (diff === 1) return "yesterday";
  if (diff > 30) return shortDay(date);
  return diff + " days ago";
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 1) return "less than an hour ago";
  if (hours === 1) return "1 hour ago";
  if (hours < 24) return hours + " hours ago";
  const days = Math.floor(hours / 24);
  if (days === 1) return "1 day ago";
  if (days > 30) return "on " + shortDay(new Date(iso));
  return days + " days ago";
}

function weekday(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { weekday: "short" });
}

function longDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

interface Point {
  date: string;
  value: number;
}

interface Metric {
  key: "recovery" | "strain" | "sleep";
  label: string;
  unit: string;
  decimals: number;
  max: number;
  ticks: number[];
  points: Point[];
}

function buildMetrics(): Metric[] {
  if (!trends) return [];
  const recovery: Point[] = (trends.recovery ?? [])
    .filter((r) => (r.score as Maybe) != null)
    .map((r) => ({ date: r.date, value: r.score }));
  const strain: Point[] = (trends.strain ?? [])
    .filter((s) => (s.strain as Maybe) != null)
    .map((s) => ({ date: s.date, value: s.strain }));
  const sleep: Point[] = (trends.sleep ?? [])
    .filter((s) => (s.hours as Maybe) != null)
    .map((s) => ({ date: s.date, value: s.hours }));

  const sleepMax = Math.max(10, Math.ceil(Math.max(0, ...sleep.map((p) => p.value)) / 2) * 2);
  const metrics: Metric[] = [
    { key: "recovery", label: "Recovery", unit: "%", decimals: 0, max: 100, ticks: [0, 50, 100], points: recovery },
    { key: "strain", label: "Strain", unit: "", decimals: 1, max: STRAIN_MAX, ticks: [0, 7, 14, 21], points: strain },
    { key: "sleep", label: "Sleep", unit: "h", decimals: 1, max: sleepMax, ticks: [0, sleepMax / 2, sleepMax], points: sleep },
  ];
  return metrics.filter((m) => m.points.length > 1);
}

const metrics = buildMetrics();

function fmt(v: number, m: Metric): string {
  return (Number.isInteger(v) ? String(v) : v.toFixed(m.decimals)) + m.unit;
}

/** One metric over the last week. Columns, one hue, hover or focus a day to read it. */
function TrendChart({ metric }: { metric: Metric }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const last = metric.points.length - 1;
  const activeIndex = hovered ?? last;
  const active = metric.points[activeIndex];
  const tableId = useId();

  return (
    <div>
      <p className="mb-5 flex items-baseline gap-3" aria-live="polite">
        <span className="font-mono text-2xl font-medium tabular-nums leading-none text-parchment">
          {fmt(active.value, metric)}
        </span>
        <span className="font-mono text-xs text-parchment/45">
          {longDate(active.date)}
          {hovered === null ? " · latest" : ""}
        </span>
      </p>

      <div className="relative h-40 pl-8" onMouseLeave={() => setHovered(null)}>
        {/* Gridlines and y ticks */}
        {metric.ticks.map((tick) => (
          <div
            key={tick}
            className="absolute left-0 right-0 flex items-center"
            style={{ bottom: (tick / metric.max) * 100 + "%", height: 0 }}
            aria-hidden="true"
          >
            <span className="w-8 shrink-0 pr-2 text-right font-mono text-[0.625rem] tabular-nums text-parchment/35">
              {tick}
            </span>
            <span className="h-px flex-1 bg-parchment/10" />
          </div>
        ))}

        {/* Columns */}
        <div className="relative flex h-full items-end" role="group" aria-describedby={tableId} aria-label={metric.label + ", last " + metric.points.length + " readings"}>
          {metric.points.map((point, i) => {
            const on = i === activeIndex;
            return (
              <button
                key={point.date}
                type="button"
                onMouseEnter={() => setHovered(i)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
                aria-label={longDate(point.date) + ": " + fmt(point.value, metric)}
                className="group relative flex h-full flex-1 cursor-crosshair items-end justify-center outline-none"
              >
                <motion.span
                  key={metric.key}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.7, delay: i * 0.04, ease: easeOutExpo }}
                  className={`block w-5 origin-bottom rounded-t transition-colors duration-200 group-focus-visible:ring-2 group-focus-visible:ring-parchment ${
                    on ? "bg-burnt" : "bg-burnt/45"
                  }`}
                  style={{ height: Math.max(2, (point.value / metric.max) * 100) + "%" }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* x labels */}
      <div className="mt-2 flex pl-8" aria-hidden="true">
        {metric.points.map((point, i) => (
          <span
            key={point.date}
            className={`flex-1 text-center font-mono text-[0.625rem] uppercase tracking-wider transition-colors duration-200 ${
              i === activeIndex ? "text-parchment" : "text-parchment/35"
            }`}
          >
            {weekday(point.date)}
          </span>
        ))}
      </div>

      {/* The same data as a table, for screen readers */}
      <table id={tableId} className="sr-only">
        <caption>{metric.label} by day</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">{metric.label}</th>
          </tr>
        </thead>
        <tbody>
          {metric.points.map((point) => (
            <tr key={point.date}>
              <td>{longDate(point.date)}</td>
              <td>{fmt(point.value, metric)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The sync runs hourly; two days without an update means it has stopped. */
const SYNC_STALLED = Date.now() - new Date(whoopData.updated_at).getTime() > 2 * 86400000;

const TABS = ["Today", "7 days"] as const;

export default function VitalsSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [tab, setTab] = useState<(typeof TABS)[number]>("Today");
  const [metricKey, setMetricKey] = useState<Metric["key"]>(metrics[0]?.key ?? "recovery");
  const metric = metrics.find((m) => m.key === metricKey) ?? metrics[0];

  const recovery = latest?.recovery_score as Maybe;
  const sleepHours = latest?.total_sleep_hours as Maybe;
  const strain = latest?.day_strain as Maybe;
  const zone = recovery != null ? recoveryZone(recovery) : null;

  return (
    <section id="vitals" className="section-dark px-6 py-24 md:px-8 md:py-32">
      <div ref={ref} className="mx-auto grid max-w-5xl items-center gap-12 lg:grid-cols-[5fr_7fr] lg:gap-16">
        {/* Left: what this is */}
        <div>
          <SectionHeader id="vitals" index="02" label="Vitals" tone="dark" />

          <motion.h2
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={inView ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
            transition={{ duration: 0.7, ease }}
            className="font-serif font-medium leading-[1.02] text-parchment"
            style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.25rem)" }}
          >
            Health checks,
            <br />
            <AccentText start={1}>on the human.</AccentText>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.12, ease }}
            className="mt-6 max-w-[36ch] font-sans text-lg leading-relaxed text-parchment/65"
          >
            Recovery, sleep and strain, straight from Whoop. A GitHub Action pulls the numbers on the hour.
          </motion.p>

          <motion.p
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ duration: 0.5, delay: 0.25, ease }}
            className="mt-6 font-mono text-[0.6875rem] tracking-wide text-parchment/35"
          >
            Updated {timeAgo(whoopData.updated_at)}
          </motion.p>
        </div>

        {/* Right: the panel. The min-height keeps the page still when the tab changes. */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.1, ease }}
          className="lg:min-h-[25rem]"
        >
          <div className="mb-5 flex items-end justify-between border-b border-parchment/10">
            <div className="flex gap-7" role="tablist" aria-label="Vitals view">
              {TABS.map((name) => {
                const selected = tab === name;
                return (
                  <button
                    key={name}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setTab(name)}
                    className={`relative pb-3 font-sans text-[0.9375rem] transition-colors duration-200 ${
                      selected ? "text-parchment" : "text-parchment/45 hover:text-parchment/80"
                    }`}
                  >
                    {name}
                    {selected && (
                      <motion.span
                        layoutId="vitals-tab"
                        className="absolute -bottom-px left-0 right-0 h-px bg-burnt"
                        transition={{ duration: 0.35, ease: easeOutExpo }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <span className="hidden pb-3 font-mono text-[0.6875rem] text-parchment/35 sm:block">
              {SYNC_STALLED ? "Whoop · sync stalled" : "Whoop · synced hourly"}
            </span>
          </div>

          {tab === "Today" ? (
            <motion.div key="today" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease }}>
              <dl className="grid grid-cols-3 divide-x divide-parchment/10 rounded-md border border-parchment/10 bg-parchment/[0.03]">
                <div className="p-4 sm:p-5">
                  <dt className="font-sans text-sm text-parchment/55">Recovery</dt>
                  <dd className="mt-2">
                    {recovery != null && zone ? (
                      <>
                        <CountUp value={recovery} suffix="%" className="font-mono text-3xl font-medium leading-none text-parchment sm:text-4xl" />
                        <span className="mt-2.5 flex items-center gap-1.5 font-mono text-[0.6875rem] text-parchment/55">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: zone.color }} />
                          {zone.label}
                        </span>
                      </>
                    ) : (
                      <span className="font-mono text-sm text-parchment/40">no reading</span>
                    )}
                  </dd>
                </div>
                <div className="p-4 sm:p-5">
                  <dt className="font-sans text-sm text-parchment/55">Sleep</dt>
                  <dd className="mt-2">
                    {sleepHours != null ? (
                      <>
                        <CountUp value={sleepHours} decimals={1} suffix="h" className="font-mono text-3xl font-medium leading-none text-parchment sm:text-4xl" />
                        <span className="mt-2.5 block font-mono text-[0.6875rem] text-parchment/55">
                          {(latest?.sleep_performance_percentage as Maybe) != null && <>perf {latest.sleep_performance_percentage}%</>}
                        </span>
                      </>
                    ) : (
                      <span className="font-mono text-sm text-parchment/40">no reading</span>
                    )}
                  </dd>
                </div>
                <div className="p-4 sm:p-5">
                  <dt className="font-sans text-sm text-parchment/55">Strain</dt>
                  <dd className="mt-2">
                    {strain != null ? (
                      <>
                        <CountUp value={strain} decimals={1} className="font-mono text-3xl font-medium leading-none text-parchment sm:text-4xl" />
                        <span className="mt-2.5 block font-mono text-[0.6875rem] text-parchment/55">of {STRAIN_MAX}</span>
                      </>
                    ) : (
                      <span className="font-mono text-sm text-parchment/40">no reading</span>
                    )}
                  </dd>
                </div>
              </dl>

              {/* Secondary readings */}
              <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[0.6875rem] text-parchment/45">
                {(latest?.hrv_rmssd_milli as Maybe) != null && <span>HRV {Math.round(latest.hrv_rmssd_milli)}ms</span>}
                {(latest?.resting_heart_rate as Maybe) != null && <span>RHR {latest.resting_heart_rate}bpm</span>}
                {(latest?.spo2_percentage as Maybe) != null && <span>SpO2 {Math.round(latest.spo2_percentage)}%</span>}
                {(latest?.skin_temp_celsius as Maybe) != null && <span>skin {latest.skin_temp_celsius.toFixed(1)}&#176;C</span>}
                {(latest?.respiratory_rate as Maybe) != null && <span>{latest.respiratory_rate} br/min</span>}
                {(latest?.day_avg_hr as Maybe) != null && <span>avg HR {latest.day_avg_hr}bpm</span>}
              </p>

              {workouts.length > 0 && (
                <div className="mt-8">
                  <div className="flex items-baseline justify-between border-b border-parchment/10 pb-2.5">
                    <h3 className="font-sans text-[0.9375rem] font-medium text-parchment">Recent workouts</h3>
                    <span className="font-mono text-[0.6875rem] text-parchment/35">strain, of {STRAIN_MAX}</span>
                  </div>
                  <ul>
                    {workouts.map((w, i) => (
                      <li
                        key={w.date + w.sport}
                        className="-mx-3 grid grid-cols-[1fr_auto] items-center gap-x-4 rounded-sm border-b border-parchment/[0.07] px-3 py-3.5 transition-colors duration-200 hover:bg-parchment/[0.04] sm:grid-cols-[1fr_7rem_3rem]"
                      >
                        <div>
                          <p className="font-sans text-[0.9375rem] capitalize leading-tight text-parchment">{w.sport}</p>
                          <p className="mt-1 font-mono text-[0.6875rem] text-parchment/45">
                            {(w.duration_min as Maybe) != null && <>{w.duration_min}min</>}
                            {(w.calories_kcal as Maybe) != null && <> · {w.calories_kcal} kcal</>}
                            {w.date && <> · {daysAgo(w.date)}</>}
                          </p>
                        </div>
                        {(w.strain as Maybe) != null && (
                          <>
                            <span className="hidden h-1 overflow-hidden rounded-full bg-parchment/10 sm:block" aria-hidden="true">
                              <motion.span
                                className="block h-full origin-left rounded-full bg-burnt"
                                initial={{ scaleX: 0 }}
                                animate={inView ? { scaleX: Math.min(1, w.strain / STRAIN_MAX) } : {}}
                                transition={{ duration: 0.9, delay: 0.3 + i * 0.08, ease: easeOutExpo }}
                              />
                            </span>
                            <span className="text-right font-mono text-sm tabular-nums text-parchment/80">{w.strain}</span>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div key="week" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease }}>
              {metric ? (
                <>
                  <div className="mb-7 inline-flex rounded-md border border-parchment/10 bg-parchment/[0.03] p-1" role="group" aria-label="Metric">
                    {metrics.map((m) => {
                      const selected = m.key === metric.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setMetricKey(m.key)}
                          className={`relative rounded px-3.5 py-1.5 font-sans text-sm transition-colors duration-200 ${
                            selected ? "text-midnight" : "text-parchment/55 hover:text-parchment"
                          }`}
                        >
                          {selected && (
                            <motion.span
                              layoutId="vitals-metric"
                              className="absolute inset-0 rounded bg-parchment"
                              transition={{ duration: 0.35, ease: easeOutExpo }}
                            />
                          )}
                          <span className="relative">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <TrendChart metric={metric} />
                </>
              ) : (
                <p className="font-mono text-sm text-parchment/40">No trend data yet. It fills in after a few days of readings.</p>
              )}
            </motion.div>
          )}
        </motion.div>
      </div>
    </section>
  );
}

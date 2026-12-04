import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import AccentText from "@/components/fx/AccentText";
import PageHero from "@/components/PageHero";
import PageViews from "@/components/PageViews";
import PostRow, { POST_ROW_GRID } from "@/components/PostRow";
import ScrollThread from "@/components/ScrollThread";
import SectionHeader from "@/components/SectionHeader";
import SiteFooter from "@/components/SiteFooter";
import SiteNav from "@/components/SiteNav";
import SupportButtons from "@/components/SupportButtons";
import { blogPosts, type BlogPost } from "@/data/blog-posts";
import { easeOutExpo } from "@/lib/motion";
import type { Stage } from "@/lib/stages";

const yearOf = (post: BlogPost) => post.date.split(" ")[1];

/** Tags worth a filter chip: anything used on more than one post, most used first. */
const TOPICS: { tag: string; count: number }[] = (() => {
  const counts = new Map<string, number>();
  for (const post of blogPosts) for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts.entries()]
    .filter(([, count]) => count > 1)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag, count]) => ({ tag, count }));
})();

const entries = (n: number) => n + (n === 1 ? " entry" : " entries");

export default function BlogIndex() {
  useDocumentTitle("Blog | Siddarth Kumar");
  const [topic, setTopic] = useState<string | null>(null);

  // Posts for the chosen topic, grouped by year. Each year is a stage on the thread.
  const groups = useMemo(() => {
    const shown = topic ? blogPosts.filter((post) => post.tags.includes(topic)) : blogPosts;
    const byYear = new Map<string, BlogPost[]>();
    for (const post of shown) byYear.set(yearOf(post), [...(byYear.get(yearOf(post)) ?? []), post]);
    return [...byYear.entries()].map(([year, posts]) => ({ year, posts }));
  }, [topic]);

  const stages: Stage[] = groups.map(({ year, posts }, i) => ({
    id: "y" + year,
    index: String(i + 1).padStart(2, "0"),
    label: year,
    chip: { cmd: "ls " + year, title: year, meta: entries(posts.length) },
  }));

  const shownCount = groups.reduce((n, g) => n + g.posts.length, 0);

  return (
    <>
      <div className="paper-grain" aria-hidden="true" />
      <SiteNav />

      <main>
        <PageHero
          masthead={{
            left: "The Notebook",
            center: "Infrastructure Engineering",
            right: (
              <>
                <PageViews className="text-parchment/35" />
                <span className="label-mono text-burnt">{entries(blogPosts.length)}</span>
              </>
            ),
          }}
          eyebrow="Writing"
          title={
            <>
              All <AccentText>posts.</AccentText>
            </>
          }
          lead="Notes on infrastructure, build systems, Ethereum, and the occasional rabbit hole."
          back={{ to: "/", label: "Back home" }}
          caption={["The Notebook", "Since " + yearOf(blogPosts[blogPosts.length - 1])]}
        />

        <ScrollThread stages={stages}>
          <div className="px-6 pb-28 pt-12 md:px-8 md:pt-16">
            <div className="mx-auto max-w-5xl">
              {/* Topic filter */}
              <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-2" role="group" aria-label="Filter posts by topic">
                <span className="label-mono mr-2 text-slate/60">Topic</span>
                {[{ tag: null as string | null, label: "All", count: blogPosts.length }, ...TOPICS.map((t) => ({ tag: t.tag as string | null, label: t.tag, count: t.count }))].map(
                  ({ tag, label, count }) => {
                    const selected = topic === tag;
                    return (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setTopic(tag)}
                        className={`relative rounded-full border px-3 py-1 font-sans text-sm transition-colors duration-200 ${
                          selected
                            ? "border-navy text-parchment"
                            : "border-navy/15 text-slate hover:border-navy/40 hover:text-navy"
                        }`}
                      >
                        {selected && (
                          <motion.span
                            layoutId="topic-pill"
                            className="absolute inset-0 rounded-full bg-navy"
                            transition={{ duration: 0.35, ease: easeOutExpo }}
                          />
                        )}
                        <span className="relative">
                          {label}
                          <span className={`ml-1.5 font-mono text-[0.6875rem] tabular-nums ${selected ? "text-parchment/60" : "text-slate/50"}`}>
                            {count}
                          </span>
                        </span>
                      </button>
                    );
                  }
                )}
              </div>
              <p className="label-mono mb-10 text-slate/50" aria-live="polite">
                Showing {entries(shownCount)}
                {topic ? " on " + topic : ""}
              </p>

              {groups.map(({ year, posts }) => (
                <section key={year} id={"y" + year} className="pt-10 first-of-type:pt-0">
                  <SectionHeader id={"y" + year} index={year} label={entries(posts.length)} className="mb-6" />

                  <div className={`border-b border-t border-navy/[0.1] py-2 ${POST_ROW_GRID}`}>
                    <span className="label-mono text-slate/50">Date</span>
                    <span className="label-mono text-slate/50">Entry</span>
                    <span className="label-mono hidden text-right text-slate/50 md:block">Length</span>
                  </div>

                  {posts.map((post, i) => (
                    <article key={post.slug}>
                      <PostRow post={post} i={i} heading="h2" maxTags={5} />
                    </article>
                  ))}
                </section>
              ))}

              <div className="mt-20">
                <SupportButtons variant="light" />
              </div>
            </div>
          </div>
        </ScrollThread>
      </main>

      <SiteFooter playground />
    </>
  );
}

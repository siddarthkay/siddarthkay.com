import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Link } from "react-router-dom";
import AccentText from "@/components/fx/AccentText";
import ScrambleText from "@/components/fx/ScrambleText";
import SectionHeader from "@/components/SectionHeader";
import PostRow, { POST_ROW_GRID } from "@/components/PostRow";
import { blogPosts } from "@/data/blog-posts";
import { ease } from "@/lib/motion";

const posts = blogPosts.slice(0, 4);

export default function BlogSection() {
  const headRef = useRef<HTMLDivElement>(null);
  const headIn = useInView(headRef, { once: true, margin: "-60px" });

  return (
    <section id="writing" className="px-6 py-24 md:px-8 md:py-32">
      <div className="mx-auto max-w-5xl">
        <SectionHeader id="writing" index="05" label="Writing" />

        <div ref={headRef} className="mb-14 grid items-end gap-8 md:grid-cols-[5fr_7fr] md:gap-16">
          <motion.h2
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={headIn ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
            transition={{ duration: 0.7, ease }}
            className="font-serif font-medium leading-[1.02] text-navy"
            style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.25rem)" }}
          >
            From the
            <br />
            <AccentText start={1}>notebook.</AccentText>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={headIn ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.12, ease }}
            className="max-w-prose font-sans text-lg leading-relaxed text-slate"
          >
            Notes on build systems, Ethereum infrastructure, and the occasional debugging rabbit hole. Written when
            something is worth writing down.
          </motion.p>
        </div>

        {/* Table header */}
        <div className={`border-b border-t border-navy/[0.1] py-2 ${POST_ROW_GRID}`}>
          <span className="label-mono text-slate/50">Date</span>
          <span className="label-mono text-slate/50">Entry</span>
          <span className="label-mono hidden text-right text-slate/50 md:block">Length</span>
        </div>

        {posts.map((post, i) => (
          <PostRow key={post.slug} post={post} i={i} />
        ))}

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3, ease }}
          className="mt-8 flex items-center gap-3"
        >
          <span className="h-px w-8 bg-burnt/40" />
          <Link
            to="/blog"
            className="link-underline font-mono text-xs uppercase tracking-widest text-burnt transition-colors hover:text-burnt/80"
          >
            <ScrambleText text={"View all " + blogPosts.length + " posts"} hover />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

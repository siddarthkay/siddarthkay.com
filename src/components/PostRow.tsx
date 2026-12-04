import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Link } from "react-router-dom";
import type { BlogPost } from "@/data/blog-posts";
import { ease } from "@/lib/motion";

/** "March 2026" to "Mar 2026" */
function shortDate(date: string): string {
  const [month, year] = date.split(" ");
  return month.slice(0, 3) + " " + year;
}

/** Column template shared by the rows and their table header. */
export const POST_ROW_GRID = "grid grid-cols-[5rem_1fr] gap-4 md:grid-cols-[6rem_1fr_7rem]";

interface PostRowProps {
  post: BlogPost;
  /** Position in the list, for the stagger. */
  i: number;
  /** Heading level of the title: h3 under a section heading, h2 on the index page. */
  heading?: "h2" | "h3";
  /** How many tags to show. */
  maxTags?: number;
}

/** One entry in a list of posts: date, title, excerpt, tags, length. */
export default function PostRow({ post, i, heading: Heading = "h3", maxTags = 3 }: PostRowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 6 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.45, delay: Math.min(i, 5) * 0.06, ease }}
    >
      <Link
        to={`/blog/${post.slug}`}
        className={`group -mx-4 rounded-sm border-b border-navy/[0.07] px-4 py-6 transition-colors duration-150 hover:bg-navy/[0.025] ${POST_ROW_GRID}`}
      >
        <span className="label-mono mt-1 text-slate transition-colors duration-150 group-hover:text-burnt">
          {shortDate(post.date)}
        </span>
        <div className="transition-transform duration-300 ease-out group-hover:translate-x-1.5">
          <Heading className="font-serif text-lg font-medium leading-snug text-navy transition-colors duration-200 group-hover:text-burnt md:text-[1.375rem]">
            {post.title}
          </Heading>
          <p className="mt-1.5 max-w-2xl font-sans text-[0.9375rem] leading-relaxed text-slate">{post.excerpt}</p>
          <p className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1">
            {post.tags.slice(0, maxTags).map((tag) => (
              <span key={tag} className="font-mono text-[0.65rem] uppercase tracking-wider text-slate/55">
                {tag}
              </span>
            ))}
          </p>
        </div>
        <span className="hidden items-start justify-end gap-2 pt-1 md:flex">
          <span className="label-mono text-slate/50">{post.readTime.replace(" read", "")}</span>
          <span className="font-mono text-sm leading-none text-slate/30 transition-all duration-200 group-hover:translate-x-1 group-hover:text-burnt">
            →
          </span>
        </span>
      </Link>
    </motion.div>
  );
}

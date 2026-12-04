import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import ScrambleText from "@/components/fx/ScrambleText";
import { ease } from "@/lib/motion";

interface SectionHeaderProps {
  id: string;
  index: string;
  label: string;
  tone?: "light" | "dark";
  className?: string;
}

/**
 * Stage number plus label. The outer element is the anchor the scroll thread
 * branches into, so it stays unanimated: only its contents move.
 */
export default function SectionHeader({ id, index, label, tone = "light", className = "mb-10" }: SectionHeaderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <div ref={ref} data-thread-anchor className={className}>
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.45, ease }}
        className="flex items-baseline gap-4"
      >
        <a
          href={`#${id}`}
          className="font-mono text-[2.5rem] font-medium leading-none text-burnt tabular-nums no-underline hover:no-underline"
        >
          {index}
        </a>
        <a
          href={`#${id}`}
          className={`label-mono no-underline transition-colors hover:text-burnt hover:no-underline ${
            tone === "dark" ? "text-parchment/45" : "text-slate"
          }`}
        >
          <ScrambleText text={label} hover delay={120} />
        </a>
      </motion.div>
    </div>
  );
}

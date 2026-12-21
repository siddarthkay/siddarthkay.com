import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import AccentText from "@/components/fx/AccentText";
import ScrambleText from "@/components/fx/ScrambleText";
import NowPlayingCard from "@/components/NowPlayingCard";
import { ease } from "@/lib/motion";
import { useNowPlaying } from "@/lib/useNowPlaying";

export default function SpotifySection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  // Start well before the section scrolls in, so the track is usually there
  // by the time the card is on screen.
  const sectionRef = useRef<HTMLElement>(null);
  const nearView = useInView(sectionRef, { margin: "600px 0px" });
  const nowPlaying = useNowPlaying(nearView);

  return (
    <section
      ref={sectionRef}
      id="music"
      className="border-t border-navy/[0.08] bg-navy/[0.025] px-6 py-20 md:px-8 md:py-24"
    >
      <div className="mx-auto max-w-5xl">
        <div className="grid items-start gap-12 md:grid-cols-[5fr_7fr] md:gap-16">
          <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 8 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, ease }}
            className="space-y-5"
          >
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-burnt/50" />
              <p className="label-mono text-burnt">
                <ScrambleText text="Currently playing" />
              </p>
            </div>

            <h2 className="group font-serif font-medium leading-[1.05] text-navy" style={{ fontSize: "clamp(1.8rem, 3.4vw, 2.6rem)" }}>
              <a href="#music" className="no-underline hover:no-underline">
                What's in
                <br />
                <AccentText start={2}>the headphones.</AccentText>
              </a>
            </h2>

            <p className="max-w-[38ch] font-sans text-base leading-relaxed text-slate">
              Long builds need good music. This is what is in my headphones right now, straight from Spotify. When
              they are off, it shows the last thing I played.
            </p>

            <p className="mt-6 font-mono text-xs text-slate/40"># Spotify · Live · api.siddarthkay.com</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.15, ease }}
            // Grid items refuse to shrink below their content by default,
            // which would let a long track title push the card off screen.
            className="min-w-0"
          >
            <NowPlayingCard state={nowPlaying} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import AccentText from "@/components/fx/AccentText";
import ScrambleText from "@/components/fx/ScrambleText";
import { ease } from "@/lib/motion";

export default function SpotifySection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <section id="music" className="border-t border-navy/[0.08] bg-navy/[0.025] px-6 py-20 md:px-8 md:py-24">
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
              Long builds need good music. This playlist has been running on the build server since 2023. Updated when
              something earns a spot.
            </p>

            <p className="mt-6 font-mono text-xs text-slate/40"># Spotify · Playlist · Public</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.15, ease }}
          >
            <iframe
              data-testid="embed-iframe"
              style={{ borderRadius: "3px" }}
              src="https://open.spotify.com/embed/playlist/5PIm1tQyesjWs0CTBZ334A?utm_source=generator&theme=0"
              width="100%"
              height="352"
              frameBorder="0"
              allowFullScreen
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              title="Siddarth Kumar's playlist"
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

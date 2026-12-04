import { useEffect, useRef, useState } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import AccentText from "@/components/fx/AccentText";
import Magnetic from "@/components/fx/Magnetic";
import ScrambleText from "@/components/fx/ScrambleText";
import SectionHeader from "@/components/SectionHeader";
import SupportButtons from "@/components/SupportButtons";
import { ease } from "@/lib/motion";

const GCAL_URL = "https://calendar.google.com/calendar/appointments/schedules/AcZssZ2HZIJ1T32Obs4qxIV0_o0oVGxt2Jh_yVJm66Hcj88b0v4VKqx4mdco_iqDJRfPhYGDZXhu1zrG?gv=true";

const EMAIL = "hello@siddarthkay.com";

const LINKS = [
  { label: "GitHub", href: "https://github.com/siddarthkay", text: "github.com/siddarthkay" },
  { label: "Twitter", href: "https://x.com/siddarthkay", text: "@siddarthkay" },
  { label: "LinkedIn", href: "https://linkedin.com/in/siddarth-kumar", text: "linkedin.com/in/siddarth-kumar" },
];

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked: the mailto link beside this still works.
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label="Copy email address"
      className={`rounded-sm border px-2 py-1 font-mono text-[0.625rem] uppercase tracking-widest transition-colors duration-200 ${
        copied ? "border-burnt/60 text-burnt" : "border-parchment/15 text-parchment/45 hover:border-parchment/40 hover:text-parchment"
      }`}
    >
      <ScrambleText text={copied ? "Copied" : "Copy"} playKey={copied ? 1 : 0} />
    </button>
  );
}

export default function ContactSection() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [showCal, setShowCal] = useState(false);

  return (
    <>
      <section id="contact" ref={ref} className="section-dark px-6 py-24 md:px-8 md:py-36">
        <div className="mx-auto max-w-5xl">
          <SectionHeader id="contact" index="06" label="Contact" tone="dark" />

          <div className="grid items-start gap-12 md:grid-cols-[5fr_7fr] md:gap-16">
            {/* Heading */}
            <motion.div
              initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
              animate={inView ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
              transition={{ duration: 0.7, ease }}
            >
              <h2 className="font-serif font-medium leading-[1.02] text-parchment" style={{ fontSize: "clamp(2.4rem, 5vw, 3.75rem)" }}>
                My time
                <br />
                <AccentText>is limited.</AccentText>
              </h2>
              <p className="mt-6 max-w-[30ch] font-sans text-base leading-relaxed text-parchment/60">
                I'm currently heads-down on a few things. Book a slot and I'll review it. No guarantees, but I do read
                every request.
              </p>
              <p className="mt-4 font-mono text-[0.65rem] uppercase tracking-widest text-parchment/30">Serious inquiries only</p>
            </motion.div>

            {/* Links + calendar */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.15, ease }}
              className="space-y-10"
            >
              {/* Book a call */}
              <div>
                <p className="label-mono mb-4 text-parchment/35">Request a slot · I'll confirm if I can make it work</p>
                <Magnetic>
                  <button
                    onClick={() => {
                      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
                      if (isMobile) {
                        window.location.href = GCAL_URL;
                      } else {
                        setShowCal(true);
                      }
                    }}
                    className="group inline-flex cursor-pointer items-center gap-3 rounded-sm border border-burnt bg-burnt px-6 py-3 font-mono text-xs uppercase tracking-widest text-parchment transition-colors duration-200 hover:bg-transparent hover:text-burnt"
                  >
                    Book a call
                    <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
                  </button>
                </Magnetic>
              </div>

              <div className="h-px bg-parchment/10" />

              {/* Links */}
              <ul>
                <li className="flex items-center gap-4 border-b border-parchment/[0.07] py-3.5">
                  <span className="label-mono w-20 shrink-0 text-parchment/35">Email</span>
                  <a
                    href={"mailto:" + EMAIL}
                    className="link-underline font-sans text-base text-parchment/85 transition-colors duration-200 hover:text-burnt"
                  >
                    {EMAIL}
                  </a>
                  <span className="ml-auto">
                    <CopyEmail />
                  </span>
                </li>
                {LINKS.map(({ label, href, text }) => (
                  <li key={label} className="border-b border-parchment/[0.07]">
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center gap-4 py-3.5 no-underline hover:no-underline"
                    >
                      <span className="label-mono w-20 shrink-0 text-parchment/35">{label}</span>
                      <span className="font-sans text-base text-parchment/85 transition-colors duration-200 group-hover:text-burnt">
                        {text}
                      </span>
                      <span className="ml-auto font-mono text-sm text-parchment/25 transition-all duration-200 group-hover:translate-x-1 group-hover:text-burnt">
                        →
                      </span>
                    </a>
                  </li>
                ))}
              </ul>

              <SupportButtons variant="dark" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Calendar modal */}
      <AnimatePresence>
        {showCal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-midnight/80 backdrop-blur-sm"
            onClick={() => setShowCal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2, ease }}
              className="relative h-[92vh] w-[96vw] max-w-[900px] overflow-hidden rounded-sm bg-white sm:h-[85vh] sm:w-[90vw]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowCal(false)}
                aria-label="Close"
                className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center font-mono text-lg text-slate transition-colors hover:text-navy"
              >
                &times;
              </button>
              <iframe src={GCAL_URL} className="h-full w-full border-0" title="Book a call" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

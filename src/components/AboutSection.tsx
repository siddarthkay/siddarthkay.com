import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import AccentText from "@/components/fx/AccentText";
import PipelineDiagram from "@/components/PipelineDiagram";
import SectionHeader from "@/components/SectionHeader";
import { ease } from "@/lib/motion";

const TOOLCHAIN = ["Go", "Nix", "Docker", "Ansible", "Terraform", "Jenkins", "React Native", "Nimbus", "Nethermind"];

export default function AboutSection() {
  const topRef = useRef<HTMLDivElement>(null);
  const figRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const topIn = useInView(topRef, { once: true, margin: "-80px" });
  const figIn = useInView(figRef, { once: true, margin: "-80px" });
  const bottomIn = useInView(bottomRef, { once: true, margin: "-80px" });

  return (
    <section id="about" className="px-6 py-24 md:px-8 md:py-32">
      <div className="mx-auto max-w-5xl">
        <SectionHeader id="about" index="01" label="About" />

        <div ref={topRef} className="grid items-end gap-8 md:grid-cols-[5fr_7fr] md:gap-16">
          <motion.h2
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={topIn ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
            transition={{ duration: 0.7, ease }}
            className="font-serif font-medium leading-[1.02] text-navy"
            style={{ fontSize: "clamp(2.4rem, 5vw, 3.75rem)" }}
          >
            The work,
            <br />
            <AccentText>plainly stated.</AccentText>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={topIn ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.12, ease }}
            className="max-w-prose font-sans text-lg leading-[1.75] text-ink"
          >
            At{" "}
            <a
              href="https://free.technology"
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline text-burnt"
            >
              IFT
            </a>
            , I look after production deployments and on-call for Ethereum light client infrastructure. Nix
            derivations, nftables firewall migrations, benchmarking nimbus-eth1, keeping CI green when Apple ships a
            new Xcode. The kind of work that's invisible when it runs well and very visible when it doesn't.
          </motion.p>
        </div>

        <motion.div
          ref={figRef}
          initial={{ opacity: 0, y: 16 }}
          animate={figIn ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, ease }}
          className="mt-16 md:mt-24"
        >
          <PipelineDiagram />
        </motion.div>

        <div ref={bottomRef} className="mt-16 grid items-start gap-12 md:mt-24 md:grid-cols-[5fr_7fr] md:gap-16">
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={bottomIn ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.55, ease }}
            className="space-y-8"
          >
            <blockquote className="border-l border-burnt pl-5">
              <p className="font-serif text-xl italic leading-relaxed text-slate">
                "Get it working first. Make it good later. Momentum matters more than perfection."
              </p>
            </blockquote>

            <div>
              <p className="label-mono mb-3 text-slate/60">Toolchain</p>
              <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
                {TOOLCHAIN.map((skill) => (
                  <li key={skill} className="label-mono text-navy/70 transition-colors duration-200 hover:text-burnt">
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={bottomIn ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.12, ease }}
            className="space-y-5"
          >
            <p className="max-w-prose font-sans text-lg leading-[1.8] text-ink">
              Before this I was at{" "}
              <a href="https://status.im" target="_blank" rel="noopener noreferrer" className="link-underline text-burnt">
                Status
              </a>
              , where I took on the React Native 0.63 to 0.73 upgrade that nobody wanted to touch. I also owned the
              build systems across iOS, Android, macOS, Linux, and Windows. Jenkins pipelines, reproducible Docker
              environments, Nix for dependencies, Fastlane for releases.
            </p>
            <p className="max-w-prose font-sans text-lg leading-[1.8] text-ink">
              I started out as the first engineer at a small consultancy and ended up running it as CTO. Grew the team
              to 30, shipped Laravel sites and React Native apps, set up our first CI pipelines. I believe in
              reproducible builds, open-source tooling, and doing things properly rather than quickly.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

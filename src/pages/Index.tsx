import { MotionConfig } from "framer-motion";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import ScrollThread from "@/components/ScrollThread";
import { stages } from "@/lib/stages";
import SiteNav from "@/components/SiteNav";
import HeroSection from "@/components/HeroSection";
import AboutSection from "@/components/AboutSection";
import VitalsSection from "@/components/VitalsSection";
import ExperienceSection from "@/components/ExperienceSection";
import ProjectsSection from "@/components/ProjectsSection";
import BlogSection from "@/components/BlogSection";
import SpotifySection from "@/components/SpotifySection";
import ContactSection from "@/components/ContactSection";
import SiteFooter from "@/components/SiteFooter";

export default function Index() {
  useDocumentTitle("Siddarth Kumar | Infrastructure Engineer & DevOps");

  return (
    <>
      {/* Paper grain texture overlay */}
      <div className="paper-grain" aria-hidden="true" />

      <SiteNav />

      <MotionConfig reducedMotion="user">
        <main>
          <HeroSection />
          {/* Everything after the hero is one run: the thread ties the stages together */}
          <ScrollThread stages={stages} syncNav>
            <AboutSection />
            <VitalsSection />
            <ExperienceSection />
            <ProjectsSection />
            <BlogSection />
            <SpotifySection />
            <ContactSection />
          </ScrollThread>
        </main>
      </MotionConfig>

      <SiteFooter playground />
    </>
  );
}

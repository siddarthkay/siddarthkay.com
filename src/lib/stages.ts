import { useSyncExternalStore } from "react";
import { blogPosts } from "@/data/blog-posts";
import { experience } from "@/data/experience";
import { projects } from "@/data/projects";
import whoopData from "@/data/whoop-data.json";

export interface Stage {
  id: string;
  index: string;
  label: string;
  /** What the run chip on the scroll thread shows while this stage is active. */
  chip: { cmd: string; title: string; meta: string };
}

const recovery = whoopData.latest?.recovery_score as number | null | undefined;

/** Home page sections, in scroll order. The page reads as one pipeline run. */
export const stages: Stage[] = [
  {
    id: "about",
    index: "01",
    label: "About",
    chip: { cmd: "checkout", title: "Source", meta: "the work, plainly" },
  },
  {
    id: "vitals",
    index: "02",
    label: "Vitals",
    chip: {
      cmd: "healthcheck",
      title: "Vitals",
      meta: recovery != null ? "recovery " + recovery + "%" : "from whoop",
    },
  },
  {
    id: "experience",
    index: "03",
    label: "Experience",
    chip: { cmd: "git log", title: "History", meta: experience.length + " roles on record" },
  },
  {
    id: "projects",
    index: "04",
    label: "Projects",
    chip: { cmd: "artifacts", title: "Builds", meta: projects.length + " projects" },
  },
  {
    id: "writing",
    index: "05",
    label: "Writing",
    chip: { cmd: "tail -f", title: "Notebook", meta: blogPosts.length + " entries" },
  },
  {
    id: "contact",
    index: "06",
    label: "Contact",
    chip: { cmd: "deploy", title: "Handshake", meta: "requests considered" },
  },
];

/*
 * Which stage the home page is on, shared with the nav so it can mark the
 * matching link. One header shows where you are; no second bar repeating it.
 */
let activeStage: string | null = null;
const stageListeners = new Set<() => void>();

export function setActiveStage(id: string | null) {
  if (id === activeStage) return;
  activeStage = id;
  stageListeners.forEach((listener) => listener());
}

export function useActiveStage(): string | null {
  return useSyncExternalStore(
    (listener) => {
      stageListeners.add(listener);
      return () => {
        stageListeners.delete(listener);
      };
    },
    () => activeStage,
    () => null
  );
}

export function scrollToStage(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

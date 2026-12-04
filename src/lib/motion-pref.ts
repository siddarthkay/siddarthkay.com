import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(listener: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

/**
 * True when motion that runs on its own (log stream, pipeline cycle, accent
 * font cycling, text decoding) should hold still: the visitor's OS asks for
 * reduced motion. The matching CSS lives under the same media query.
 */
export function useMotionPaused(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}

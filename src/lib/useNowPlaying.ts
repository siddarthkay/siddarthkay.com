import { useEffect, useState } from "react";
import { NOW_PLAYING_URL } from "@/lib/constants";

declare global {
  interface Window {
    /** Set by scripts/prerender-html.mjs while it snapshots the pages. */
    __PRERENDER__?: boolean;
  }
}

export interface Track {
  title: string;
  artists: string[];
  album: string;
  albumArtUrl: string;
  url: string;
}

export type NowPlayingState =
  | { status: "loading" }
  /** The API cannot be reached, or it has no track to report. */
  | { status: "unavailable" }
  /** `track` is what is playing, or the last thing played when `isPlaying` is false. */
  | { status: "ready"; isPlaying: boolean; track: Track };

const POLL_MS = 30_000;
const TIMEOUT_MS = 8_000;

// These end up in href and src. The API already filters them, this is the
// second lock on the same door.
const httpsOrEmpty = (value: unknown) =>
  typeof value === "string" && value.startsWith("https://") ? value : "";

function parse(data: unknown): NowPlayingState {
  if (typeof data !== "object" || data === null) return { status: "unavailable" };

  const { isPlaying, track } = data as { isPlaying?: unknown; track?: unknown };
  if (typeof track !== "object" || track === null) return { status: "unavailable" };

  const fields = track as Record<string, unknown>;
  if (typeof fields.title !== "string" || fields.title === "") return { status: "unavailable" };

  return {
    status: "ready",
    isPlaying: isPlaying === true,
    track: {
      title: fields.title,
      artists: Array.isArray(fields.artists)
        ? fields.artists.filter((artist): artist is string => typeof artist === "string")
        : [],
      album: typeof fields.album === "string" ? fields.album : "",
      albumArtUrl: httpsOrEmpty(fields.albumArtUrl),
      url: httpsOrEmpty(fields.url),
    },
  };
}

/** What is playing on Spotify. Polls only while `active` and while the tab is visible. */
export function useNowPlaying(active: boolean): NowPlayingState {
  const [state, setState] = useState<NowPlayingState>({ status: "loading" });

  useEffect(() => {
    // The static HTML must not freeze one moment's track, or one moment's
    // outage, so the snapshot keeps the loading state.
    if (!active || window.__PRERENDER__) return;

    let latest: AbortController | null = null;
    let timer: number | undefined;
    let stopped = false;

    const load = async () => {
      latest?.abort();
      const controller = new AbortController();
      latest = controller;
      const timeout = window.setTimeout(() => controller.abort(), TIMEOUT_MS);

      try {
        const response = await fetch(NOW_PLAYING_URL, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const parsed = parse(await response.json());
        if (!stopped && latest === controller) setState(parsed);
      } catch {
        // Keep a known track on screen but stop claiming it is playing: the
        // page no longer knows.
        if (!stopped && latest === controller) {
          setState((previous) =>
            previous.status === "ready" ? { ...previous, isPlaying: false } : { status: "unavailable" },
          );
        }
      } finally {
        window.clearTimeout(timeout);
      }
    };

    const start = () => {
      load();
      timer = window.setInterval(load, POLL_MS);
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = undefined;
    };
    const onVisibilityChange = () => {
      if (document.hidden) stop();
      else if (timer === undefined) start();
    };

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stopped = true;
      stop();
      latest?.abort();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [active]);

  return state;
}

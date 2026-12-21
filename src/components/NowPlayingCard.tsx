import type { ReactNode } from "react";
import { ArrowUpRight, Disc3 } from "lucide-react";
import type { NowPlayingState } from "@/lib/useNowPlaying";

// Spotify's terms for showing its metadata: the logo next to it, artwork
// uncropped with 4px corners (8px on large screens), and a link back that
// reads "Listen on Spotify". On a light background that is not pure white the
// logo has to be black, at least 21px, with half its height clear on every side.
const SPOTIFY_ICON =
  "M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z";

// Every state fills the same boxes, so the card never changes size and
// nothing around it moves when the answer arrives or the track changes.
const FRAME = "block rounded-[3px] border border-navy/[0.12] bg-parchment/70";
const BODY = "flex items-center gap-4 p-4 sm:gap-5 sm:p-5";
const COVER = "h-24 w-24 shrink-0 rounded-[4px] sm:h-36 sm:w-36 lg:rounded-[8px]";
// Never taller than the cover beside it, so the row height is the cover's.
const TEXT = "max-h-24 min-w-0 overflow-hidden sm:max-h-36";
const FOOTER = "flex h-[45px] items-center gap-3 border-t border-navy/[0.08] px-4 sm:px-5";
const BAR = "block rounded-sm bg-navy/[0.07]";

function Equalizer() {
  return (
    <span className="eq" aria-hidden="true">
      <span className="eq-bar" />
      <span className="eq-bar" />
      <span className="eq-bar" />
    </span>
  );
}

function Card({ state, busy, children }: { state: string; busy?: boolean; children: ReactNode }) {
  return (
    <div data-testid="now-playing" data-state={state} aria-busy={busy || undefined}>
      {children}
    </div>
  );
}

export default function NowPlayingCard({ state }: { state: NowPlayingState }) {
  if (state.status === "loading") {
    return (
      <Card state="loading" busy>
        <div className={FRAME} aria-hidden="true">
          <div className={BODY}>
            <span className={`${COVER} bg-navy/[0.07]`} />
            <span className="min-w-0 flex-1 space-y-3">
              <span className={`${BAR} h-3 w-24`} />
              <span className={`${BAR} h-6 w-3/4`} />
              <span className={`${BAR} h-4 w-1/2`} />
            </span>
          </div>
          <div className={FOOTER}>
            <span className={`${BAR} h-3 w-40`} />
          </div>
        </div>
      </Card>
    );
  }

  if (state.status === "unavailable") {
    return (
      <Card state="unavailable">
        <div className={FRAME}>
          <div className={BODY}>
            <span className={`${COVER} flex items-center justify-center bg-navy/[0.05] text-navy/25`}>
              <Disc3 size={36} strokeWidth={1.25} aria-hidden="true" />
            </span>
            <div className={TEXT}>
              <p className="label-mono text-slate">Off air</p>
              <p className="mt-1.5 truncate font-serif text-xl leading-tight text-navy sm:text-2xl">Nothing to show.</p>
              <p className="mt-1 truncate font-sans text-sm text-slate sm:text-base">Spotify is out of reach.</p>
            </div>
          </div>
          <div className={FOOTER}>
            <span className="label-mono text-navy/40">Checking again shortly</span>
          </div>
        </div>
      </Card>
    );
  }

  const { isPlaying, track } = state;
  const artists = track.artists.join(", ");

  const body = (
    <div className={BODY}>
      {track.albumArtUrl ? (
        <img
          src={track.albumArtUrl}
          alt={track.album ? `Cover of ${track.album}` : ""}
          width={144}
          height={144}
          decoding="async"
          referrerPolicy="no-referrer"
          className={`${COVER} object-contain`}
        />
      ) : (
        <span className={`${COVER} flex items-center justify-center bg-navy/[0.05] text-navy/25`}>
          <Disc3 size={36} strokeWidth={1.25} aria-hidden="true" />
        </span>
      )}
      <div className={TEXT}>
        <p className="label-mono flex items-center gap-2 text-burnt">
          {isPlaying ? "Now playing" : "Last played"}
          {/* Keyed by track so the bars move again when the song changes. */}
          {isPlaying && <Equalizer key={track.url || track.title} />}
        </p>
        <p
          className="mt-1.5 truncate font-serif text-xl leading-tight text-navy sm:line-clamp-2 sm:whitespace-normal sm:text-2xl"
          title={track.title}
        >
          {track.title}
        </p>
        {artists && (
          <p className="mt-1 truncate font-sans text-sm text-slate sm:text-base" title={artists}>
            {artists}
          </p>
        )}
        {track.album && (
          <p className="mt-1.5 hidden truncate font-mono text-xs text-slate/60 sm:block" title={track.album}>
            {track.album}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <Card state="ready">
      {track.url ? (
        <a
          href={track.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`group ${FRAME} no-underline transition-colors hover:border-burnt/60 hover:no-underline`}
        >
          {body}
          <span className={FOOTER}>
            <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" className="shrink-0 fill-black">
              <path d={SPOTIFY_ICON} />
            </svg>
            <span className="label-mono text-navy/70 transition-colors group-hover:text-navy">Listen on Spotify</span>
            <ArrowUpRight
              size={14}
              aria-hidden="true"
              className="ml-auto text-navy/40 transition-colors group-hover:text-burnt"
            />
          </span>
        </a>
      ) : (
        <div className={FRAME}>
          {body}
          <div className={FOOTER} />
        </div>
      )}
    </Card>
  );
}

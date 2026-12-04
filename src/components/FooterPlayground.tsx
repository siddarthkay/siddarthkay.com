import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMotionPaused } from "@/lib/motion-pref";

/* 5 x 7 bitmap letters, just the ones the name needs */
const GLYPHS: Record<string, string[]> = {
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
};

const GLYPH_W = 5;
const GLYPH_H = 7;
const PAD_X = 3;
const PAD_Y = 3;
const LINE_GAP = 2;
const WORD_GAP = 4;

/** A cell that is part of a letter. Anything else (0) is empty board. */
const SOLID = 1;

interface Board {
  cols: number;
  rows: number;
  /** 0 for empty, SOLID for part of a letter. */
  kind: Uint8Array;
  /** Ticks a cell has been burning; 0 means not on fire. Fire never goes out on its own. */
  fire: Uint16Array;
  /** Ticks a freshly fixed cell stays fireproof, so a sweep makes headway. */
  wet: Uint8Array;
  /** Glow left behind by the pointer, 0 to 1. */
  glow: Float32Array;
  solidCount: number;
}

function lineWidth(line: string): number {
  return [...line].reduce(
    (w, ch, i) => w + (ch === " " ? WORD_GAP : GLYPH_W + (i < line.length - 1 && line[i + 1] !== " " ? 1 : 0)),
    0
  );
}

/** Columns a set of lines needs, padding included. */
function naturalCols(lines: string[]): number {
  return Math.max(...lines.map(lineWidth)) + PAD_X * 2;
}

/** Lay the lines out centred on a board at least `minCols` wide (extra columns become empty margin). */
function buildBoard(lines: string[], minCols = 0): Board {
  const widths = lines.map(lineWidth);
  const cols = Math.max(naturalCols(lines), minCols);
  const rows = lines.length * GLYPH_H + (lines.length - 1) * LINE_GAP + PAD_Y * 2;
  const kind = new Uint8Array(cols * rows);
  let solidCount = 0;

  lines.forEach((line, li) => {
    let x = Math.floor((cols - widths[li]) / 2);
    const y0 = PAD_Y + li * (GLYPH_H + LINE_GAP);
    [...line].forEach((ch, i) => {
      if (ch === " ") {
        x += WORD_GAP;
        return;
      }
      const glyph = GLYPHS[ch];
      if (glyph) {
        glyph.forEach((row, r) =>
          [...row].forEach((bit, c) => {
            if (bit === "#") {
              kind[(y0 + r) * cols + x + c] = SOLID;
              solidCount++;
            }
          })
        );
      }
      x += GLYPH_W + (i < line.length - 1 && line[i + 1] !== " " ? 1 : 0);
    });
  });

  return {
    cols,
    rows,
    kind,
    fire: new Uint16Array(cols * rows),
    wet: new Uint8Array(cols * rows),
    glow: new Float32Array(cols * rows),
    solidCount,
  };
}

type Mode = "idle" | "incident";

const POSTMORTEMS = ["It was DNS.", "It was a missing symbol.", "It was Xcode.", "It was one config line.", "It was a Friday."];

const BEST_KEY = "sk:mttr-best";
/** When the current incident began (epoch ms). Kept for the tab so a refresh does not put the fire out. */
const INCIDENT_KEY = "sk:incident";

/** Fire advances this often, in ms. */
const TICK_MS = 190;
/** Chance per tick that a burning cell lights a neighbour. */
const SPREAD = 0.34;
/** Chance per tick that a burning cell throws a spark up to three cells away. */
const JUMP = 0.05;
/** Reach of the wrench when putting fires out, in cells. */
const HOSE = 2.6;
/** Ticks a fixed cell stays fireproof (about four seconds). */
const WET_TICKS = 21;
/** After this many ticks a cell is charred: it burns darker, but it still burns. */
const CHARRED = 45;
/** Reach of the pointer's glow when prod is quiet, in cells. */
const TOUCH = 2.6;

const PARCHMENT = "245, 242, 237";
const BURNT = "212, 112, 42";
const EMBER = "242, 168, 76";
const CHAR = "126, 48, 26";

/**
 * While prod is on fire the pointer becomes a wrench: you are here to fix it.
 * Drawn as an SVG cursor (outline from lucide's wrench), mirrored so the head
 * sits top-left where a pointer's tip normally is. The hotspot is the head.
 */
const WRENCH = "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z";
const FIX_CURSOR = (() => {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24">' +
    '<g transform="translate(24 0) scale(-1 1)" stroke-linecap="round" stroke-linejoin="round">' +
    `<path d="${WRENCH}" fill="none" stroke="#0d1426" stroke-width="4.5"/>` +
    `<path d="${WRENCH}" fill="#d4702a" stroke="#f5f2ed" stroke-width="1.75"/>` +
    "</g></svg>";
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 12 12, crosshair`;
})();

/*
 * The game lives outside React, in one place for the whole visit: break prod
 * on one page and it is still burning when you come back from another.
 */
const game = {
  board: buildBoard(["SIDDARTH KUMAR"]),
  cell: 10,
  mode: "idle" as Mode,
  /** Epoch ms the incident began. */
  startedAt: 0,
  burning: 0,
  peak: 0,
  /** Whether the "everything is on fire" moment has been announced for this incident. */
  outage: false,
  incidents: 0,
  pointer: { x: -99, y: -99, inside: false },
  waves: [] as { x: number; y: number; t0: number }[],
  lastTick: 0,
};

/** Set `count` letter cells alight, spread across the board. Returns how many caught. */
function ignite(count: number): number {
  const { board } = game;
  const candidates: number[] = [];
  for (let i = 0; i < board.kind.length; i++) if (board.kind[i] === SOLID && board.fire[i] === 0) candidates.push(i);
  let lit = 0;
  const n = Math.min(count, candidates.length);
  for (let k = 0; k < n; k++) {
    const i = candidates[Math.floor(((k + Math.random()) / n) * candidates.length)];
    if (board.fire[i] === 0) {
      board.fire[i] = 1;
      lit++;
    }
  }
  return lit;
}

/** Shake the page. `hard` is for the moment everything is on fire. See `.site-shake` in index.css. */
function shakeSite(hard = false) {
  const root = document.documentElement;
  root.classList.remove("site-shake", "site-shake-hard");
  void root.offsetWidth; // restart the animation if one is still playing
  const name = hard ? "site-shake-hard" : "site-shake";
  root.classList.add(name);
  window.setTimeout(() => root.classList.remove(name), hard ? 1300 : 800);
}

/** Embers rising over the whole page while prod burns. More fire, more embers. */
function Embers({ intensity }: { intensity: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const level = useRef(intensity);
  level.current = intensity;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    const sparks: { x: number; y: number; vx: number; vy: number; life: number; size: number; hot: boolean }[] = [];
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = window.innerWidth;
      const h = window.innerHeight;

      // A steady trickle that thickens as the fire grows.
      const want = 14 + Math.round(level.current * 70);
      if (!document.hidden && sparks.length < want && Math.random() < 0.6) {
        sparks.push({
          x: Math.random() * w,
          y: h + 6,
          vx: (Math.random() - 0.5) * 26,
          vy: -(50 + Math.random() * 110),
          life: 1,
          size: 2 + Math.floor(Math.random() * 3),
          hot: Math.random() < 0.4,
        });
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += (s.vx + Math.sin(now / 400 + i) * 14) * dt;
        s.y += s.vy * dt;
        s.life -= dt * 0.32;
        if (s.life <= 0 || s.y < -10) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(${s.hot ? EMBER : BURNT}, ${Math.min(0.85, s.life)})`;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} className="incident-embers" aria-hidden="true" />;
}

function clock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

/**
 * The bottom of the page is "production": the name, set in cells. Hover and
 * it glows under the pointer; click and a ripple runs through it. Press the
 * deploy button and it catches fire. The fire spreads cell to cell and does
 * not stop on its own: the site shakes, an alert follows you around the page,
 * and it stays that way until you sweep every cell out with the wrench or
 * roll back. Refreshing does not help.
 */
export default function FooterPlayground() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useMotionPaused();

  const [mode, setMode] = useState<Mode>(game.mode);
  const [status, setStatus] = useState("Prod is quiet. Go on, poke it.");
  const [hud, setHud] = useState({ burning: game.burning, seconds: 0 });
  const [best, setBest] = useState<number | null>(null);
  const [boardInView, setBoardInView] = useState(false);

  // Per-mount plumbing for the frame loop.
  const loop = useRef({ raf: 0, visible: false, inView: false, skipped: false });

  useEffect(() => {
    try {
      const stored = parseFloat(localStorage.getItem(BEST_KEY) ?? "");
      if (Number.isFinite(stored)) setBest(stored);
    } catch {
      // no storage, no high score
    }
  }, []);

  const draw = useCallback((now: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const { board, cell } = game;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, board.cols * cell, board.rows * cell);

    const block = Math.max(2, Math.round(cell * 0.8));
    const inset = (cell - block) / 2;
    const dot = Math.max(1, Math.round(cell * 0.16));
    const beat = Math.floor(now / 170);

    for (let y = 0; y < board.rows; y++) {
      for (let x = 0; x < board.cols; x++) {
        const i = y * board.cols + x;
        const glow = board.glow[i];
        const px = x * cell;
        const py = y * cell;

        if (board.fire[i] > 0) {
          // Flicker is stepped per cell per beat, so it never strobes.
          const charred = board.fire[i] > CHARRED;
          const flare = (i * 7 + beat) % (charred ? 5 : 3) === 0;
          ctx.fillStyle = `rgba(${BURNT}, 0.28)`;
          ctx.fillRect(px - inset, py - inset, cell + inset * 2, cell + inset * 2);
          ctx.fillStyle = `rgb(${flare ? EMBER : charred ? CHAR : BURNT})`;
          ctx.fillRect(px + inset, py + inset, block, block);
        } else if (board.kind[i] === SOLID) {
          ctx.fillStyle = `rgba(${PARCHMENT}, 0.92)`;
          ctx.fillRect(px + inset, py + inset, block, block);
          if (glow > 0.02) {
            // Touched cells warm toward the accent, then cool.
            ctx.fillStyle = `rgba(${BURNT}, ${Math.min(0.9, glow)})`;
            ctx.fillRect(px + inset, py + inset, block, block);
          }
        } else {
          const a = 0.09 + glow * 0.5;
          const size = glow > 0.05 ? dot + Math.round(glow * (block - dot) * 0.6) : dot;
          ctx.fillStyle = `rgba(${PARCHMENT}, ${a})`;
          ctx.fillRect(px + (cell - size) / 2, py + (cell - size) / 2, size, size);
        }
      }
    }

    // During an incident, show how far the wrench reaches.
    if (game.mode === "incident" && game.pointer.inside) {
      ctx.beginPath();
      ctx.arc(game.pointer.x * cell, game.pointer.y * cell, HOSE * cell, 0, Math.PI * 2);
      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${PARCHMENT}, 0.5)`;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, []);

  const finish = useCallback((outcome: "resolved" | "rollback") => {
    const { board } = game;
    const seconds = Math.round((Date.now() - game.startedAt) / 100) / 10;
    for (let i = 0; i < board.kind.length; i++) {
      // Whatever was still burning comes back with a flash.
      if (board.fire[i] > 0) board.glow[i] = 1;
      board.fire[i] = 0;
      board.wet[i] = 0;
    }
    game.mode = "idle";
    game.burning = 0;
    try {
      sessionStorage.removeItem(INCIDENT_KEY);
    } catch {
      // nothing was stored
    }
    setMode("idle");

    if (outcome === "rollback") {
      setStatus("Rolled back after " + seconds.toFixed(1) + "s. git revert saves lives.");
      return;
    }
    const postmortem = POSTMORTEMS[Math.floor(Math.random() * POSTMORTEMS.length)];
    setStatus(
      "Resolved in " + seconds.toFixed(1) + "s. Peak: " + game.peak + " cells on fire. Postmortem: " + postmortem
    );
    setBest((prev) => {
      if (prev !== null && prev <= seconds) return prev;
      try {
        localStorage.setItem(BEST_KEY, String(seconds));
      } catch {
        // fine, the record lasts until reload
      }
      return seconds;
    });
  }, []);

  const frame = useCallback(
    (now: number) => {
      const l = loop.current;
      l.raf = 0;
      const { board, pointer } = game;
      let busy = false;

      // Pointer: lights cells when prod is quiet, fixes them during an incident.
      if (pointer.inside) {
        const reach = game.mode === "incident" ? HOSE : TOUCH;
        const x0 = Math.max(0, Math.floor(pointer.x - reach));
        const x1 = Math.min(board.cols - 1, Math.ceil(pointer.x + reach));
        const y0 = Math.max(0, Math.floor(pointer.y - reach));
        const y1 = Math.min(board.rows - 1, Math.ceil(pointer.y + reach));
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const d = Math.hypot(x + 0.5 - pointer.x, y + 0.5 - pointer.y);
            if (d > reach) continue;
            const i = y * board.cols + x;
            if (game.mode === "incident") {
              if (board.fire[i] > 0) {
                board.fire[i] = 0;
                board.wet[i] = WET_TICKS;
                board.glow[i] = 1;
              }
            } else {
              board.glow[i] = Math.max(board.glow[i], 1 - d / reach);
            }
          }
        }
      }

      // Ripples from clicks.
      game.waves = game.waves.filter((wave) => {
        const radius = (now - wave.t0) / 55;
        if (radius > board.cols) return false;
        for (let y = 0; y < board.rows; y++) {
          for (let x = 0; x < board.cols; x++) {
            const d = Math.hypot(x + 0.5 - wave.x, y + 0.5 - wave.y);
            if (Math.abs(d - radius) < 0.9) {
              const i = y * board.cols + x;
              board.glow[i] = Math.max(board.glow[i], Math.max(0.25, 1 - radius / board.cols));
            }
          }
        }
        return true;
      });
      if (game.waves.length) busy = true;

      // Fire: each tick a burning cell may light a neighbour. It never burns out.
      if (game.mode === "incident" && now - game.lastTick > TICK_MS) {
        game.lastTick = now;
        const catching: number[] = [];
        let burning = 0;
        for (let i = 0; i < board.kind.length; i++) {
          if (board.wet[i] > 0) board.wet[i]--;
          if (board.fire[i] === 0) continue;
          burning++;
          if (board.fire[i] < 60000) board.fire[i]++;
          // Mostly it creeps to the next cell; now and then a spark jumps the gap to another letter.
          const roll = Math.random();
          const reach = roll < SPREAD ? 1 : roll < SPREAD + JUMP ? 3 : 0;
          if (reach > 0) {
            const x = (i % board.cols) + Math.floor(Math.random() * (reach * 2 + 1)) - reach;
            const y = Math.floor(i / board.cols) + Math.floor(Math.random() * (reach * 2 + 1)) - reach;
            if (x >= 0 && y >= 0 && x < board.cols && y < board.rows) {
              const n = y * board.cols + x;
              if (board.kind[n] === SOLID && board.fire[n] === 0 && board.wet[n] === 0) catching.push(n);
            }
          }
        }
        for (const n of catching) {
          if (board.fire[n] === 0) {
            board.fire[n] = 1;
            burning++;
          }
        }
        game.burning = burning;
        game.peak = Math.max(game.peak, burning);

        if (burning === 0) {
          finish("resolved");
        } else if (burning >= board.solidCount && !game.outage) {
          // The moment the last cell catches.
          game.outage = true;
          shakeSite(true);
        } else if (burning < board.solidCount * 0.8) {
          game.outage = false;
        }
      }
      if (game.mode === "incident") busy = true;

      // Glow fades.
      for (let i = 0; i < board.glow.length; i++) {
        if (board.glow[i] > 0.01) {
          board.glow[i] *= 0.9;
          busy = true;
        } else {
          board.glow[i] = 0;
        }
      }

      draw(now);
      if (l.visible && (busy || pointer.inside)) l.raf = requestAnimationFrame(frame);
    },
    [draw, finish]
  );

  const kick = useCallback(() => {
    const l = loop.current;
    if (!l.raf && l.visible) l.raf = requestAnimationFrame(frame);
  }, [frame]);

  /** Start an incident. `since` is set when one is being picked back up after a refresh. */
  const breakProd = useCallback(
    (since?: number) => {
      const { board } = game;
      game.mode = "incident";
      game.startedAt = since ?? Date.now();
      game.lastTick = performance.now();
      game.outage = false;
      game.incidents++;
      // A fresh deploy starts with a few sparks; a fire left burning has had time to spread.
      const elapsed = (Date.now() - game.startedAt) / 1000;
      const sparks =
        since === undefined
          ? Math.max(3, Math.round(board.cols / 18))
          : Math.round(board.solidCount * Math.min(0.85, 0.08 + elapsed / 60));
      game.burning = ignite(sparks);
      game.peak = game.burning;
      try {
        sessionStorage.setItem(INCIDENT_KEY, String(game.startedAt));
      } catch {
        // without storage the fire just won't survive a refresh
      }
      setMode("incident");
      setHud({ burning: game.burning, seconds: elapsed });
      shakeSite();
      kick();
    },
    [kick]
  );

  // Size the board to the space it has; two lines on narrow screens.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const resize = () => {
      const width = wrap.clientWidth;
      const lines = width < 640 ? ["SIDDARTH", "KUMAR"] : ["SIDDARTH KUMAR"];
      // Biggest whole-pixel cell that fits the name, then as many columns as the width allows.
      const cell = Math.max(3, Math.floor(width / naturalCols(lines)));
      const cols = Math.floor(width / cell);
      if (game.board.cols !== cols || game.cell !== cell) {
        const fraction = game.mode === "incident" ? game.burning / game.board.solidCount : 0;
        game.board = buildBoard(lines, cols);
        // A new board mid-incident carries the fire over, as much of it as there was.
        if (fraction > 0) game.burning = ignite(Math.max(3, Math.round(game.board.solidCount * fraction)));
      }
      game.cell = cell;
      const dpr = window.devicePixelRatio || 1;
      const w = game.board.cols * cell;
      const h = game.board.rows * cell;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      draw(performance.now());
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [draw]);

  // A fire left burning before a refresh is still burning after it.
  useEffect(() => {
    if (reducedMotion || game.mode === "incident") return;
    try {
      const since = parseFloat(sessionStorage.getItem(INCIDENT_KEY) ?? "");
      if (Number.isFinite(since)) breakProd(since);
    } catch {
      // no storage, nothing to pick up
    }
  }, [reducedMotion, breakProd]);

  // Run the loop only while the browser is actually rendering this part of the page.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const l = loop.current;

    const sync = () => {
      const visible = l.inView && !l.skipped;
      if (visible === l.visible) return;
      l.visible = visible;
      if (visible) {
        draw(performance.now());
        kick();
      } else if (l.raf) {
        cancelAnimationFrame(l.raf);
        l.raf = 0;
      }
    };

    // `content-visibility: auto` (set in CSS) reports when the browser stops rendering this
    // block; the observers cover browsers without it and the time before the first event.
    const onSkip = (e: Event) => {
      l.skipped = (e as Event & { skipped: boolean }).skipped;
      sync();
    };
    wrap.addEventListener("contentvisibilityautostatechange", onSkip);

    const near = new IntersectionObserver(
      ([entry]) => {
        l.inView = entry.isIntersecting;
        sync();
      },
      { rootMargin: "200px" }
    );
    near.observe(wrap);

    // Separately: is the board itself on screen? The alert bar offers a way down when it is not.
    const onScreen = new IntersectionObserver(([entry]) => setBoardInView(entry.isIntersecting), { threshold: 0.35 });
    if (canvasRef.current) onScreen.observe(canvasRef.current);

    return () => {
      wrap.removeEventListener("contentvisibilityautostatechange", onSkip);
      near.disconnect();
      onScreen.disconnect();
      l.inView = false;
      sync();
    };
  }, [draw, kick]);

  // While prod burns: keep the clock running, and say so in the tab title.
  useEffect(() => {
    if (mode !== "incident") return;
    const tick = () => setHud({ burning: game.burning, seconds: (Date.now() - game.startedAt) / 1000 });
    tick();
    const id = window.setInterval(tick, 250);
    const title = document.title;
    document.title = "PROD IS ON FIRE · " + title;
    return () => {
      window.clearInterval(id);
      document.title = title;
    };
  }, [mode]);

  // A cell twinkles now and then so the board never looks dead.
  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => {
      if (!loop.current.visible || game.mode !== "idle" || game.pointer.inside) return;
      const { board } = game;
      for (let tries = 0; tries < 12; tries++) {
        const i = Math.floor(Math.random() * board.kind.length);
        if (board.kind[i] === SOLID) {
          board.glow[i] = 1;
          kick();
          break;
        }
      }
    }, 700);
    return () => window.clearInterval(id);
  }, [reducedMotion, kick]);

  const toCell = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / game.cell, y: (e.clientY - rect.top) / game.cell };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const at = toCell(e);
    game.pointer.x = at.x;
    game.pointer.y = at.y;
    game.pointer.inside = true;
    kick();
  };

  const onPointerLeave = () => {
    game.pointer.inside = false;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    onPointerMove(e);
    if (game.mode !== "idle") return;
    const at = toCell(e);
    game.waves.push({ x: at.x, y: at.y, t0: performance.now() });
    kick();
  };

  const isFriday = new Date().getDay() === 5;
  const total = game.board.solidCount;
  const allDown = mode === "incident" && hud.burning >= total;
  const incidentLine = allDown
    ? "TOTAL OUTAGE · all " + total + " cells on fire · " + clock(hud.seconds) + " · it will not fix itself"
    : "INCIDENT · " + hud.burning + " cells on fire · " + clock(hud.seconds) + " · sweep the wrench over it";

  return (
    <div ref={wrapRef} className="footer-play">
      <div className="mx-auto mb-6 flex max-w-5xl flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <p className="label-mono mb-2 flex items-center gap-2 text-parchment/40">
            <span className={`h-1.5 w-1.5 rounded-full ${mode === "incident" ? "bg-burnt" : "bg-[#44aa99]"}`} />
            prod · siddarthkay.com
          </p>
          <p className="max-w-[40ch] font-serif text-xl italic leading-snug text-parchment/80">
            {mode === "incident" ? "You broke it. Now fix it." : "This footer is production. Try not to break it."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {mode === "incident" ? (
            <button type="button" onClick={() => finish("rollback")} className="btn-ghost">
              Roll back
            </button>
          ) : (
            <button type="button" onClick={() => breakProd()} className="btn-solid" disabled={reducedMotion}>
              Deploy on Friday
            </button>
          )}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Siddarth Kumar, set in pixels"
        className="mx-auto block"
        style={{
          cursor: mode === "incident" ? FIX_CURSOR : "crosshair",
          touchAction: mode === "incident" ? "none" : "pan-y",
        }}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerLeave={onPointerLeave}
        onPointerCancel={onPointerLeave}
      />

      <div className="mx-auto mt-5 flex max-w-5xl flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
        <p role="status" className={`font-mono text-[0.6875rem] tracking-wide ${mode === "incident" ? "text-burnt" : "text-parchment/55"}`}>
          {reducedMotion
            ? "Prod is quiet. Deploys are frozen while reduced motion is on."
            : mode === "incident"
              ? incidentLine
              : status}
        </p>
        <p className="font-mono text-[0.6875rem] tracking-wide text-parchment/30">
          {isFriday ? "it is actually Friday · " : ""}
          {game.incidents > 0 ? game.incidents + (game.incidents === 1 ? " incident" : " incidents") + " this visit · " : ""}
          {best !== null ? "best MTTR " + best.toFixed(1) + "s" : "no incidents on record"}
        </p>
      </div>

      {/* Site-wide alarm while prod burns. Portalled out so the page shake cannot move it. */}
      {mode === "incident" &&
        createPortal(
          <>
            <div className="incident-vignette" aria-hidden="true" />
            <Embers intensity={total ? hud.burning / total : 0} />
            <div className="incident-bar" role="alert">
              <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-4 px-6 md:px-8">
                <p className="flex min-w-0 items-center gap-3 font-mono text-[0.6875rem] uppercase tracking-widest">
                  <span className="incident-dot h-2 w-2 shrink-0 rounded-full bg-parchment" />
                  <span className="truncate">
                    <span className="font-medium">{allDown ? "Total outage" : "Sev 1 · Prod is on fire"}</span>
                    <span className="hidden opacity-80 sm:inline">
                      {" · "}
                      {hud.burning} cells · {clock(hud.seconds)}
                    </span>
                  </span>
                </p>
                <div className="flex shrink-0 items-center gap-4 font-mono text-[0.6875rem] uppercase tracking-widest">
                  {!boardInView && (
                    <button
                      type="button"
                      onClick={() => canvasRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
                      className="underline underline-offset-4 hover:no-underline"
                    >
                      Go fix it ↓
                    </button>
                  )}
                  <button type="button" onClick={() => finish("rollback")} className="underline underline-offset-4 hover:no-underline">
                    Roll back
                  </button>
                </div>
              </div>
            </div>
          </>,
          document.body
        )}
    </div>
  );
}

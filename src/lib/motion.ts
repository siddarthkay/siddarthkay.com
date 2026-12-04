export const ease = [0.2, 0, 0, 1] as const;

/** Long, soft deceleration for reveals and scripted scrolls. */
export const easeOutExpo = [0.16, 1, 0.3, 1] as const;

/** `visibility` for an element whose opacity is driven by a motion value: fully faded means gone. */
export const visibleWhenShown = (opacity: number) => (opacity <= 0.001 ? "hidden" : "visible");

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Map v from [a, b] to [0, 1], clamped. */
export const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Cubic ease-in-out for scrubbed values, where a spring would lag the scroll. */
export const smooth = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Deterministic PRNG so decorative layouts match between renders. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

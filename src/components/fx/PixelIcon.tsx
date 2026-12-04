/** Tiny bitmap icons, drawn as SVG rects so they stay crisp at any size. */
export const ICONS = {
  flame: [
    "...#...",
    ".#.##..",
    ".#####.",
    "###.###",
    "##...##",
    "##...##",
    ".#####.",
  ],
  bolt: [
    "....##.",
    "...##..",
    "..##...",
    ".#####.",
    "...##..",
    "..##...",
    ".##....",
  ],
  bot: [
    "...#...",
    ".#####.",
    ".#.#.#.",
    ".#####.",
    ".#...#.",
    ".#####.",
    "..#.#..",
  ],
  ship: [
    "...#...",
    "..###..",
    ".#####.",
    "...#...",
    "...#...",
    ".......",
    "#######",
  ],
  bell: [
    "...#...",
    "..###..",
    ".#####.",
    ".#####.",
    "#######",
    ".......",
    "...#...",
  ],
} as const;

export type IconName = keyof typeof ICONS;

interface PixelGlyphProps {
  name: IconName;
  /** Top-left corner and overall size, in the parent SVG's units. */
  x: number;
  y: number;
  size: number;
  fill: string;
}

/** For use inside an existing <svg>. */
export function PixelGlyph({ name, x, y, size, fill }: PixelGlyphProps) {
  const rows = ICONS[name];
  const cell = size / rows.length;
  return (
    <g fill={fill} shapeRendering="crispEdges">
      {rows.flatMap((row, r) =>
        [...row].map((ch, c) =>
          ch === "#" ? <rect key={r + "-" + c} x={x + c * cell} y={y + r * cell} width={cell} height={cell} /> : null
        )
      )}
    </g>
  );
}

/** Standalone icon for HTML contexts. Inherits `currentColor`. */
export default function PixelIcon({ name, size = 14, className = "" }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 7 7" className={className} aria-hidden="true">
      <PixelGlyph name={name} x={0} y={0} size={7} fill="currentColor" />
    </svg>
  );
}

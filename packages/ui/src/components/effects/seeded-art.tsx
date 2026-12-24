import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type SVGAttributes,
  useId,
} from "react";
import { cobalt, coral, sun } from "../../lib/glow.js";
import { hash, seedOf, spread } from "../../lib/seeded-random.js";

/**
 * No "use client": a server draws it, and a page carries none of this code. The drawings are a promise:
 * whoever has a seed has its picture, so a change to one breaks people's covers. Give the new one a name
 * of its own. Whole-number maths and a table of directions, no sines, for the reason in seeded-random.
 */

export interface SeededArtOwnProps {
  /** What the picture is made from, such as a title or an id. The same seed always gives the same picture. */
  seed: string | number;
  /** What is drawn. Default `"quilt"`. */
  variant?:
    | "quilt"
    | "facets"
    | "bands"
    | "rings"
    | "maze"
    | "hills"
    | "confetti"
    | "blobs"
    | undefined;
  /** Its shape: 1 by 1, 16 by 9 or 3 by 4. A width and a height from classes win. Default `"wide"`. */
  ratio?: "square" | "wide" | "tall" | undefined;
  /** Which of the theme's colours it takes: the lights, the charts' five, or shades of one. Default `"glow"`. */
  tone?: "glow" | "chart" | "primary" | "neutral" | undefined;
  /** Your own colours in place of the tone's. The seed picks up to three. One alone gives its shades. */
  colors?: readonly string[] | undefined;
  /** `"low"` draws a few large shapes, for 40 px and less. Default `"high"`. */
  detail?: "high" | "low" | undefined;
  /** What a screen reader says. Without it the picture is decoration. */
  label?: string | undefined;
  /** One to three letters on a disc in the middle, for an avatar. Screen readers get `label`, not these. */
  initials?: string | undefined;
}

export type SeededArtProps = SeededArtOwnProps &
  Omit<
    ComponentPropsWithoutRef<"svg">,
    keyof SeededArtOwnProps | "children" | "viewBox" | "preserveAspectRatio"
  >;

/** Every drawing is this high, in its own units. */
const H = 160;
/** Whole columns of 40, or of 80 with few shapes. The box cuts off the rest: under 2% of a wide one. */
const widths = {
  high: { square: 160, wide: 280, tall: 120 },
  low: { square: 160, wide: 320, tall: 160 },
} as const;
const aspects = { square: "aspect-square", wide: "aspect-video", tall: "aspect-3/4" } as const;

const card = "var(--card, white)";
const ink = "var(--foreground, oklch(0.18 0.02 265))";
const mix = (color: string, percent: number, into: string) =>
  `color-mix(in oklab, ${color} ${percent}%, ${into})`;

const tones: Record<NonNullable<SeededArtOwnProps["tone"]>, readonly string[]> = {
  glow: [cobalt, coral, sun],
  // The fallbacks are light mode's, for a theme without charts.
  chart: [
    "var(--chart-1, oklch(0.5 0.22 265))",
    "var(--chart-2, oklch(0.59 0.17 38))",
    "var(--chart-3, oklch(0.65 0.13 82))",
    "var(--chart-4, oklch(0.6 0.09 195))",
    "var(--chart-5, oklch(0.42 0.14 330))",
  ],
  primary: ["var(--primary, oklch(0.5 0.22 265))"],
  neutral: [mix(ink, 52, card)],
};

/** A number of this seed's own, from 0 up to but not including 1: number `i` of one `kind`. */
type Roll = (i: number, kind: number) => number;

/**
 * Five colours, the ground first, no two alike: shades of one, and one or two others beside it, for all
 * at full strength are a toy box. They are made with the card's and the text's colour, so that what is
 * faint in light mode is faint in dark mode too.
 */
function paletteOf(bases: readonly string[], roll: Roll): readonly string[] {
  const left = [...new Set(bases)];
  const [first = card, second, third] = [0, 1, 2].map(
    (i) => left.splice(Math.floor(roll(i, 0) * left.length), 1)[0],
  );
  const pale = mix(first, 16, card);
  const soft = mix(first, 56, card);
  const deep = mix(first, 24, ink);
  const other = second ?? mix(first, 78, card);
  const last = mix(third ?? other, second ? 50 : 34, card);
  return [
    [pale, first, soft, other, last],
    [first, deep, pale, other, soft],
    [deep, first, soft, other, pale],
    [soft, first, pale, other, deep],
  ][Math.floor(roll(3, 0) * 4)] as string[];
}

type Shape = Pick<
  SVGAttributes<SVGPathElement>,
  "d" | "fill" | "stroke" | "strokeWidth" | "strokeLinecap" | "vectorEffect" | "fillOpacity"
>;

interface Canvas {
  w: number;
  low: boolean;
  /** The side of a square of the grid. */
  cell: number;
  seed: number;
  roll: Roll;
  /** One of the colours 1 to 5, other than those in `taken`. The ground is 1. */
  other: (taken: readonly (number | undefined)[], i: number, kind: number) => number;
}

const color = (i: number) => `var(--glowyx-seeded-art-${i})`;
const n = (value: number) => Number(value.toFixed(1));

/** Paths by colour: one element for all that share one keeps the markup small. */
function sheet() {
  const paths = new Map<number, string>();
  return {
    add: (i: number, d: string) => paths.set(i, (paths.get(i) ?? "") + d),
    shapes: (look: (paint: string) => Shape = (fill) => ({ fill })): Shape[] =>
      [...paths].map(([i, d]) => ({ ...look(color(i)), d })),
  };
}

/** With a line of its own colour, which closes the seam to its neighbour: one pixel at every size. */
const closed = (fill: string): Shape => ({
  fill,
  stroke: fill,
  vectorEffect: "non-scaling-stroke",
});
const lines = (strokeWidth: number) => (stroke: string) => ({ fill: "none", stroke, strokeWidth });

const oval = (x: number, y: number, rx: number, ry = rx, turn = 0, dx = 1, dy = 0) => {
  const [ox, oy] = [n(rx * dx), n(rx * dy)];
  const arc = `a${n(rx)} ${n(ry)} ${turn} 1 0`;
  return `M${n(x - ox)} ${n(y - oy)}${arc} ${2 * ox} ${2 * oy}${arc} ${-2 * ox} ${-2 * oy}z`;
};

const lean = Math.SQRT1_2;
/** Eight directions, 45 degrees apart. */
const ways: readonly (readonly [number, number])[] = [
  [1, 0],
  [lean, lean],
  [0, 1],
  [-lean, lean],
  [-1, 0],
  [-lean, -lean],
  [0, -1],
  [lean, -lean],
];

/** Calls `draw` for each square of the grid, column by column. `i` is its number, `color` one its neighbours don't have. */
function eachCell(
  { w, cell, other }: Canvas,
  draw: (x: number, y: number, i: number, color: number) => void,
  ground?: number,
) {
  const taken: number[] = [];
  for (let x = 0; x < w; x += cell) {
    for (let y = 0; y < H; y += cell) {
      const i = (x / cell) * 8 + y / cell;
      const own = other([ground, taken[i - 8], y ? taken[i - 1] : undefined], i, 1);
      taken[i] = own;
      draw(x, y, i, own);
    }
  }
}

const drawings: Record<
  NonNullable<SeededArtOwnProps["variant"]>,
  (canvas: Canvas) => readonly Shape[]
> = {
  /** Squares, most of them with a quarter of a disc. */
  quilt: (canvas) => {
    const { cell: s, roll, other } = canvas;
    const squares = sheet();
    const motifs = sheet();
    const h = s / 2;
    const quarter = `a${s} ${s} 0 0 1`;
    const quarters = [
      [0, 0, `h${s}${quarter}-${s} ${s}z`],
      [s, 0, `v${s}${quarter}-${s}-${s}z`],
      [s, s, `h-${s}${quarter} ${s}-${s}z`],
      [0, s, `v-${s}${quarter} ${s} ${s}z`],
    ] as const;
    const others = [
      [0, 0, `${quarter} ${s} ${s}${quarter}-${s}-${s}z`],
      [s, 0, `${quarter}-${s} ${s}${quarter} ${s}-${s}z`],
      [0, 0, `h${s}a${h} ${h} 0 0 1-${s} 0z`],
      [0, s, `a${h} ${h} 0 0 1 ${s} 0z`],
    ] as const;
    eachCell(canvas, (x, y, i, own) => {
      squares.add(own, `M${x} ${y}h${s}v${s}h-${s}z`);
      const [dx, dy, d] = (roll(i, 3) < 0.62 ? quarters : others)[
        Math.floor(roll(i, 4) * 4)
      ] as (typeof quarters)[number];
      motifs.add(other([own], i, 2), `M${x + dx} ${y + dy}${d}`);
    });
    return [...squares.shapes(closed), ...motifs.shapes(closed)];
  },

  /** Folded paper: four-cornered fields, each with a crease from corner to corner. */
  facets: ({ w, low, roll, other }) => {
    const rows = low ? 2 : 3;
    const columns = Math.round((w * rows) / H);
    const place = (at: number, count: number, length: number, stray: number) =>
      n(((at + (at > 0 && at < count ? (stray - 0.5) * 0.62 : 0)) * length) / count);
    const corner = (column: number, row: number) => {
      const i = column * 8 + row;
      return `${place(column, columns, w, roll(i, 5))} ${place(row, rows, H, roll(i, 6))}`;
    };
    const fields = sheet();
    const [dark, light] = [[] as string[], [] as string[]];
    const taken: number[] = [];
    for (let column = 0; column < columns; column++) {
      for (let row = 0; row < rows; row++) {
        const i = column * 8 + row;
        const own = other([taken[i - 8], row ? taken[i - 1] : undefined], i, 1);
        taken[i] = own;
        const [a, b, c, d] = [
          corner(column, row),
          corner(column + 1, row),
          corner(column + 1, row + 1),
          corner(column, row + 1),
        ];
        fields.add(own, `M${a}L${b} ${c} ${d}z`);
        const rising = roll(i, 2) < 0.5;
        dark.push(rising ? `M${b}L${c} ${d}z` : `M${a}L${c} ${d}z`);
        if (roll(i, 3) < 0.5) light.push(rising ? `M${a}L${b} ${d}z` : `M${a}L${b} ${c}z`);
      }
    }
    return [
      ...fields.shapes(closed),
      { d: dark.join(""), fill: "black", fillOpacity: 0.14 },
      { d: light.join(""), fill: "white", fillOpacity: 0.16 },
    ];
  },

  /** An evening sky in stripes, with a sun behind one of them. */
  bands: ({ w, low, roll, other }) => {
    const count = low ? 3 : 7;
    const heights = Array.from({ length: count + 1 }, (_, i) => 0.45 + roll(i, 1) * 1.1);
    const all = heights.reduce((sum, height) => sum + height, 0);
    const sunAt = low ? 1 : 1 + Math.floor(roll(0, 2) * 2);
    const shapes: Shape[] = [];
    // The sun stands before all stripes above it, and differs from each.
    const seen = [1];
    let y = 0;
    for (let i = 0; i < count; i++) {
      y += ((heights[i] as number) / all) * H;
      if (i === sunAt) {
        const radius = 24 + roll(0, 3) * 16;
        const disc = other(seen, 0, 4);
        shapes.push({
          fill: color(disc),
          d: oval((0.2 + roll(0, 5) * 0.6) * w, y - radius * 0.35, low ? radius * 1.3 : radius),
        });
        seen.push(disc);
      }
      const own = other(seen.slice(-2), i, 6);
      seen.push(own);
      const tilt = (kind: number) => n(y + (roll(i, kind) - 0.5) * 16);
      shapes.push({
        fill: color(own),
        d: `M0 ${tilt(7)}Q${w / 2} ${tilt(8)} ${w} ${tilt(9)}V${H}H0z`,
      });
    }
    return shapes;
  },

  /** Cut wood: rings that aren't quite round, and wander as they grow. */
  rings: ({ w, low, roll, other }) => {
    const count = low ? 4 : 11;
    const [dx, dy] = ways[Math.floor(roll(0, 1) * 4)] as readonly [number, number];
    const turn = [0, 45, 90, 135][Math.floor(roll(0, 1) * 4)] as number;
    const flat = 0.8 + roll(0, 2) * 0.12;
    const scale = (w + H) / (low ? 130 : 400);
    let [x, y] = [(0.25 + roll(0, 3) * 0.5) * w, (0.3 + roll(0, 4) * 0.4) * H];
    let radius = 0;
    let last = 0;
    const shapes: Shape[] = [];
    for (let i = 0; i < count; i++) {
      radius += (6 + roll(i, 5) * 15) * scale;
      x += (roll(i, 6) - 0.5) * 5;
      y += (roll(i, 7) - 0.5) * 5;
      // The outermost, which is drawn first, has to differ from the ground.
      last = other([last, i === count - 1 ? 1 : 0], i, 8);
      shapes.unshift({ fill: color(last), d: oval(x, y, radius, radius * flat, turn, dx, dy) });
    }
    return shapes;
  },

  /** Two quarter circles in each square, which join into one winding path. */
  maze: (canvas) => {
    const { cell: s, roll, other } = canvas;
    const h = s / 2;
    const path = other([1], 0, 2);
    const accent = other([1, path], 0, 3);
    const [wide, thin] = [[] as string[], [] as string[]];
    eachCell(canvas, (x, y, i) => {
      const arc = `a${h} ${h} 0 0`;
      const both =
        roll(i, 4) < 0.5
          ? [`M${x + h} ${y}${arc} 1-${h} ${h}`, `M${x + s} ${y + h}${arc} 0-${h} ${h}`]
          : [`M${x + h} ${y}${arc} 0 ${h} ${h}`, `M${x} ${y + h}${arc} 1 ${h} ${h}`];
      wide.push(...both);
      thin.push(...both.filter((_, half) => roll(i, 5 + half) < 0.4));
    });
    return [
      { ...lines(s * 0.4)(color(path)), d: wide.join("") },
      { ...lines(s * 0.12)(color(accent)), d: thin.join("") },
    ];
  },

  /** Ridges one behind the other, and a sun. */
  hills: ({ w, low, roll, other }) => {
    const count = low ? 2 : 5;
    const disc = other([1], 0, 1);
    const radius = (low ? 26 : 15) + roll(0, 2) * 11;
    const shapes: Shape[] = [
      {
        fill: color(disc),
        d: oval((0.18 + roll(0, 3) * 0.64) * w, 34 + roll(0, 4) * 16 + (low ? 10 : 0), radius),
      },
    ];
    const seen = [1, disc];
    const step = w / 4;
    for (let i = 0; i < count; i++) {
      // The upper ridges stand against the sky, and may not have its colour.
      const own = other([...seen.slice(-2), i < 3 ? 1 : 0], i, 5);
      seen.push(own);
      const height = (at: number) =>
        n(68 + (i * 86) / count + (roll(i * 8 + at, 6) - 0.5) * (low ? 40 : 34));
      let d = `M0 ${height(0)}`;
      for (let at = 0; at < 4; at++) {
        const middle = n((at + 0.5) * step);
        d += `C${middle} ${height(at)} ${middle} ${height(at + 1)} ${n((at + 1) * step)} ${height(at + 1)}`;
      }
      shapes.push({ fill: color(own), d: `${d}V${H}H0z` });
    }
    return shapes;
  },

  /** Small signs, one in each square of the grid, a little out of line. */
  confetti: (canvas) => {
    const { cell: s, roll } = canvas;
    const solid = sheet();
    const drawn = sheet();
    eachCell(
      canvas,
      (left, top, i, own) => {
        const x = left + s * (0.5 + (roll(i, 2) - 0.5) * 0.42);
        const y = top + s * (0.5 + (roll(i, 3) - 0.5) * 0.42);
        const [dx, dy] = ways[Math.floor(roll(i, 4) * 8)] as readonly [number, number];
        const at = (along: number, across: number) =>
          `${n(x + (dx * along - dy * across) * s)} ${n(y + (dy * along + dx * across) * s)}`;
        const kind = Math.floor(roll(i, 5) * 5);
        if (kind === 0) solid.add(own, oval(x, y, s * (0.13 + roll(i, 6) * 0.09)));
        else if (kind === 1)
          solid.add(own, `M${at(0.24, 0)}L${at(-0.15, 0.22)} ${at(-0.15, -0.22)}z`);
        else if (kind === 2)
          solid.add(own, `M${at(0, 0.24)}A${n(s * 0.24)} ${n(s * 0.24)} 0 0 0 ${at(0, -0.24)}z`);
        else if (kind === 3) drawn.add(own, `M${at(-0.22, 0)}L${at(0.22, 0)}`);
        else drawn.add(own, `M${at(-0.24, 0)}Q${at(-0.12, 0.24)} ${at(0, 0)}T${at(0.24, 0)}`);
      },
      1,
    );
    return [
      ...solid.shapes(),
      ...drawn.shapes((stroke) => ({ ...lines(s * 0.13)(stroke), strokeLinecap: "round" })),
    ];
  },

  /** A few soft shapes, each with a smaller one inside, and some drops between them. */
  blobs: ({ w, low, seed, roll, other }) => {
    const shapes: Shape[] = [];
    const scale = Math.sqrt((w * H) / 40000);
    // They can touch, so no two have one colour.
    const taken = [1];
    for (let i = 0; i < (low ? 2 : 4); i++) {
      const [u, v] = spread(i, seed);
      const radius = (low ? 62 : 44 + roll(i, 1) * 22) * scale;
      const corners = ways.map(([dx, dy], at) => {
        const reach = radius * (0.72 + roll(i * 8 + at, 2) * 0.5);
        return [dx * reach, dy * reach] as const;
      });
      const blob = (size: number) => {
        const at = (x: number, y: number) => `${n(u * w + x * size)} ${n(v * H + y * size)}`;
        const half = (k: number) => {
          const [a, b] = [corners[k % 8], corners[(k + 1) % 8]] as [
            readonly [number, number],
            readonly [number, number],
          ];
          return at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        };
        return `M${half(7)}${corners.map(([x, y], k) => `Q${at(x, y)} ${half(k)}`).join("")}z`;
      };
      const outer = other(taken, i, 3);
      taken.push(outer);
      shapes.push(
        { fill: color(outer), d: blob(1) },
        { fill: color(other([outer], i, 4)), d: blob(0.5) },
      );
    }
    const drops = sheet();
    for (let i = 4; i < (low ? 0 : 10); i++) {
      const [u, v] = spread(i, seed);
      drops.add(other([1], i, 5), oval(u * w, v * H, 3 + roll(i, 6) * 5));
    }
    return [...shapes, ...drops.shapes()];
  },
};

/** The page's own colours in forced colours: thin lines on a plain ground in a frame, without the shading. */
const forced = [
  "forced-colors:outline-1 forced-colors:-outline-offset-1",
  "forced-colors:[&_path]:stroke-[CanvasText] forced-colors:[&_path]:[stroke-width:1px] forced-colors:[&_path]:[vector-effect:non-scaling-stroke]",
  "forced-colors:[&_path:not([fill=none])]:fill-[Canvas]",
  "forced-colors:[&_path[fill-opacity]]:hidden",
].join(" ");

/**
 * A small picture made from a name, for a cover or an avatar that has none. The same seed gives the same
 * picture everywhere and in every version.
 */
export const SeededArt = forwardRef<SVGSVGElement, SeededArtProps>(function SeededArt(
  {
    seed,
    variant = "quilt",
    ratio = "wide",
    tone = "glow",
    colors,
    detail = "high",
    label,
    initials,
    className,
    style,
    ...props
  },
  ref,
) {
  // Two pictures can't share a gradient: it goes when the one that holds it is hidden.
  // React's own ids hold signs that url() would need escaped.
  const light = `glowyx-seeded-art-${useId().replace(/[^\w-]/g, "")}`;
  const number = seedOf(String(seed));
  const roll: Roll = (i, kind) => hash(i * 16 + kind, number);
  const palette = paletteOf(colors?.length ? colors : tones[tone], roll);
  const low = detail === "low";
  const w = widths[detail][ratio];
  const shapes = drawings[variant]({
    w,
    low,
    cell: low ? 80 : 40,
    seed: number,
    roll,
    other: (taken, i, kind) => {
      const free = [1, 2, 3, 4, 5].filter((one) => !taken.includes(one));
      return free[Math.floor(roll(i, kind) * free.length)] as number;
    },
  });
  const words = initials?.trim() ?? "";
  // Accents and the sign that keeps two Arabic letters apart take no room.
  const letters = Array.from(words.replace(/[\p{M}\u200c]/gu, "")).length;
  const disc = low ? 58 : 52;

  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: named or hidden in the spread below; a title would show as a tooltip
    <svg
      ref={ref}
      data-glowyx-seeded-art=""
      data-variant={variant}
      viewBox={`0 0 ${w} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      {...props}
      className={cn(
        "glowyx block h-auto w-full overflow-hidden",
        aspects[ratio],
        forced,
        className,
      )}
      style={
        {
          ...Object.fromEntries(palette.map((one, i) => [`--glowyx-seeded-art-${i + 1}`, one])),
          ...style,
        } as CSSProperties
      }
    >
      <linearGradient id={light} x2="1" y2="1">
        <stop stopColor="white" stopOpacity="0.24" />
        <stop offset="0.5" stopColor="white" stopOpacity="0" />
        <stop offset="1" stopOpacity="0.14" />
      </linearGradient>
      <path fill={color(1)} d={`M0 0h${w}v${H}H0z`} />
      {shapes.map((shape, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the drawing has no other names, and no state
        <path key={i} {...shape} />
      ))}
      <rect
        width={w}
        height={H}
        fill={`url(#${light})`}
        className="glowyx origin-center rtl:-scale-x-100 forced-colors:hidden"
      />
      {letters > 0 && (
        <>
          {/* 85% of the page over the strongest colour still leaves the letters more than 10:1. */}
          <circle
            cx={w / 2}
            cy={H / 2}
            r={disc}
            fill="var(--background, white)"
            fillOpacity="0.85"
            className="glowyx forced-colors:fill-[Canvas] forced-colors:[fill-opacity:1]"
          />
          <text
            x={w / 2}
            y={H / 2}
            dy="0.35em"
            textAnchor="middle"
            fontSize={Math.round(letters > 2 ? (disc * 1.6) / letters : disc * 0.82)}
            fontWeight="600"
            fill={ink}
            className="glowyx forced-colors:fill-[CanvasText]"
          >
            {words}
          </text>
        </>
      )}
    </svg>
  );
});

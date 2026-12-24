import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { seedOf } from "../../lib/seeded-random.js";

/**
 * Marks and names of firms that don't exist. The logo of a real one in a template says that it is a
 * customer, and is a trademark besides. No "use client": a server draws them.
 */

type Size = "sm" | "md" | "lg";
type Tone = "current" | "muted" | "color";
type Typeface = "sans" | "serif" | "mono" | "wide";

interface MarkDrawing {
  main: string;
  /** Stands apart from the rest, and has a colour of its own in the tone `color`. */
  accent?: string | undefined;
  /** Makes a full square and a slim shape look equally large in a row. */
  scale: number;
}

const dot = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/*
 * On a grid of 24, made of circles, bars, arcs and corners only. Each was compared with the marks
 * people know, and these forms were kept out because somebody has them: two overlapping circles, rings
 * in a row, rings around a point, three slanted bars, four squares, three diamonds, arcs in a disc,
 * three discs in a triangle, a plain triangle, two chevrons, a cross of rounded bars, and letters.
 * Whoever changes one compares it again.
 */
const drawings: readonly [MarkDrawing, ...MarkDrawing[]] = [
  // Two quarters of a disc, corner to corner, and a ball between them.
  {
    main: "M2 12A10 10 0 0 1 12 2v10zM22 12a10 10 0 0 1-10 10V12z",
    accent: dot(17.5, 6.5, 4),
    scale: 1,
  },
  // An arch on its threshold.
  { main: "M2 14a10 10 0 0 1 20 0h-6a4 4 0 0 0-8 0z", accent: "M2 16.5h20V21H2z", scale: 0.98 },
  // Three bars, the middle one raised.
  {
    main: "M2 10.5a2.5 2.5 0 0 1 5 0v9a2.5 2.5 0 0 1-5 0zM17 10.5a2.5 2.5 0 0 1 5 0v9a2.5 2.5 0 0 1-5 0z",
    accent: "M9.5 4.5a2.5 2.5 0 0 1 5 0v9a2.5 2.5 0 0 1-5 0z",
    scale: 0.96,
  },
  // A sheet with a round bite, and what was bitten off.
  {
    main: "M4 2h16a2 2 0 0 1 2 2v8a10 10 0 0 0-10 10H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z",
    accent: dot(18.5, 18.5, 3.5),
    scale: 0.92,
  },
  // Two halves of a disc that slid past each other.
  {
    main: "M1.5 11.25a7.5 7.5 0 0 1 15 0z",
    accent: "M7.5 12.75h15a7.5 7.5 0 0 1-15 0z",
    scale: 1.04,
  },
  // Two corners around a block.
  { main: "M2 2h14v5H7v9H2zM22 22H8v-5h9V8h5z", accent: "M9.5 9.5h5v5h-5z", scale: 0.92 },
  // A wave under a low sun.
  {
    main: "M1 13c4-5 7-5 11 0s7 5 11 0v5.5c-4 5-7 5-11 0s-7-5-11 0z",
    accent: dot(17, 6, 3.75),
    scale: 1,
  },
  // Two leaves on a stem.
  {
    main: "M11 14C11 7.5 7.5 3 1.5 3c0 6.5 3.5 11 9.5 11zM9.75 14h3.5v8h-3.5z",
    accent: "M13.25 16.5c0-5.5 3.5-9 9.25-9 0 5.5-3.5 9-9.25 9z",
    scale: 1.02,
  },
  // A box with six sides and a slit.
  { main: "M12 1.25 21.5 6.7v10.6L13.5 21.9V12h-3v9.9l-8-4.6V6.7z", scale: 1 },
  // Steps.
  { main: "M2 15.5h6V22H2zM9 9h6v13H9z", accent: "M16 2h6v20h-6z", scale: 0.94 },
  // A sun going down behind lines.
  {
    main: "M2 11a10 10 0 0 1 20 0z",
    accent:
      "M2.11 13.5h19.78a10 10 0 0 1-.96 3H3.07a10 10 0 0 1-.96-3zM4.86 19h14.28a10 10 0 0 1-2.78 2H7.64a10 10 0 0 1-2.78-2z",
    scale: 1,
  },
  // Two wedges, point to point, and two balls in the gaps.
  {
    main: "M2 2.5 11.25 12 2 21.5zM22 2.5 12.75 12 22 21.5z",
    accent: `${dot(12, 4.75, 2.75)}${dot(12, 19.25, 2.75)}`,
    scale: 0.96,
  },
  // A ring that is open for a ball.
  {
    main: "M12 2a10 10 0 1 0 10 10h-4.5A5.5 5.5 0 1 1 12 6.5z",
    accent: dot(18.25, 5.75, 3.5),
    scale: 1,
  },
  // A roof over a stone.
  { main: "M12 2 23 13v6.5L12 8.5 1 19.5V13z", accent: "m12 12.5 5 5-5 5-5-5z", scale: 0.98 },
  // Six balls, piled into a corner.
  {
    main: [dot(5, 5, 3), dot(5, 12, 3), dot(5, 19, 3), dot(12, 12, 3), dot(12, 19, 3)].join(""),
    accent: dot(19, 19, 3),
    scale: 1.02,
  },
  // A tall window with a round pane.
  { main: `M4 22V10a8 8 0 0 1 16 0v12z${dot(12, 10.25, 3.75)}`, scale: 0.98 },
];

/** One firm that doesn't exist. */
export interface SampleLogoData {
  /** The number of its mark, from 1. */
  mark: number;
  name: string;
  /** Whether it stands for a customer, or for a program that something connects to. */
  kind: "company" | "tool";
  typeface: Typeface;
}

/**
 * Sixteen firms, the same in every template. In December 2026 none of the names was found on the web,
 * as a .com address, on npm or on GitHub. Whoever adds one looks there first.
 */
export const sampleLogos: readonly SampleLogoData[] = [
  { mark: 1, name: "Osterfen", kind: "company", typeface: "sans" },
  { mark: 2, name: "Pellingrove", kind: "company", typeface: "serif" },
  { mark: 3, name: "Kelpworth", kind: "company", typeface: "wide" },
  { mark: 4, name: "Rowlantern", kind: "tool", typeface: "mono" },
  { mark: 5, name: "Tolverby", kind: "company", typeface: "sans" },
  { mark: 6, name: "Wexmantle", kind: "company", typeface: "serif" },
  { mark: 7, name: "Ardenquay", kind: "company", typeface: "wide" },
  { mark: 8, name: "Plumbwren", kind: "tool", typeface: "sans" },
  { mark: 9, name: "Taskmoth", kind: "tool", typeface: "mono" },
  { mark: 10, name: "Pennarrow", kind: "company", typeface: "wide" },
  { mark: 11, name: "Saltharrow", kind: "company", typeface: "serif" },
  { mark: 12, name: "Loomferry", kind: "tool", typeface: "sans" },
  { mark: 13, name: "Querncast", kind: "tool", typeface: "mono" },
  { mark: 14, name: "Tarnwicket", kind: "company", typeface: "serif" },
  { mark: 15, name: "Hobbincroft", kind: "company", typeface: "sans" },
  { mark: 16, name: "Holmquay", kind: "company", typeface: "wide" },
];

interface SharedProps {
  /** Which of the sixteen marks, from 1. */
  mark?: number | undefined;
  /** Picks a mark from a text, always the same one for the same text. `mark` goes before it. */
  seed?: string | undefined;
  /** The mark's height: `sm` 20px, `md` 28px, `lg` 40px, all of which grow with the text. Default `"md"`. */
  size?: Size | undefined;
  /**
   * `"current"` takes the colour of the text around it, `"muted"` the quiet grey, and `"color"` paints
   * the mark in the theme's lights. Default `"current"`.
   */
  tone?: Tone | undefined;
}

export interface SampleMarkOwnProps extends SharedProps {
  /** The mark's name, for one that stands alone. Without it, screen readers pass over the mark. */
  label?: string | undefined;
}

export type SampleMarkProps = SampleMarkOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

export interface SampleLogoOwnProps extends SharedProps {
  /** The firm's name. Without a `mark` or a `seed` it also picks the mark. */
  name: string;
  /** The name beside the mark, below it, or alone. Default `"inline"`. */
  layout?: "inline" | "stacked" | "word" | undefined;
  /** How the name is set, so that a row looks like different firms. Default `"sans"`. */
  typeface?: Typeface | undefined;
}

export type SampleLogoProps = SampleLogoOwnProps &
  Omit<ComponentPropsWithoutRef<"span">, "children">;

const markSizes: Record<Size, string> = { sm: "size-5", md: "size-7", lg: "size-10" };

/** Written out, as Tailwind only finds whole classes. The yellow light is too pale for a main part. */
const lights = {
  one: "fill-[var(--glow-1,oklch(0.58_0.22_265))] forced-colors:fill-current",
  two: "fill-[var(--glow-2,oklch(0.7_0.19_30))] forced-colors:fill-current",
  three: "fill-[var(--glow-3,oklch(0.87_0.16_95))] forced-colors:fill-current",
};
const pairs = [
  [lights.one, lights.two],
  [lights.two, lights.three],
  [lights.one, lights.three],
  [lights.two, lights.one],
] as const;

/** The mark's place in the list. A number that isn't in it gives the first. */
function placeOf(mark: number | undefined, seed: string | undefined): number {
  if (mark === undefined && seed !== undefined) return seedOf(seed) % drawings.length;
  return mark !== undefined && drawings[mark - 1] ? mark - 1 : 0;
}

/** The mark of a firm that doesn't exist. */
export const SampleMark = forwardRef<SVGSVGElement, SampleMarkProps>(function SampleMark(
  { mark, seed, size = "md", tone = "current", label, className, ...props },
  ref,
) {
  const place = placeOf(mark, seed);
  const { main, accent, scale } = drawings[place] ?? drawings[0];
  const [mainLight, accentLight] = pairs[place % pairs.length] ?? pairs[0];
  const colored = tone === "color";
  const side = 24 / scale;
  const start = 12 - side / 2;
  const box = [start, start, side, side].map((value) => Number(value.toFixed(2))).join(" ");
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: hidden from screen readers unless it has a label.
    <svg
      ref={ref}
      data-slot="sample-mark"
      viewBox={box}
      fill="currentColor"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={cn(
        "shrink-0 overflow-visible",
        markSizes[size],
        tone === "muted" && "text-muted-foreground",
        className,
      )}
      {...props}
    >
      <path
        data-slot="sample-mark-main"
        d={main}
        fillRule="evenodd"
        className={colored ? mainLight : undefined}
      />
      {accent && (
        <path
          data-slot="sample-mark-accent"
          d={accent}
          className={colored ? accentLight : undefined}
        />
      )}
    </svg>
  );
});

const wordSizes: Record<Size, string> = { sm: "text-base", md: "text-xl", lg: "text-3xl" };
const stackedSizes: Record<Size, string> = { sm: "text-xs", md: "text-sm", lg: "text-lg" };
const gaps: Record<Size, string> = { sm: "gap-1.5", md: "gap-2", lg: "gap-3" };

/** Each is set a little smaller or larger, so that all four look equally high. */
const typefaces: Record<Typeface, string> = {
  sans: "font-semibold tracking-tight",
  serif: "font-medium font-serif text-[1.06em]",
  mono: "font-medium font-mono text-[0.92em] tracking-tight",
  wide: "font-bold text-[0.76em] uppercase tracking-[0.16em]",
};

/** The mark and the name of a firm that doesn't exist. The name is text, and shortens in a narrow place. */
export const SampleLogo = forwardRef<HTMLSpanElement, SampleLogoProps>(function SampleLogo(
  {
    name,
    mark,
    seed = name,
    size = "md",
    tone = "current",
    layout = "inline",
    typeface = "sans",
    className,
    ...props
  },
  ref,
) {
  const stacked = layout === "stacked";
  return (
    <span
      ref={ref}
      data-slot="sample-logo"
      className={cn(
        "inline-flex min-w-0 max-w-full items-center align-middle",
        stacked ? ["flex-col gap-1.5", stackedSizes[size]] : [gaps[size], wordSizes[size]],
        tone === "muted" && "text-muted-foreground",
        className,
      )}
      {...props}
    >
      {layout !== "word" && (
        <SampleMark
          mark={mark}
          seed={seed}
          size={size}
          tone={tone === "color" ? tone : "current"}
        />
      )}
      <span
        data-slot="sample-logo-name"
        // Or a long name would lose its beginning, and not its end, on a page from right to left.
        dir="auto"
        // The line's height comes last: `cn` drops one that stands before a font size.
        className={cn("block min-w-0 max-w-full truncate", typefaces[typeface], "leading-normal")}
      >
        {name}
      </span>
    </span>
  );
});

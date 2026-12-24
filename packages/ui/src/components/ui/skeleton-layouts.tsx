import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  version,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { cardClasses } from "../../lib/card-classes.js";

/** What the shapes do while people wait. */
export type SkeletonAnimation = "pulse" | "shimmer" | "none";

interface AnimationProps {
  /**
   * What the shapes do while people wait: `"pulse"` fades them, `"shimmer"` sends one band of light
   * through the whole group. With reduced motion both hold still. Default `"pulse"`.
   */
  animation?: SkeletonAnimation | undefined;
}

// None of & < > and the quotes may stand in these texts: React 18 escapes them in a style element.

/*
 * The shimmer is a mask on the group, not a light on each bar: what is behind the shapes comes through
 * in one soft band. So it is right on every surface, and all bars share it. `no-clip` keeps a card's
 * shadow.
 *
 * In a table each cell has it, since WebKit draws nothing of a row with a mask. Every cell then shows
 * its part of one band, as if all columns were equally wide: number `at` of `of`.
 */
const band =
  "linear-gradient(90deg,#000 42%,rgb(0 0 0 / calc(0.4 - 0.08 * var(--glow-dark, 0))) 50%,#000 58%)";
const shimmer = `mask:${band} 100% 0 / calc(300% * var(--glowyx-skeleton-of,1)) 100%;mask-clip:no-clip;animation:glowyx-skeleton-layouts-shimmer 1.6s ease-in-out infinite`;
const at = "var(--glowyx-skeleton-at,0)";
const of = "var(--glowyx-skeleton-of,1)";
const shimmerFrames = `@keyframes glowyx-skeleton-layouts-shimmer{from{mask-position:calc(100% * (2 * ${of} + ${at}) / (3 * ${of} - 1)) 0}to{mask-position:calc(100% * ${at} / (3 * ${of} - 1)) 0}}`;
const shimmerCss = [
  shimmerFrames,
  `@media (prefers-reduced-motion:no-preference){[data-glowyx-skeleton-shimmer]{--glowyx-skeleton-at:var(--glowyx-skeleton-from-start,0);${shimmer}}[data-glowyx-skeleton-shimmer]:dir(rtl){--glowyx-skeleton-at:var(--glowyx-skeleton-from-end,0);animation-direction:reverse}}`,
].join("");

const fit = "[data-slot=skeleton-fit][data-loading]";
const kept = "[data-skeleton=keep]";
/** All that has no kept element in it and isn't in one. */
const covered = `${fit}:not(:has(${kept})),${fit} :not(:has(${kept}),${kept},${kept} *)`;
/** WebKit draws nothing of these when they have a mask. So their cells get it. */
const groups = "thead,tbody,tfoot,tr";
/** The largest of the covered: a mask on each of them leaves the kept elements alone. */
const outermost = `${fit}:not(:has(${kept})),${fit} :not(:has(${kept}),${kept},${kept} *,${groups},:not(:has(${kept}),${kept},${groups}) *)`;
/**
 * What becomes one block, with all that is in it, unless a kept element is. The link is one with
 * `buttonVariants()`, which has no data-slot.
 */
const block =
  ":is(button,a.glowyx.inline-flex,input,select,textarea,img,svg,video,canvas,[role=button],[role=checkbox],[role=switch],[role=radio],[role=combobox],[data-slot=avatar],[data-slot=badge],[data-slot=kbd],[data-slot=number-field-group],[data-slot=combobox-frame],[data-slot=progress-track],[data-slot=slider-track],[data-skeleton=block])";
const blocks = `${fit} ${block}:not(${kept},${kept} *,:has(${kept}))`;
const within = (selector: string, state: string) =>
  selector.replaceAll(fit, `${fit}[data-animation=${state}]`);

/*
 * No selector finds text, and a background covers a paragraph's box and not its words. A line through
 * them as thick as the letters does: one bar for each line, as long as its words, however the content is
 * built, without a script. An element's line also goes through what is inside it. That is why the pulse
 * changes the colour and not the opacity, which would show where two of them lie on each other, and why
 * nothing around a kept element gets one.
 */
const fitCss = [
  "@keyframes glowyx-skeleton-layouts-words{50%{text-decoration-color:color-mix(in oklab,var(--muted) 50%,var(--card))}}",
  "@keyframes glowyx-skeleton-layouts-block{from,to{background-color:var(--muted)}50%{background-color:color-mix(in oklab,var(--muted) 50%,var(--card))}}",
  shimmerFrames,
  `${covered}{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-line:line-through!important;text-decoration-style:solid!important;text-decoration-thickness:0.7em!important;text-decoration-color:var(--muted);animation:none}`,
  `${blocks}{background-image:none!important;background-color:var(--muted);border-color:transparent!important;box-shadow:none!important;text-decoration-line:none!important;opacity:1}`,
  // Over a colour in the style attribute too, such as a swatch's. An important one can't be animated.
  `${blocks.replaceAll(fit, `${fit}:not([data-animation=pulse])`)}{background-color:var(--muted)!important}`,
  `@media (prefers-reduced-motion:reduce){${blocks}{background-color:var(--muted)!important}}`,
  `${blocks} *,${blocks}::before,${blocks}::after{visibility:hidden!important}`,
  `${blocks}::placeholder{color:transparent!important}`,
  // Words painted by a background, as in GradientText, would still show round their bar.
  `${fit} [class*=bg-clip-text]:not(${kept},${kept} *){background-image:none!important}`,
  // The browser draws these in its accent colour, and without their appearance they have no size.
  `${fit} :is([type=checkbox],[type=radio],[type=range]):not(${kept},${kept} *){filter:grayscale(1) opacity(0.3)}`,
  // The picture moves out of its box, which stays.
  `${fit} :is(img,video,canvas):not(${kept},${kept} *){object-position:-9999px 0!important}`,
  `${fit} svg:not(${kept},${kept} *){border-radius:0.25rem}`,
  "@media (prefers-reduced-motion:no-preference){",
  `${within(covered, "pulse")}{animation:glowyx-skeleton-layouts-words 2s cubic-bezier(0.4,0,0.6,1) infinite}`,
  `${within(blocks, "pulse")}{animation-name:glowyx-skeleton-layouts-block}`,
  `${within(outermost, "shimmer")}{${shimmer}}`,
  `${within(fit, "shimmer")}:dir(rtl),${within(fit, "shimmer")} :dir(rtl){animation-direction:reverse}`,
  "}",
  // Forced colours would give the hidden words the colour of text. Here a thin line stands for them.
  "@media (forced-colors:active){",
  `${covered}{forced-color-adjust:none;background-color:Canvas!important;animation:none!important;border-color:GrayText!important;text-decoration-thickness:1px!important;text-decoration-color:GrayText!important}`,
  `${blocks}{outline:1px solid GrayText!important;outline-offset:-1px!important}`,
  "}",
].join("");

/** React 19 lifts it into the head, once for the page; React 18 leaves it where it is. */
function Css({ name, children }: { name: string; children: string }) {
  // Spread, because @types/react 18 lacks href and precedence on style.
  return (
    <style {...{ href: `glowyx-skeleton-layouts-${name}`, precedence: "default" }}>
      {children}
    </style>
  );
}

const ShimmerCss = <Css name="shimmer">{shimmerCss}</Css>;

const shimmerProps = (animation: SkeletonAnimation) => ({
  "data-glowyx-skeleton-shimmer": animation === "shimmer" ? "" : undefined,
});

/** What a group says about its animation, for the stylesheet and for people's own. */
const groupProps = (animation: SkeletonAnimation) => ({
  "aria-hidden": true,
  "data-animation": animation,
  ...shimmerProps(animation),
});

/** The numbers from 0 up to a count, which may be anything that came out of a sum. */
const upTo = (count: number) =>
  Array.from({ length: Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0 }, (_, i) => i);

const barClasses = "rounded-sm bg-muted forced-colors:border";
const pulseClasses = "animate-pulse motion-reduce:animate-none";

interface BarProps {
  /** A share of the width, from 0 to 1. */
  width: number;
  animation: SkeletonAnimation;
  className?: string | undefined;
}

/** A bar in the middle of a line of its own, which is as high as a line of the text around it. */
function Line({ width, animation, className }: BarProps) {
  return (
    <span data-slot="skeleton-line" className="flex h-[1lh] items-center">
      <span
        data-slot="skeleton"
        className={cn("h-[0.75em]", barClasses, animation === "pulse" && pulseClasses, className)}
        style={{ width: `${Math.round(Math.min(1, Math.max(0, width)) * 100)}%` }}
      />
    </span>
  );
}

// Lengths in a fixed order: chance would give the server and the browser different ones.
const pick = (list: readonly number[], index: number) => list[index % list.length] ?? 1;
const textWidths = [1, 0.95, 0.98, 0.92];
const firstWidths = [0.6, 0.45, 0.7, 0.52, 0.38];
const secondWidths = [0.8, 0.9, 0.65, 0.95, 0.75];
const otherWidths = [0.7, 0.5, 0.8, 0.6];

export interface SkeletonTextOwnProps extends AnimationProps {
  /** How many lines. Default `3`. */
  lines?: number | undefined;
  /** How long the last line is, as a share of the width from 0 to 1. Default `0.6`. */
  lastLine?: number | undefined;
  /**
   * The text it stands for: 14, 16 or 18px with the line height that belongs to it. For any other,
   * give the text's own classes as `className`, such as `text-3xl`. Default `"md"`.
   */
  size?: "sm" | "md" | "lg" | undefined;
}

export type SkeletonTextProps = SkeletonTextOwnProps & Omit<PartProps<"div">, "children">;

const textSizes: Record<NonNullable<SkeletonTextOwnProps["size"]>, string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
};

/** Lines of text to come, exactly as high as the text will be. Hidden from screen readers. */
export const SkeletonText = forwardRef<HTMLElement, SkeletonTextProps>(function SkeletonText(
  { lines = 3, lastLine = 0.6, size = "md", animation = "pulse", ...props },
  ref,
) {
  const all = upTo(lines);
  const children = (
    <>
      {animation === "shimmer" && ShimmerCss}
      {all.map((line) => (
        <Line
          key={line}
          width={line === all.length - 1 ? lastLine : pick(textWidths, line)}
          animation={animation}
        />
      ))}
    </>
  );
  const text = usePart(
    "div",
    "skeleton-text",
    cn("w-full min-w-0", textSizes[size]),
    { ...props, children } as PartProps<"div">,
    ref,
    { ...groupProps(animation), "data-size": size },
  );
  return all.length > 0 ? text : null;
});

export interface SkeletonRowsOwnProps extends AnimationProps {
  /** How many rows. Default `5`. */
  rows?: number | undefined;
  /** What stands at the start of each row: a round picture for people, a square one for things. Default `"none"`. */
  media?: "none" | "circle" | "square" | undefined;
  /** Lines of text in the first column: a name, or a name with a detail under it. Default `1`. */
  lines?: 1 | 2 | undefined;
  /**
   * Gives it the look of a table: so many columns, or the width of each, such as
   * `["2fr", "1fr", "6rem"]`. In a real table only their number counts. Default: one, as in a list.
   */
  columns?: number | readonly string[] | undefined;
  /**
   * Draws `tr` elements, for a `TableBody`. `className` and the other props then go to every row, and
   * `ref` and `id` to the first. Default `false`.
   */
  inTable?: boolean | undefined;
}

export type SkeletonRowsProps = SkeletonRowsOwnProps & Omit<PartProps<"div">, "children">;

const mediaShapes = { circle: "rounded-full", square: "rounded-sm" };

/** "2fr" alone would never be narrower than what is in it. */
const track = (width: string) => (/^[\d.]+fr$/.test(width) ? `minmax(0, ${width})` : width);

const TableRowPart = forwardRef<HTMLElement, PartProps<"tr">>(function TableRowPart(props, ref) {
  // As high as a TableRow, with its line.
  return usePart("tr", "skeleton-row", "border-border border-b", props, ref);
});

/** Rows of a list or a table to come. Hidden from screen readers. */
export const SkeletonRows = forwardRef<HTMLElement, SkeletonRowsProps>(function SkeletonRows(
  {
    rows = 5,
    media = "none",
    lines = 1,
    columns,
    inTable = false,
    animation = "pulse",
    id,
    ...props
  },
  ref,
) {
  const all = upTo(rows);
  const widths = typeof columns === "number" ? upTo(columns).map(() => "1fr") : (columns ?? []);
  const cells = upTo(Math.max(1, widths.length));

  const content = (row: number, cell: number): ReactNode => {
    if (cell > 0) return <Line width={pick(otherWidths, row + cell)} animation={animation} />;
    return (
      <span data-slot="skeleton-lead" className="flex items-center gap-3">
        {media !== "none" && (
          <span
            data-slot="skeleton-media"
            className={cn(
              "shrink-0",
              lines === 2 ? "size-10" : "size-8",
              barClasses,
              mediaShapes[media],
              animation === "pulse" && pulseClasses,
            )}
          />
        )}
        <span data-slot="skeleton-lines" className="min-w-0 flex-1">
          <Line width={pick(firstWidths, row)} animation={animation} className="max-w-64" />
          {lines === 2 && (
            <Line width={pick(secondWidths, row)} animation={animation} className="max-w-96" />
          )}
        </span>
      </span>
    );
  };

  const list = usePart(
    "div",
    "skeleton-rows",
    "w-full min-w-0 text-sm",
    {
      id,
      ...props,
      children: (
        <>
          {animation === "shimmer" && ShimmerCss}
          {all.map((row) => (
            <div
              key={row}
              data-slot="skeleton-row"
              className={
                widths.length > 0
                  ? "grid items-center border-border border-b last:border-b-0"
                  : "py-2.5"
              }
              style={
                widths.length > 0 ? { gridTemplateColumns: widths.map(track).join(" ") } : undefined
              }
            >
              {widths.length > 0
                ? cells.map((cell) => (
                    <div key={cell} data-slot="skeleton-cell" className="min-w-0 px-3 py-2.5">
                      {content(row, cell)}
                    </div>
                  ))
                : content(row, 0)}
            </div>
          ))}
        </>
      ),
    } as PartProps<"div">,
    ref,
    groupProps(animation),
  );

  if (all.length === 0) return null;
  if (!inTable) return list;
  return all.map((row) => (
    <TableRowPart
      key={row}
      aria-hidden
      data-animation={animation}
      {...(props as PartProps<"tr">)}
      {...(row === 0 && { id, ref: ref as ForwardedRef<HTMLTableRowElement> })}
    >
      {cells.map((cell) => (
        <td
          key={cell}
          data-slot="skeleton-cell"
          className="px-3 py-2.5 align-middle"
          {...shimmerProps(animation)}
          style={
            animation === "shimmer"
              ? ({
                  "--glowyx-skeleton-from-start": cell,
                  "--glowyx-skeleton-from-end": cells.length - 1 - cell,
                  "--glowyx-skeleton-of": cells.length,
                } as CSSProperties)
              : undefined
          }
        >
          {/* In a cell, where a stylesheet may stand without being the last row. */}
          {animation === "shimmer" && row + cell === 0 && ShimmerCss}
          {content(row, cell)}
        </td>
      ))}
    </TableRowPart>
  )) as unknown as ReactElement;
});

export interface SkeletonCardsOwnProps extends AnimationProps {
  /** How many cards. Default `3`. */
  count?: number | undefined;
  /** A picture over the text. Default `"none"`. */
  media?: "none" | "top" | undefined;
  /** The least width of a card, as CSS: as many stand in a row as have it. Default `"16rem"`. */
  minWidth?: string | undefined;
}

export type SkeletonCardsProps = SkeletonCardsOwnProps & Omit<PartProps<"div">, "children">;

/** A grid of cards to come: a title and two lines, with or without a picture. Hidden from screen readers. */
export const SkeletonCards = forwardRef<HTMLElement, SkeletonCardsProps>(function SkeletonCards(
  { count = 3, media = "none", minWidth = "16rem", animation = "pulse", style, ...props },
  ref,
) {
  const all = upTo(count);
  const cards = usePart(
    "div",
    "skeleton-cards",
    "grid w-full min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,var(--glowyx-skeleton-cards-min-width)),1fr))] gap-6",
    {
      ...props,
      style: { "--glowyx-skeleton-cards-min-width": minWidth, ...style } as CSSProperties,
      children: (
        <>
          {animation === "shimmer" && ShimmerCss}
          {all.map((card) => (
            <div key={card} data-slot="skeleton-card" className={cardClasses}>
              {media === "top" && (
                <div
                  data-slot="skeleton-media"
                  className={cn(
                    "mx-6 aspect-video",
                    barClasses,
                    animation === "pulse" && pulseClasses,
                  )}
                />
              )}
              {/* The measures of CardHeader, CardTitle and CardDescription. */}
              <div data-slot="skeleton-card-header" className="grid gap-y-1.5 px-6">
                <div data-slot="skeleton-card-title" className="text-lg leading-snug">
                  <Line width={pick(firstWidths, card)} animation={animation} />
                </div>
                <div data-slot="skeleton-card-description" className="text-sm">
                  <Line width={pick(textWidths, card)} animation={animation} />
                  <Line width={pick(secondWidths, card) - 0.2} animation={animation} />
                </div>
              </div>
            </div>
          ))}
        </>
      ),
    } as PartProps<"div">,
    ref,
    groupProps(animation),
  );
  return all.length > 0 ? cards : null;
});

export interface SkeletonFitOwnProps extends AnimationProps {
  /** Covers the content with shapes, and keeps the pointer, the keyboard and screen readers out of it. */
  loading: boolean;
}

export type SkeletonFitProps = SkeletonFitOwnProps & PartProps<"div">;

/**
 * Covers each text, picture and button of finished content with a shape of its size. Give it the real
 * component with sample words while you wait, then the same with the real ones: nothing moves, and
 * nothing is mounted again. `data-skeleton="keep"` on an element leaves it as it is, `"block"` makes one
 * shape of it.
 */
export const SkeletonFit = forwardRef<HTMLElement, SkeletonFitProps>(function SkeletonFit(
  { loading, animation = "pulse", children, ...props },
  ref,
) {
  return usePart(
    "div",
    "skeleton-fit",
    "min-w-0",
    {
      ...props,
      children: (
        <>
          {/* First, or in React 18 the content wouldn't be the last child, and space-y-* moves it. */}
          {loading && <Css name="fit">{fitCss}</Css>}
          {children}
        </>
      ),
    },
    ref,
    loading
      ? {
          "aria-hidden": "true",
          "data-loading": "",
          "data-animation": animation,
          // React 18 writes the attribute only for a text, React 19 only for a boolean.
          inert: Number.parseInt(version, 10) < 19 ? "" : true,
        }
      : undefined,
  );
});

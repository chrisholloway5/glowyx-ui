import { cn } from "cn";
import type { CSSProperties, ReactNode } from "react";
import { pointOnCircle } from "../../lib/arc-path.js";
import { round } from "../../lib/chart-utils.js";

export interface PolarAxis {
  /** Its name at the rim; "" for a spoke without one, such as every second hour. */
  label: string;
  /** In degrees, clockwise from 12 o'clock. */
  angle: number;
}

export interface PolarRing {
  /** How far out it lies, from 0 at the hole's edge to 1 at the rim. */
  fraction: number;
  /** The number beside the first spoke. */
  text?: string | undefined;
}

export interface PolarGridProps {
  /** Its data-slot, and the start of its parts': "radar-chart-plot". */
  slot: string;
  axes: readonly PolarAxis[];
  rings: readonly PolarRing[];
  /** "polygon" joins the spokes with straight lines, where there are three or more. Default "circle". */
  shape?: "polygon" | "circle" | undefined;
  /** The radius of the hole, in the units of the drawing. Default 0. */
  inner?: number | undefined;
  /** The radius of the rim, in the units of the drawing. Default 100. */
  radius?: number | undefined;
  /** Whether to draw a line for each axis. Default true. */
  spokes?: boolean | undefined;
  /** The index of the axis that the cursor is on. */
  active?: number | null | undefined;
  /** The chart's own marks: SVG around 0,0, over the grid. */
  children?: ReactNode | undefined;
  /** HTML over the square around the circle, such as a tooltip or the slider of the cursor. */
  overlay?: ReactNode | undefined;
  className?: string | undefined;
}

/** The size of `text-xs` and its line, in rem. */
const FONT = 0.75;
const LINE = 1;
/** The space between the rim and a name, in rem. */
const GAP = 0.5;
/** The most room a name takes at the side, in rem, and in percent of the width where that is less. */
const WIDEST = 7;
const SIDE = 30;
/** The narrowest grid with names, in rem: @xs. */
const NAMED = 20;
/** The widest a name can be there, and the radius that is left, both in rem. */
const NARROW_NAME = (NAMED * SIDE) / 100 - GAP;
const NARROW_RADIUS = NAMED / 2 - (NAMED * SIDE) / 100;
/** Names up to this wide, in rem, such as Mon, NW or 12:00, fit any grid: an hour or a number is never a number's key. */
const SHORT = 3;

/** The width of a sign as a part of the font's size: rather too much than too little. */
function signWidth(sign: string): number {
  // Chinese, Japanese and Korean signs are square.
  if (/[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7ff\uf900-\ufaff\uff00-\uff60]/.test(sign)) return 1;
  if (/[MWmw@%]/.test(sign)) return 0.95;
  return /\p{Lu}/u.test(sign) ? 0.75 : 0.6;
}

/** About how wide a text is, in rem. */
const widthOf = (text: string) =>
  Array.from(text, signWidth).reduce((sum, width) => sum + width, 0) * FONT;

/** The pieces that a line can't break. */
const wordsOf = (text: string) => text.match(/[^\s-]+-?/g) ?? [];

/** About how many lines a name takes at a width. */
function linesOf(text: string, width: number): number {
  let lines = 1;
  let at = 0;
  for (const word of wordsOf(text)) {
    const length = widthOf(word);
    if (at > 0 && at + length > width) {
      lines += 1;
      at = 0;
    }
    lines += Math.max(0, Math.ceil(length / width) - 1);
    at += length + 0.3 * FONT;
  }
  return lines;
}

/**
 * The room that the names take around the circle, in rem. It is worked out from their letters and not measured, so the
 * server's page has it already.
 */
function roomFor(axes: readonly PolarAxis[]) {
  // As wide as the longest word, which a line can't break. Short words may share a line up to 4.5rem.
  const name = Math.min(
    WIDEST,
    Math.max(
      ...axes.flatMap(({ label }) => [
        Math.min(4.5, widthOf(label)),
        ...wordsOf(label).map(widthOf),
      ]),
      0,
    ),
  );
  let top = 0;
  let bottom = 0;
  for (const { label, angle } of axes) {
    if (label === "") continue;
    const up = -pointOnCircle(angle, 1).y;
    const height = linesOf(label, Math.min(name, NARROW_NAME)) * LINE;
    // How far a name's outer edge lies past the circle's highest or lowest point.
    const past =
      (GAP + NARROW_RADIUS) * Math.abs(up) - NARROW_RADIUS + (height * (1 + Math.abs(up))) / 2;
    if (up > 0) top = Math.max(top, past);
    else bottom = Math.max(bottom, past);
  }
  return { name, top, bottom };
}

/** Up to which width of the grid, in rem, every second ring goes without its number. */
const thinned = [
  [12, "@max-[12rem]:hidden"],
  [16, "@max-[16rem]:hidden"],
  [20, "@max-[20rem]:hidden"],
  [24, "@max-[24rem]:hidden"],
  [28, "@max-[28rem]:hidden"],
] as const;

/**
 * The class for every second ring's number, or null to leave it out at any width: numbers on rings that lie close would
 * cover each other in a small grid.
 */
function thinRings(radii: readonly number[], side: number, numbered: boolean): string | null {
  const sorted = [...radii].sort((a, b) => a - b);
  const closest = Math.min(...sorted.slice(1).map((at, i) => at - (sorted[i] as number)));
  // The radius that gives each number its line, and the width that leaves it beside the names or their 30%.
  let needed = Math.min((2 * LINE) / closest + 2 * side, (100 * LINE) / closest / (50 - SIDE));
  // Where the names fit from 20rem on, only a grid with numbers in their place can be too small: `p-7` is its margin.
  if (numbered && needed <= NAMED + 1e-9) needed = Math.min(needed, (2 * LINE) / closest + 3.5);
  return thinned.find(([width]) => needed <= width + 1e-9)?.[1] ?? null;
}

/** Where a name stands: outside the rim, and with the side that faces the circle at its spoke. */
function placeName(angle: number): CSSProperties {
  const { x, y } = pointOnCircle(angle, 1);
  // Nearly at the top or the bottom it is centred.
  const side = Math.abs(x) < 0.1 ? 0 : Math.sign(x);
  return {
    left: `calc(${round(50 + x * 50)}% + ${round(x * GAP)}rem)`,
    top: `calc(${round(50 + y * 50)}% + ${round(y * GAP)}rem)`,
    transform: `translate(${(side - 1) * 50}%, ${round((y - 1) * 50)}%)`,
    textAlign: side === 0 ? "center" : side > 0 ? "left" : "right",
  };
}

/**
 * The rings, spokes and names behind a polar chart. The names stand around the circle in a margin that is made for them,
 * so none is cut; under 20rem they turn into numbers with a key below. Left and right are the same in any direction of
 * reading, as clockwise is.
 */
export function PolarGrid({
  slot,
  axes,
  rings,
  shape = "circle",
  inner = 0,
  radius = 100,
  spokes = true,
  active,
  children,
  overlay,
  className,
}: PolarGridProps) {
  const { name, top, bottom } = roomFor(axes);
  const side = name > 0 ? name + GAP : 0;
  const numbered = axes.some(({ label }) => widthOf(label) > SHORT);
  const named = axes.flatMap((axis, index) => (axis.label === "" ? [] : [{ ...axis, index }]));
  const straight = shape === "polygon" && axes.length > 2;
  const drawn = rings.filter(({ fraction }) => fraction >= 0 && Number.isFinite(fraction));
  const reach = (fraction: number) => inner + fraction * (radius - inner);
  const firstAngle = axes[0]?.angle ?? 0;
  const numbers = drawn
    .filter(({ text }) => text)
    .map(({ fraction, text }) => ({ text, at: reach(fraction) / radius }))
    .sort((a, b) => b.at - a.at);
  const thin = thinRings(
    numbers.map(({ at }) => at),
    side,
    numbered,
  );

  return (
    <div data-slot={slot} className={cn("@container mx-auto w-full max-w-md text-xs", className)}>
      <div
        data-slot={`${slot}-room`}
        className={cn(
          "px-(--polar-side) pt-(--polar-top) pb-(--polar-bottom)",
          numbered && "@max-xs:p-7",
        )}
        style={
          {
            "--polar-side": `min(${round(side)}rem, ${SIDE}cqi)`,
            "--polar-top": `${round(top)}rem`,
            "--polar-bottom": `${round(bottom)}rem`,
            "--polar-name": `min(${round(name)}rem, ${SIDE}cqi - ${GAP}rem)`,
          } as CSSProperties
        }
      >
        <div data-slot={`${slot}-square`} className="relative aspect-square">
          <svg
            aria-hidden="true"
            data-slot={`${slot}-svg`}
            viewBox={`${-radius} ${-radius} ${2 * radius} ${2 * radius}`}
            className="block size-full overflow-visible"
          >
            <g data-slot={`${slot}-rings`} className="fill-none">
              {drawn.map(({ fraction }, i) => {
                const props = {
                  "data-slot": `${slot}-ring`,
                  className: cn(
                    "[vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]",
                    fraction < 1
                      ? "stroke-border [:where(&)]:[stroke-width:var(--glowyx-chart-grid-line,revert-layer)] forced-colors:opacity-40"
                      : "stroke-foreground/25",
                  ),
                };
                const points = axes.map(({ angle }) => pointOnCircle(angle, reach(fraction)));
                return straight ? (
                  <polygon
                    // biome-ignore lint/suspicious/noArrayIndexKey: a ring is its place
                    key={i}
                    points={points.map(({ x, y }) => `${x},${y}`).join(" ")}
                    {...props}
                  />
                ) : (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a ring is its place
                  <circle key={i} r={round(reach(fraction))} {...props} />
                );
              })}
            </g>
            {spokes ? (
              <g data-slot={`${slot}-spokes`}>
                {axes.map(({ angle }, i) => {
                  const from = pointOnCircle(angle, inner);
                  const to = pointOnCircle(angle, radius);
                  return (
                    <line
                      // biome-ignore lint/suspicious/noArrayIndexKey: an axis is its place
                      key={i}
                      data-slot={`${slot}-spoke`}
                      data-active={i === active ? "" : undefined}
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      className="stroke-border [vector-effect:non-scaling-stroke] [:where(&)]:[stroke-width:var(--glowyx-chart-grid-line,revert-layer)] data-active:stroke-foreground/30 forced-colors:stroke-[CanvasText] forced-colors:not-data-active:opacity-40"
                    />
                  );
                })}
              </g>
            ) : null}
            {children}
          </svg>
          <div
            aria-hidden="true"
            data-slot={`${slot}-texts`}
            className="pointer-events-none absolute inset-0 text-muted-foreground"
          >
            {numbers.map(({ text, at }, i) => {
              // From the rim inwards, so that the rim keeps its number.
              const second = i % 2 === 1;
              if (second && thin === null) return null;
              const { x, y } = pointOnCircle(firstAngle, at);
              return (
                <bdi
                  // biome-ignore lint/suspicious/noArrayIndexKey: a ring is its place
                  key={i}
                  data-slot={`${slot}-ring-text`}
                  className={cn(
                    "absolute -translate-y-1/2 whitespace-nowrap rounded-xs bg-card/85 px-0.5 leading-tight tabular-nums",
                    second && thin,
                  )}
                  style={{
                    left: `calc(${round(50 + x * 50)}% + 0.125rem)`,
                    top: `${round(50 + y * 50)}%`,
                  }}
                  suppressHydrationWarning
                >
                  {text}
                </bdi>
              );
            })}
            {named.map(({ label, angle, index }, i) => (
              <div
                key={index}
                data-slot={`${slot}-name`}
                data-active={index === active ? "" : undefined}
                className="wrap-break-word absolute w-max max-w-(--polar-name) data-active:text-foreground"
                style={placeName(angle)}
              >
                <span
                  data-slot={`${slot}-name-text`}
                  className={numbered ? "@max-xs:hidden" : undefined}
                >
                  {label}
                </span>
                {numbered ? (
                  <span data-slot={`${slot}-name-number`} className="tabular-nums @xs:hidden">
                    {i + 1}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
          {overlay}
        </div>
      </div>
      {numbered ? (
        <ol
          // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
          role="list"
          data-slot={`${slot}-key`}
          className="mt-1 flex list-none flex-wrap justify-center gap-x-4 gap-y-1 text-muted-foreground @xs:hidden"
        >
          {named.map(({ label, index }, i) => (
            <li
              key={index}
              data-slot={`${slot}-key-item`}
              data-active={index === active ? "" : undefined}
              className="flex min-w-0 gap-1.5 data-active:text-foreground"
            >
              <span data-slot={`${slot}-key-number`} className="tabular-nums">
                {i + 1}
              </span>{" "}
              <span data-slot={`${slot}-key-label`} className="wrap-anywhere min-w-0">
                {label}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

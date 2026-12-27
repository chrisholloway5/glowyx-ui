"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode, useId, useRef } from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRunning } from "../../hooks/use-running.js";
import { exactFormat, round } from "../../lib/chart-utils.js";
import { type MeasureBand, measureScale } from "../../lib/measure-scale.js";
import { toneRing } from "../../lib/tone-styles.js";

/** What a Liquid Gauge knows of its value, as text, for the sentence that a screen reader reads. */
export interface LiquidGaugeWords {
  /** The true value, also where it lies past an end. */
  value: string;
  /** The value of a full vessel, or null for a percentage, which says it by itself. */
  max: string | null;
  /** The label of the band that the value is in. */
  band: string | null;
  target: string | null;
}

export interface LiquidGaugeOwnProps {
  /** How much is in it, or null when nobody knows. */
  value: number | null;
  /** Its accessible name: what is measured. */
  label: string;
  /** Writes `label` under the vessel. Default false. */
  showLabel?: boolean | undefined;
  /** The value of an empty vessel. Default 0. */
  min?: number | undefined;
  /** The value of a full one. Default 100. */
  max?: number | undefined;
  /** How numbers are written, such as `{ style: "unit", unit: "liter" }`. */
  format?: Intl.NumberFormatOptions | undefined;
  /** The language of the numbers. Default the visitor's; on the server and in the first paint US English. */
  locale?: Intl.LocalesArgument | undefined;
  /** "custom" is the shape in `path`. Default "circle". */
  shape?: "circle" | "tank" | "battery" | "custom" | undefined;
  /** For "custom": a closed SVG path in a box of 100 by 100, which it should fill from top to bottom. */
  path?: string | undefined;
  /**
   * What half full means in a circle: half its height, as on the gauge of a real tank, or half its area. The other shapes
   * go by height. Default "height".
   */
  fillBy?: "height" | "area" | undefined;
  /** What the levels mean. The liquid takes the colour of the band it is in, whose label stands under the vessel. */
  bands?: readonly MeasureBand[] | undefined;
  /** A level to reach, marked at the side. */
  target?: number | undefined;
  /** Default "Target". */
  targetLabel?: string | undefined;
  /** A moving one comes to rest after five seconds, unless `playing` is given. Default "still". */
  wave?: "still" | "moving" | undefined;
  /**
   * For a moving wave that goes on: whether it moves now. Give people a button that sets it to false, since nothing may
   * move for longer than five seconds without a way to stop it.
   */
  playing?: boolean | undefined;
  /** The vessel is 6, 10 or 14rem high. Set `--glowyx-liquid-gauge-size` for another height. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** Writes the value into the vessel. Default true. */
  showValue?: boolean | undefined;
  /** Stands in the vessel without a value. Default "No data". */
  noValueLabel?: string | undefined;
  /** What a screen reader says for the value. Default "1.4 of 2, Low, Target 1.8". */
  valueText?: ((words: LiquidGaugeWords) => string) | undefined;
}

export type LiquidGaugeProps = LiquidGaugeOwnProps & Omit<PartProps<"div">, "children">;

/** A box with round corners as a path. */
const box = (x: number, y: number, width: number, height: number, r: number) =>
  `M${x + r} ${y}h${width - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${height - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - width}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - height}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const circle = (r: number) =>
  `M50 ${50 - r}a${r} ${r} 0 0 1 0 ${2 * r}a${r} ${r} 0 0 1 0 ${-2 * r}z`;

/** Each is 100 high. A little air lies between the glass and the liquid, which goes from `top` to `bottom`. */
const vessels = {
  circle: { width: 100, glass: circle(49), inside: circle(45.5), top: 4.5, bottom: 95.5 },
  tank: {
    width: 70,
    glass: box(1, 1, 68, 98, 11),
    inside: box(4.5, 4.5, 61, 91, 8),
    top: 4.5,
    bottom: 95.5,
  },
  battery: {
    width: 54,
    glass: `${box(1, 7, 52, 92, 9)}M19 7v-3a3 3 0 0 1 3 -3h10a3 3 0 0 1 3 3v3`,
    inside: box(4.5, 10.5, 45, 85, 6),
    top: 10.5,
    bottom: 95.5,
  },
} as const;

/** The height that a share of a circle's area reaches, as a share of its height. */
function heightOfArea(share: number): number {
  let at = 0;
  for (let step = 0.5; step > 1e-9; step /= 2) {
    const side = 1 - 2 * (at + step);
    const area = (Math.acos(side) - side * Math.sqrt(1 - side * side)) / Math.PI;
    if (area < share) at += step;
  }
  return at;
}

/**
 * The liquid with its surface at 0. A wave is 50 long, and a moving one goes on by two in five seconds, for which this is
 * wide enough. `rise` is how far a crest stands out.
 */
const liquid = (rise: number, from: number) =>
  `M${from} 0q12.5 ${-2 * rise} 25 0${"t25 0".repeat(9)}V160H${from}z`;

/*
 * The text on the liquid is cut at the surface. A clip that moves is drawn wrongly by some browsers, so the clip stands
 * still within what moves, and the text in it goes the other way by as much.
 */
const keyframes =
  "@keyframes glowyx-liquid-gauge-drift{to{transform:translateX(-100px)}}@keyframes glowyx-liquid-gauge-back{to{transform:translateX(100px)}}";

/** Both ways at the same time and by the same curve, or the text would swim. The curve and the number of times are inline. */
const drift = "motion-safe:animate-[glowyx-liquid-gauge-drift_5s]";
const back = "motion-safe:animate-[glowyx-liquid-gauge-back_5s]";

const rises = "transition-transform duration-400 ease-out motion-reduce:transition-none";

/** The liquid, the text on it, and the variable for its surface: for yellow a darker line, which a white page needs. */
const tones = {
  brand: ["fill-primary", "fill-primary-foreground", toneRing.brand],
  neutral: ["fill-muted-foreground", "fill-background", toneRing.default],
  success: ["fill-success", "fill-success-foreground", toneRing.success],
  warning: ["fill-warning", "fill-warning-foreground", toneRing.warning],
  error: ["fill-destructive", "fill-destructive-foreground", toneRing.error],
} as const;

const sizes = {
  sm: "[--liquid-gauge-size:var(--glowyx-liquid-gauge-size,6rem)]",
  md: "[--liquid-gauge-size:var(--glowyx-liquid-gauge-size,10rem)]",
  lg: "[--liquid-gauge-size:var(--glowyx-liquid-gauge-size,14rem)]",
} as const;

/** A vessel that is filled to its level: a tank, a battery, a glass of water. */
export const LiquidGauge = forwardRef<HTMLElement, LiquidGaugeProps>(function LiquidGauge(
  {
    value,
    label,
    showLabel = false,
    min = 0,
    max = 100,
    format,
    locale: givenLocale,
    shape: givenShape = "circle",
    path,
    fillBy = "height",
    bands,
    target,
    targetLabel = "Target",
    wave = "still",
    playing,
    size = "md",
    showValue = true,
    noValueLabel = "No data",
    valueText = (words) =>
      [
        words.max === null ? words.value : `${words.value} of ${words.max}`,
        words.band,
        words.target && `${targetLabel} ${words.target}`,
      ]
        .filter(Boolean)
        .join(", "),
    ...props
  },
  forwardedRef: ForwardedRef<HTMLElement>,
) {
  const id = useId().replace(/[^\w-]/g, "");
  const root = useRef<HTMLElement>(null);
  const locale = useFormatLocale(givenLocale);
  const shape = givenShape === "custom" && !path ? "circle" : givenShape;
  const vessel =
    shape === "custom"
      ? { width: 100, glass: path as string, inside: path as string, top: 0, bottom: 100 }
      : vessels[shape];
  const { width, glass, inside, top, bottom } = vessel;
  const most = bottom - top;

  const scale = measureScale({ min, max, value, target, bands });
  const known = scale.fraction !== null;
  const heightOf = (share: number) =>
    (shape === "circle" && fillBy === "area" ? heightOfArea(share) : share) * most;
  const share = scale.fraction ?? 0;
  const ends = share === 0 || share === 1;
  // A drop can be seen, and so can the little that is missing. An empty vessel has no film on its ground.
  const height = ends
    ? share * most + (share ? 2 : -2)
    : Math.min(most - 1.5, Math.max(1.5, heightOf(share)));
  const level = round(bottom - height);
  const room = Math.min(height, most - height);
  // A crest never reaches the rim, nor a trough the ground.
  const crest = ends ? 0 : round(Math.min(wave === "moving" ? 2 : 1.1, room / 2));
  const moving = wave === "moving" && known && !ends;
  const running = useRunning(root, !moving || playing === false);
  const once = playing === undefined;
  const moveStyle = moving
    ? {
        animationPlayState: running ? "running" : "paused",
        animationIterationCount: once ? 1 : "infinite",
        animationTimingFunction: once ? "cubic-bezier(0.2,0.5,0.3,1)" : "linear",
      }
    : undefined;

  const surface = liquid(crest, 0);
  const sunk = { transform: `translateY(${level}px)` };

  const { band } = scale;
  const [fill, textOn, line] = tones[band?.tone ?? "brand"];
  const number = exactFormat([value, min, max], locale, format);
  const text = known ? number.format(value as number) : "";
  const targetText = known && scale.target !== null ? number.format(target as number) : null;
  // A %, an M, a W and the signs of Chinese, Japanese or Korean take the room of nearly two digits.
  const digits = text.replace(/[%MW\u2e80-\uffff]/g, "00").length;
  const fontSize = round(Math.min(26, (width * 1.27) / digits));
  const targetAt = round(bottom - heightOf(scale.target ?? 0));
  const wall = shape === "circle" ? 50 + Math.sqrt(49 ** 2 - (targetAt - 50) ** 2) : width - 1;

  const words = (slot: string, color: string): ReactNode => (
    <text
      data-slot={slot}
      x={width / 2}
      y={(top + bottom) / 2}
      dy="0.36em"
      textAnchor="middle"
      fontSize={fontSize}
      className={cn("font-semibold tabular-nums [unicode-bidi:plaintext]", color)}
      suppressHydrationWarning
    >
      {text}
    </text>
  );

  return usePart(
    "div",
    "liquid-gauge",
    cn(
      "wrap-anywhere relative inline-flex min-w-0 max-w-full flex-col items-center gap-2 text-center text-sm [print-color-adjust:exact]",
      sizes[size],
      line,
    ),
    {
      ...props,
      children: (
        <>
          <div data-slot="liquid-gauge-vessel" className="relative flex max-w-full gap-2">
            <svg
              data-slot="liquid-gauge-drawing"
              aria-hidden="true"
              viewBox={`0 0 ${width} 100`}
              // In a narrow place it shrinks, and keeps its shape.
              className="block h-auto min-w-0 self-start overflow-visible"
              style={{ width: `calc(var(--liquid-gauge-size)*${width / 100})` }}
            >
              <clipPath id={`${id}-in`}>
                <path d={inside} />
              </clipPath>
              <path
                data-slot="liquid-gauge-glass"
                d={glass}
                strokeDasharray={known ? undefined : "4 4"}
                className={cn(
                  "fill-muted/50 stroke-input [vector-effect:non-scaling-stroke] forced-colors:fill-none forced-colors:stroke-[CanvasText]",
                  known &&
                    "[filter:drop-shadow(0_0_5px_color-mix(in_oklab,var(--glowyx-tone)_calc(45%_*_var(--glow-dark,0)),transparent))]",
                )}
              />
              {known ? (
                <g clipPath={`url(#${id}-in)`}>
                  {ends ? null : (
                    <g data-slot="liquid-gauge-behind" className={rises} style={sunk}>
                      <path
                        data-slot="liquid-gauge-second-wave"
                        d={liquid(crest * 1.5, -125)}
                        className={cn(fill, "opacity-35 forced-colors:hidden", moving && back)}
                        style={moveStyle}
                      />
                    </g>
                  )}
                  {showValue
                    ? words("liquid-gauge-value", "fill-foreground forced-colors:fill-[CanvasText]")
                    : null}
                  <g data-slot="liquid-gauge-liquid" className={rises} style={sunk}>
                    <g
                      data-slot="liquid-gauge-wave"
                      className={moving ? drift : undefined}
                      style={moveStyle}
                    >
                      <clipPath id={`${id}-under`}>
                        <path d={surface} />
                      </clipPath>
                      <path
                        data-slot="liquid-gauge-surface"
                        d={surface}
                        className={cn(
                          fill,
                          "stroke-(--glowyx-tone) forced-colors:fill-[Highlight] forced-colors:stroke-[Highlight]",
                        )}
                      />
                      {showValue ? (
                        <g clipPath={`url(#${id}-under)`}>
                          <g
                            data-slot="liquid-gauge-held"
                            className={moving ? back : undefined}
                            style={moveStyle}
                          >
                            <g
                              data-slot="liquid-gauge-steady"
                              className={rises}
                              style={{ transform: `translateY(${-level}px)` }}
                            >
                              {words(
                                "liquid-gauge-value-under",
                                cn(textOn, "forced-colors:fill-[HighlightText]"),
                              )}
                            </g>
                          </g>
                        </g>
                      ) : null}
                    </g>
                  </g>
                </g>
              ) : null}
              {targetText && (
                <path
                  data-slot="liquid-gauge-mark"
                  d={`M${round(wall - 3.5)} ${targetAt}H${width + 4}`}
                  className="origin-center stroke-2 stroke-foreground [vector-effect:non-scaling-stroke] rtl:-scale-x-100 forced-colors:stroke-[CanvasText]"
                />
              )}
            </svg>
            {targetText && (
              // As high as the vessel, which the place of the text is a part of.
              <span data-slot="liquid-gauge-side" className="shrink-0">
                <span
                  data-slot="liquid-gauge-target"
                  className="relative block max-w-24 -translate-y-1/2 text-start text-muted-foreground text-xs"
                  style={{ top: `${targetAt}%` }}
                >
                  {targetLabel}
                  <bdi
                    data-slot="liquid-gauge-target-value"
                    className="block whitespace-nowrap font-medium text-foreground tabular-nums"
                    suppressHydrationWarning
                  >
                    {targetText}
                  </bdi>
                </span>
              </span>
            )}
            {known ? null : (
              <span
                data-slot="liquid-gauge-no-value"
                className="absolute inset-0 flex items-center justify-center p-2 text-muted-foreground text-xs"
              >
                {noValueLabel}
              </span>
            )}
          </div>
          {showLabel || band ? (
            <span data-slot="liquid-gauge-caption" className="flex min-w-0 flex-col">
              {showLabel ? (
                <span data-slot="liquid-gauge-label" className="font-medium">
                  {label}
                </span>
              ) : null}
              {band ? (
                <span data-slot="liquid-gauge-band" className="text-muted-foreground">
                  {band.label}
                </span>
              ) : null}
            </span>
          ) : null}
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          {moving ? (
            <style {...{ href: "glowyx-liquid-gauge", precedence: "default" }}>{keyframes}</style>
          ) : null}
        </>
      ),
    },
    useMergedRefs(root, forwardedRef),
    {
      "data-shape": shape,
      "data-size": size,
      "aria-label": label,
      suppressHydrationWarning: true,
      // The role has to have a number between its ends, so without one it is a group with a text in it.
      ...(known
        ? {
            role: "meter",
            "aria-valuemin": min,
            "aria-valuemax": max,
            "aria-valuenow": scale.clamped,
            "aria-valuetext": valueText({
              value: text,
              max: format?.style === "percent" ? null : number.format(max),
              band: band?.label ?? null,
              target: targetText,
            }),
          }
        : { role: "group", "data-no-value": "" }),
    },
  );
});

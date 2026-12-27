"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, useId } from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { arcPath, pointOnCircle } from "../../lib/arc-path.js";
import { exactFormat, round, tickTexts } from "../../lib/chart-utils.js";
import { limitText } from "../../lib/limit-text.js";
import { type MeasureBand, measureScale } from "../../lib/measure-scale.js";

export interface GaugeLabels {
  /**
   * What a screen reader says for the value, before the zone. `max` is null where the value isn't a part of it: on a
   * scale that doesn't begin at 0, and for a percentage.
   */
  valueText: (value: string, max: string | null) => string;
}

export interface GaugeOwnProps {
  /** The reading, or null for none. */
  value: number | null;
  /** Accessible name of the gauge. */
  label: string;
  /** Writes `label` under the dial. Default false. */
  showLabel?: boolean | undefined;
  /** Default 0. */
  min?: number | undefined;
  /** Default 100. */
  max?: number | undefined;
  /** How far round the arc goes, in degrees. Default 240. */
  sweep?: 180 | 240 | 300 | undefined;
  /** Default "fill". */
  indicator?: "fill" | "needle" | "marker" | undefined;
  /** Zones that say whether a reading is good: `{ to, label, tone }`. Default none. */
  bands?: readonly MeasureBand[] | undefined;
  /** What the arc is drawn as. Default "bands" with bands and "solid" without. */
  track?: "solid" | "bands" | "segments" | undefined;
  /** A value to reach or to keep. Default none. */
  target?: number | null | undefined;
  /** Default "Target". */
  targetLabel?: string | undefined;
  /** Round numbers along the arc: true for about five, or about how many, or at these places. Default false. */
  ticks?: boolean | number | readonly number[] | undefined;
  /** 12, 16 or 20rem wide at most. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** Whether the number stands in the dial. Default true. */
  showValue?: boolean | undefined;
  /** A line under the dial. Default none. */
  caption?: string | undefined;
  /** Stands for a missing reading. Default "No data". */
  noValueLabel?: string | undefined;
  /** How numbers are written. Default none. */
  format?: Intl.NumberFormatOptions | undefined;
  /** The language of the numbers. Default the visitor's; on the server and in the first paint US English. */
  locale?: Intl.LocalesArgument | undefined;
  /** The other words. Default English. */
  labels?: Partial<GaugeLabels> | undefined;
}

export type GaugeProps = GaugeOwnProps & Omit<PartProps<"div">, "children" | "defaultValue">;

const slot = "gauge";
const OUTER = 100;
const INNER = 80;
const MID = (OUTER + INNER) / 2;
const widths = { sm: "max-w-48", md: "max-w-64", lg: "max-w-80" } as const;
const tones = {
  neutral: "stroke-muted-foreground/45",
  success: "stroke-success",
  warning: "stroke-warning",
  error: "stroke-destructive",
} as const;
const turns =
  "transition-[rotate,stroke-dasharray] duration-500 motion-reduce:transition-none [print-color-adjust:exact]";
const ink = "fill-foreground forced-colors:fill-[CanvasText]";
const say: GaugeLabels["valueText"] = (value, max) => (max === null ? value : `${value} of ${max}`);

/** One reading on an arc, with zones that say whether it is good. */
export const Gauge = forwardRef<HTMLElement, GaugeProps>(function Gauge(
  {
    value,
    label,
    showLabel = false,
    min = 0,
    max = 100,
    sweep = 240,
    indicator = "fill",
    bands = [],
    track = bands.length > 0 ? "bands" : "solid",
    target,
    targetLabel = "Target",
    ticks = false,
    size = "md",
    showValue = true,
    caption,
    noValueLabel = "No data",
    format,
    locale: given,
    labels,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const id = useId();
  const locale = useFormatLocale(given);
  const scale = measureScale({
    min,
    max,
    value,
    target,
    bands,
    ticks: ticks === true ? 5 : ticks || [],
  });
  const number = exactFormat([min, max], locale, format);
  const known = scale.fraction !== null && typeof value === "number";
  const text = known
    ? limitText(value, [0, min, max, target, ...bands.map((band) => band.to)], number)
    : noValueLabel;
  const half = sweep / 2;

  const angle = (at: number) => round(at * sweep - half);
  const stretch = (from: number, to: number, gap = 0) =>
    arcPath({ start: angle(from), end: angle(to), inner: INNER, outer: OUTER, gap });

  const tickSize = size === "sm" ? 16 : 13;
  const marks = scale.ticks.map((tick) => tick.value);
  // The number in the dial says the unit: at every mark it would only take the room.
  const bare: Intl.NumberFormatOptions | undefined =
    format?.style === "unit" && showValue ? { ...format, style: "decimal" } : format;
  const written =
    marks.length > 1 && !Array.isArray(ticks)
      ? tickTexts(marks, locale, bare)
      : marks.map(exactFormat([min, max], locale, bare).format);
  const numbers = scale.ticks.map((tick, i) => {
    const { x, y } = pointOnCircle(angle(tick.at), OUTER + 16);
    const anchor = x < -20 ? "end" : x > 20 ? "start" : "middle";
    const text = written[i] as string;
    // As far from the middle as the text may reach: a digit is over half as wide as it is high, and a K or an M wider.
    const reach = Math.abs(x) + text.length * tickSize * (anchor === "middle" ? 0.33 : 0.66);
    return { value: tick.value, x, y, anchor, text, reach } as const;
  });

  // Only what is drawn: the arc ends below the middle by as much as it goes past a half turn.
  const side = round(Math.max(OUTER + 14, ...numbers.map((n) => n.reach)));
  const top = -OUTER - (numbers.length > 0 ? 26 : 14);
  const below = Math.max(0, pointOnCircle(half, OUTER).y);
  const bottom = round(Math.max(below + 14, ...numbers.map((n) => n.y + 10)));
  const height = round(bottom - top);
  const place = (y: number) => `${round(((y - top) / height) * 100)}%`;
  // Where a needle never comes: under the dial, and in the gap of a wide one as near to the hub as it leaves room.
  const under = indicator === "needle";
  const lift = sweep === 240 ? round(((bottom - 44) / side) * 50) : 0;

  const parts =
    track === "bands" && scale.bands.length > 0
      ? scale.bands.map(({ start, end, band }) => ({
          start,
          end,
          tone: band ? tones[band.tone] : "stroke-muted",
        }))
      : track === "segments"
        ? Array.from({ length: 20 }, (_, i) => ({
            start: i / 20,
            end: (i + 1) / 20,
            tone: "stroke-muted",
          }))
        : [{ start: 0, end: 1, tone: "stroke-muted" }];

  const at = scale.fraction;
  const [from, to] =
    at === null ? [0, 0] : [Math.min(scale.origin, at), Math.max(scale.origin, at)];
  const band = scale.band?.label;
  const whole = min === 0 && format?.style !== "percent" ? number.format(max) : null;
  const said = [(labels?.valueText ?? say)(text, whole), band].filter(Boolean).join(", ");
  const goal = scale.target === null ? null : (target as number);
  const targetText =
    goal === null ? null : `${targetLabel} ${limitText(goal, [min, max, value], number)}`;
  const words = [targetText, caption].filter(Boolean).join(". ");
  const radius = (inner: number) => ({ transformOrigin: "0px 0px", rotate: `${inner}deg` });

  return usePart(
    "div",
    slot,
    cn(
      "@container flex w-full min-w-0 flex-col items-center gap-1 text-foreground text-sm",
      widths[size],
    ),
    {
      ...props,
      children: (
        <>
          <div data-slot={`${slot}-plot`} dir="ltr" className="relative w-full">
            <svg
              data-slot={`${slot}-dial`}
              aria-hidden="true"
              viewBox={`${-side} ${top} ${side * 2} ${height}`}
              className="block w-full overflow-visible"
            >
              {parts.map((part) => (
                <path
                  key={part.start}
                  data-slot={`${slot}-track`}
                  d={stretch(part.start, part.end, parts.length > 1 ? 2.5 : 0)}
                  className={cn(
                    "[print-color-adjust:exact] forced-colors:stroke-[CanvasText]",
                    part.tone.replace("stroke-", "fill-"),
                    "forced-colors:fill-[Canvas]",
                  )}
                />
              ))}
              {known && indicator === "fill" ? (
                <path
                  data-slot={`${slot}-fill`}
                  d={`M${pointOnCircle(-half, MID).x} ${pointOnCircle(-half, MID).y}A${MID} ${MID} 0 ${sweep > 180 ? 1 : 0} 1 ${pointOnCircle(half, MID).x} ${pointOnCircle(half, MID).y}`}
                  fill="none"
                  pathLength={100}
                  strokeWidth={parts.length > 1 && track === "bands" ? 8 : OUTER - INNER}
                  strokeDasharray={`0 ${round(from * 100)} ${round((to - from) * 100)} 200`}
                  className={cn(
                    turns,
                    track === "bands" ? "stroke-foreground" : "stroke-primary",
                    "forced-colors:stroke-[Highlight]",
                  )}
                />
              ) : null}
              {/* A mark at the end for a target beyond it would say another number than the words. */}
              {goal === null || goal < min || goal > max ? null : (
                <path
                  data-slot={`${slot}-target`}
                  d={`M0 ${-INNER + 5}V${-OUTER - 6}`}
                  strokeWidth={3}
                  className="stroke-foreground forced-colors:stroke-[CanvasText]"
                  style={radius(angle(scale.target as number))}
                />
              )}
              {known && indicator === "needle" ? (
                <g
                  data-slot={`${slot}-needle`}
                  className={turns}
                  style={radius(angle(at as number))}
                >
                  <path
                    data-slot={`${slot}-hand`}
                    d={`M-4 0L0 ${-INNER + 4}L4 0Z`}
                    className={ink}
                  />
                  <circle data-slot={`${slot}-hub`} r={7} className={ink} />
                </g>
              ) : null}
              {known && indicator === "marker" ? (
                <g
                  data-slot={`${slot}-marker`}
                  className={turns}
                  style={radius(angle(at as number))}
                >
                  <circle
                    data-slot={`${slot}-dot`}
                    cy={-MID}
                    r={13}
                    strokeWidth={3}
                    className={cn(ink, "stroke-card forced-colors:stroke-[Canvas]")}
                  />
                </g>
              ) : null}
              {known && scale.overflow ? (
                <path
                  data-slot={`${slot}-overflow`}
                  data-overflow={scale.overflow}
                  d={
                    scale.overflow === "above"
                      ? `M-5 ${-MID - 8}L7 ${-MID}L-5 ${-MID + 8}Z`
                      : `M5 ${-MID - 8}L-7 ${-MID}L5 ${-MID + 8}Z`
                  }
                  className={ink}
                  style={radius(scale.overflow === "above" ? half + 8 : -half - 8)}
                />
              ) : null}
              {numbers.map((tick) => (
                <text
                  key={tick.value}
                  data-slot={`${slot}-tick`}
                  x={tick.x}
                  y={tick.y}
                  fontSize={tickSize}
                  textAnchor={tick.anchor}
                  dominantBaseline="middle"
                  className="fill-muted-foreground"
                  suppressHydrationWarning
                >
                  {tick.text}
                </text>
              ))}
            </svg>
            {showValue || !known ? (
              <div
                data-slot={`${slot}-reading`}
                aria-hidden={known ? "true" : undefined}
                className={cn(
                  "pointer-events-none flex flex-col items-center text-center leading-tight",
                  // As high without a reading as with one.
                  under ? (bands.length > 0 ? "min-h-14" : "min-h-10") : "absolute inset-x-1/4",
                )}
                style={
                  under
                    ? { marginTop: `-${lift}%` }
                    : sweep === 180
                      ? { bottom: 0 }
                      : { top: place(-4), translate: "0 -35%" }
                }
              >
                <bdi
                  data-slot={`${slot}-value`}
                  className={
                    known
                      ? "max-w-[200%] whitespace-nowrap font-semibold tabular-nums"
                      : "wrap-anywhere max-w-full text-muted-foreground"
                  }
                  style={
                    known
                      ? {
                          // Between the two sides of the arc, which numbers round it make narrower.
                          fontSize: `clamp(0.75rem, ${round(9800 / side / Math.max(4, text.length))}cqi, 2rem)`,
                        }
                      : {}
                  }
                  suppressHydrationWarning
                >
                  {text}
                </bdi>
                {band ? (
                  <span
                    data-slot={`${slot}-zone`}
                    className="wrap-anywhere text-muted-foreground text-xs"
                  >
                    {band}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
          {showLabel ? (
            <span
              data-slot={`${slot}-label`}
              className="wrap-anywhere max-w-full text-center font-medium"
            >
              {label}
            </span>
          ) : null}
          {words ? (
            <p
              data-slot={`${slot}-caption`}
              id={id}
              className="wrap-anywhere max-w-full text-center text-muted-foreground text-xs"
              suppressHydrationWarning
            >
              <bdi>{words}</bdi>
            </p>
          ) : null}
        </>
      ),
    },
    ref,
    {
      // A meter has to have a number.
      role: known ? "meter" : "group",
      "aria-label": label,
      ...(words ? { "aria-describedby": id } : {}),
      ...(known
        ? {
            "aria-valuemin": min,
            "aria-valuemax": max,
            "aria-valuenow": scale.clamped ?? undefined,
            "aria-valuetext": said,
          }
        : {}),
      suppressHydrationWarning: true,
      "data-size": size,
    },
  );
});

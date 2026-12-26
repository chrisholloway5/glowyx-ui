"use client";

import { cn } from "cn";
import { type CSSProperties, type ForwardedRef, forwardRef, type ReactNode, useId } from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { exactFormat, round } from "../../lib/chart-utils.js";
import { secondScale } from "../../lib/linear-gauge-layout.js";
import { type MeasureBand, measureScale } from "../../lib/measure-scale.js";
import { LinearGaugeLabels, LinearGaugeScale, scalePlace } from "./linear-gauge-texts.js";

// Physical sides: left-1/2. With -translate-x-1/2, which is physical too, it centres.

export interface LinearGaugeValue {
  id: string;
  label: string;
  value: number | null;
}

export interface LinearGaugeOwnProps {
  /** The reading. Null for none, which shows the scale alone. */
  value?: number | null | undefined;
  /** Up to four readings on one scale, each with a pointer and a name, in place of `value`. */
  values?: readonly LinearGaugeValue[] | undefined;
  /** Accessible name of the gauge. */
  label: string;
  /** Default 0. */
  min?: number | undefined;
  /** Default 100. */
  max?: number | undefined;
  /** How values are written, such as `{ style: "unit", unit: "celsius" }`. */
  format?: Intl.NumberFormatOptions | undefined;
  /** The language of the numbers. Default the visitor's; on the server and in the first paint US English. */
  locale?: Intl.LocalesArgument | undefined;
  /** Default "horizontal". With `indicator="bulb"` always "vertical". */
  orientation?: "horizontal" | "vertical" | undefined;
  /** A pointer on the scale, a bar that fills it, or a thermometer. Default "marker", as always for several readings. */
  indicator?: "marker" | "fill" | "bulb" | undefined;
  /** Stretches of the scale that say what a reading means: `{ to, label, tone }`, each up to its `to`. */
  bands?: readonly MeasureBand[] | undefined;
  /** How strong the bands are. Default "soft". */
  variant?: "soft" | "solid" | undefined;
  /** A value to reach or to keep, marked by a diamond. */
  target?: number | null | undefined;
  /** Default "Target". */
  targetLabel?: string | undefined;
  /** About how many round numbers to mark, or which ones. Default 5. */
  ticks?: number | readonly number[] | undefined;
  /** Numbers at all marks that have room for one, at both ends, or nowhere. Default "all". */
  tickLabels?: "all" | "ends" | "none" | undefined;
  /** A second scale on the other side: each value times `factor` plus `offset`. */
  second?:
    | {
        format?: Intl.NumberFormatOptions | undefined;
        convert: { factor: number; offset: number };
      }
    | undefined;
  /** Whether the reading is written beside its pointer. Default true. */
  showValue?: boolean | undefined;
  /** Whether the bands and the target are named below the scale. Screen readers hear them in any case. Default true. */
  legend?: boolean | undefined;
  /** The track is 4, 8 or 12px thick, and a vertical gauge 8, 12 or 18rem high. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** Stands for a missing reading. Default "No data". */
  noValueLabel?: string | undefined;
  /** How a band is read out, with places for {label} and {to}. Default "{label} up to {to}". */
  bandText?: string | undefined;
}

export type LinearGaugeProps = Omit<LinearGaugeOwnProps, "value" | "values"> &
  (
    | { value: number | null; values?: undefined }
    | { value?: undefined; values: readonly LinearGaugeValue[] }
  ) &
  Omit<PartProps<"div">, "children" | "defaultValue">;

const slot = "linear-gauge";
const MOST = 4;

/** `foot` is in pixels at the usual text size, and grows with larger text. */
const sizes = {
  sm: {
    across: "h-(--glowyx-linear-gauge-track-size,--spacing(1))",
    along: "w-(--glowyx-linear-gauge-track-size,--spacing(1))",
    height: "min-h-32",
    rem: 8,
    track: "var(--glowyx-linear-gauge-track-size,0.25rem)",
    foot: 14,
  },
  md: {
    across: "h-(--glowyx-linear-gauge-track-size,--spacing(2))",
    along: "w-(--glowyx-linear-gauge-track-size,--spacing(2))",
    height: "min-h-48",
    rem: 12,
    track: "var(--glowyx-linear-gauge-track-size,0.5rem)",
    foot: 20,
  },
  lg: {
    across: "h-(--glowyx-linear-gauge-track-size,--spacing(3))",
    along: "w-(--glowyx-linear-gauge-track-size,--spacing(3))",
    height: "min-h-72",
    rem: 18,
    track: "var(--glowyx-linear-gauge-track-size,0.75rem)",
    foot: 28,
  },
} as const;

const tones = {
  soft: {
    neutral: "bg-muted-foreground/25",
    success: "bg-success/35",
    warning: "bg-warning/50",
    error: "bg-destructive/35",
  },
  solid: {
    neutral: "bg-muted-foreground/60",
    success: "bg-success",
    warning: "bg-warning",
    error: "bg-destructive",
  },
} as const;
const liquids = { ...tones.solid, neutral: "bg-muted-foreground", none: "bg-primary" } as const;

const box = "absolute [print-color-adjust:exact]";
const outlined = "forced-colors:border forced-colors:border-[CanvasText]";
const glide = "transition-all duration-300 motion-reduce:transition-none";
const ROUND = "calc(var(--radius) * 4)";
const diamond =
  "size-2 rotate-45 border-[1.5px] border-foreground bg-card forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]";

/** One reading, or a few, on a straight scale with marks, bands and pointers. */
export const LinearGauge = forwardRef<HTMLElement, LinearGaugeProps>(function LinearGauge(
  {
    value,
    values,
    label,
    min = 0,
    max = 100,
    format,
    locale: given,
    orientation = "horizontal",
    indicator = "marker",
    bands = [],
    variant = "soft",
    target,
    targetLabel = "Target",
    ticks = 5,
    tickLabels = "all",
    second,
    showValue = true,
    legend = true,
    size = "md",
    noValueLabel = "No data",
    bandText = "{label} up to {to}",
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const id = useId();
  const locale = useFormatLocale(given);
  const bulb = indicator === "bulb" && !values;
  const upright = orientation === "vertical" || bulb;
  const { across, along, height, rem, track, foot } = sizes[size];

  const scale = measureScale({ min, max, target, bands, ticks, value });
  const readings = (values ?? [{ id: "", label: "", value: value ?? null }])
    .slice(0, MOST)
    .map((reading) => ({
      ...reading,
      ...measureScale({ min, max, bands, value: reading.value }),
    }));
  const shown = readings.flatMap(({ fraction, value, ...reading }) =>
    fraction === null || value === null ? [] : [{ ...reading, value, at: fraction }],
  );
  const numbers = exactFormat([min, max, ...shown.map((reading) => reading.value)], locale, format);
  const other = secondScale({ min, max, ticks, marks: scale.ticks }, second?.convert);
  const secondNumbers = exactFormat(other.ends, locale, second?.format);
  const single = values ? undefined : shown[0];
  const banded = scale.bands.length > 0;
  const filled = single !== undefined && indicator !== "marker";

  const place = (at: number) => scalePlace(at, upright);
  const stretch = (from: number, to: number): CSSProperties => ({
    ...place(from),
    [upright ? "height" : "width"]: `${round((to - from) * 100)}%`,
  });
  const drawn = {
    slot,
    upright,
    length: rem,
    round: typeof ticks === "number",
    texts: tickLabels,
    locale,
  };

  const said = shown.map((reading) => ({
    ...reading,
    text: numbers.format(reading.value),
    secondText: second ? secondNumbers.format(other.of(reading.value)) : undefined,
  }));
  const pointers = said.map(({ id, at, label, text, secondText, band, clamped, overflow }) => {
    const says = {
      "aria-valuemin": min,
      "aria-valuemax": max,
      "aria-valuenow": clamped ?? undefined,
      "aria-valuetext": [text, secondText, band?.label].filter(Boolean).join(", "),
    };
    return {
      says,
      node: (
        <span
          key={id}
          data-slot={`${slot}-pointer`}
          data-overflow={overflow ?? undefined}
          {...(values ? { role: "meter", "aria-label": label, ...says } : {})}
          className={cn(
            box,
            glide,
            upright
              ? "left-1/2 -translate-x-1/2 translate-y-1/2"
              : cn(
                  "top-1/2 -translate-1/2",
                  // It stays inside the plot's margin.
                  overflow && (overflow === "above" ? "-translate-x-3/4" : "-translate-x-1/4"),
                ),
            overflow
              ? "size-4"
              : filled
                ? // The end of the fill is the mark.
                  "size-0"
                : cn(
                    "box-content rounded-full border-2 border-card bg-foreground bg-clip-padding forced-colors:border-[Canvas] forced-colors:bg-[CanvasText]",
                    upright ? "h-1" : "w-1",
                  ),
          )}
          style={{
            ...place(at),
            ...(overflow || filled
              ? {}
              : { [upright ? "width" : "height"]: `calc(${track} + 0.625rem)` }),
          }}
          suppressHydrationWarning
        >
          {overflow ? (
            <svg
              data-slot={`${slot}-arrow`}
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="block size-full fill-foreground stroke-2 stroke-card [paint-order:stroke] forced-colors:fill-[CanvasText] forced-colors:stroke-[Canvas]"
              style={{
                rotate: `${(overflow === "above" ? 0 : 180) - (upright ? 90 : 0)}deg`,
              }}
            >
              <path d="M4 2.5L13 8L4 13.5Z" strokeLinejoin="round" />
            </svg>
          ) : null}
        </span>
      ),
    };
  });

  const liquid = liquids[single?.band?.tone ?? "none"];
  const bar = (
    <div
      data-slot={`${slot}-track`}
      className={cn("relative shrink-0", upright ? along : across, bulb && "z-1")}
    >
      {banded ? (
        scale.bands.map(({ start, end, band }) => {
          const [first, last] = [start === 0 && !bulb ? ROUND : "1px", end === 1 ? ROUND : "1px"];
          return (
            <span
              key={start}
              data-slot={`${slot}-band`}
              data-tone={band?.tone}
              className={cn(
                box,
                outlined,
                upright ? "inset-x-0" : "inset-y-0",
                band ? tones[variant][band.tone] : "bg-muted",
              )}
              style={{
                ...stretch(start, end),
                // The gap to the next one.
                ...(end < 1
                  ? {
                      [upright ? "height" : "width"]: `calc(${round((end - start) * 100)}% - 2px)`,
                    }
                  : {}),
                borderRadius: upright
                  ? `${last} ${last} ${first} ${first}`
                  : `${first} ${last} ${last} ${first}`,
              }}
            />
          );
        })
      ) : (
        <span
          data-slot={`${slot}-band`}
          className={cn(box, outlined, "inset-0 bg-muted")}
          style={{ borderRadius: ROUND }}
        />
      )}
      {filled ? (
        <span
          data-slot={`${slot}-fill`}
          className={cn(
            box,
            glide,
            "forced-colors:bg-[Highlight]",
            // On bands it is a line of its own, which no tone hides.
            bulb ? liquid : banded ? "bg-foreground" : "bg-primary",
            upright
              ? banded && !bulb
                ? "inset-x-1/4"
                : "inset-x-0"
              : banded
                ? "inset-y-1/4"
                : "inset-y-0",
          )}
          style={{
            ...stretch(
              bulb ? 0 : Math.min(scale.origin, single.at),
              bulb ? single.at : Math.max(scale.origin, single.at),
            ),
            [upright ? "minHeight" : "minWidth"]: 2,
            borderRadius: bulb ? `${ROUND} ${ROUND} 0 0` : ROUND,
          }}
        />
      ) : null}
      {bulb ? (
        <span
          data-slot={`${slot}-foot`}
          className={cn(
            box,
            outlined,
            "left-1/2 -translate-x-1/2 rounded-full",
            single ? cn(liquid, "forced-colors:bg-[Highlight]") : "bg-muted",
          )}
          style={{
            width: `${foot / 16}rem`,
            height: `${foot / 16}rem`,
            top: `calc(100% - ${track} / 4)`,
          }}
        />
      ) : null}
      {scale.target === null ? null : (
        <span
          data-slot={`${slot}-target`}
          className={cn(
            box,
            diamond,
            upright ? "left-1/2 -translate-x-1/2 translate-y-1/2" : "top-1/2 -translate-1/2",
          )}
          style={place(scale.target)}
        />
      )}
      {pointers.map(({ node }) => node)}
    </div>
  );

  const empty = values ? values.length === 0 : !single;
  const missing = readings.filter(({ fraction }) => fraction === null);
  const targetText =
    scale.target === null ? null : `${targetLabel} ${numbers.format(target as number)}`;
  const gaps = values ? missing.map(({ label }) => `${label}: ${noValueLabel}`) : [];
  const words = [
    ...scale.bands.flatMap(({ band }) =>
      band
        ? [
            fillTemplate(bandText, {
              label: band.label,
              // A last band may go on without an end.
              to: numbers.format(Math.min(max, band.to)),
            }),
          ]
        : [],
    ),
    ...(targetText ? [targetText] : []),
    ...gaps,
    ...(empty && !showValue ? [noValueLabel] : []),
  ].join(", ");

  const keyed = (key: string, sample: ReactNode, text: string, strong = false) => (
    <span
      key={key}
      data-slot={`${slot}-key-item`}
      className={cn("flex min-w-0 items-center gap-1.5", strong && "font-medium text-foreground")}
    >
      {sample}
      <span
        data-slot={`${slot}-key-text`}
        className="wrap-anywhere min-w-0"
        suppressHydrationWarning
      >
        {text}
      </span>
    </span>
  );
  const keys = [
    ...scale.bands.flatMap(({ band, start }) =>
      band
        ? [
            keyed(
              `${start}`,
              <span
                data-slot={`${slot}-key-band`}
                className={cn(
                  "size-2.5 shrink-0 rounded-[calc(var(--radius)/4)] [print-color-adjust:exact]",
                  outlined,
                  tones[variant][band.tone],
                )}
              />,
              band.label,
              single?.band === band,
            ),
          ]
        : [],
    ),
    ...(targetText
      ? [
          keyed(
            "target",
            <span data-slot={`${slot}-key-target`} className={cn("mx-0.5 shrink-0", diamond)} />,
            targetText,
          ),
        ]
      : []),
    ...gaps.map((text) => keyed(text, null, text)),
  ];

  return usePart(
    "div",
    slot,
    cn(
      "relative flex min-w-0 break-inside-avoid flex-col gap-2 text-muted-foreground text-xs",
      // A vertical one is as wide as what is in it, so it never shrinks to nothing in a row.
      upright ? "w-fit max-w-full" : "@container w-full",
    ),
    {
      ...props,
      children: (
        <>
          <div
            data-slot={`${slot}-plot`}
            // A scale is never mirrored. Its texts are each on their own.
            dir="ltr"
            className={cn(
              "flex",
              upright
                ? cn("my-2 flex-1 flex-row-reverse justify-end gap-x-1", height)
                : "mx-1 flex-col gap-y-1",
            )}
            style={bulb ? { marginBottom: `${foot / 16}rem` } : undefined}
          >
            {showValue ? (
              <LinearGaugeLabels
                slot={slot}
                readings={said}
                upright={upright}
                named={values !== undefined}
                length={rem}
                empty={empty ? noValueLabel : undefined}
              />
            ) : null}
            <LinearGaugeScale
              {...drawn}
              name="second-"
              marks={other.marks}
              format={second?.format}
              numbers={secondNumbers}
            />
            {bar}
            <LinearGaugeScale
              {...drawn}
              name=""
              marks={scale.ticks}
              format={format}
              numbers={numbers}
            />
          </div>
          {legend && keys.length > 0 ? (
            <div
              data-slot={`${slot}-key`}
              aria-hidden="true"
              className={cn("flex min-w-0 flex-wrap gap-x-3 gap-y-1", !upright && "px-1")}
            >
              {keys}
            </div>
          ) : null}
          {words ? (
            <p
              data-slot={`${slot}-description`}
              id={id}
              className="sr-only"
              suppressHydrationWarning
            >
              {words}
            </p>
          ) : null}
        </>
      ),
    },
    ref,
    {
      // A meter has to have a number.
      role: values ? "figure" : single ? "meter" : "group",
      "aria-label": label,
      suppressHydrationWarning: true,
      ...(words ? { "aria-describedby": id } : {}),
      ...(single ? pointers[0]?.says : {}),
      "data-orientation": upright ? "vertical" : "horizontal",
      "data-size": size,
    },
  );
});

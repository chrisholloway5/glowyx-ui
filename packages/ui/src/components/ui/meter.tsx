"use client";

import { Meter as BaseMeter } from "@base-ui/react/meter";
import { Children, createContext, forwardRef, type ReactNode, useContext, useMemo } from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { labelClasses } from "../../lib/label-classes.js";
import { type MeasureBand, measureScale } from "../../lib/measure-scale.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";

export interface MeterOwnProps {
  /** The level, or `null` when it isn't known. One past an end fills or empties the bar, and is still written as it is. */
  value: number | null;
  /**
   * The colour. `"auto"` takes that of the band the value is in, and the brand's without a band or in a neutral one.
   * Default `"auto"`.
   */
  tone?: "auto" | Tone | undefined;
  /** 4, 8 or 12px high. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** One bar, or a row of pieces, as on a battery. Default `"solid"`. */
  track?: "solid" | "segments" | undefined;
  /** How many pieces `track="segments"` has, 50 at most. Default 10. */
  segments?: number | undefined;
  /**
   * What the levels mean, each band reaching from the one before it up to its `to`. The borders are small marks below the
   * bar, and the band's label is read out with the value.
   */
  bands?: readonly MeasureBand[] | undefined;
  /** Values to mark below the bar, such as a limit. */
  marks?: readonly number[] | undefined;
  /** Written and read out when there is no value. Default `"No data"`. */
  noValueLabel?: string | undefined;
  /** What a screen reader says for the value. Default the value as it is written, and the band's label. */
  getAriaValueText?:
    | ((formattedValue: string, value: number, band: MeasureBand | null) => string)
    | undefined;
}

/** A meter without a label inside it has to be named another way. */
type MeterName =
  | { children: ReactNode }
  | { children?: undefined; "aria-label": string }
  | { children?: undefined; "aria-labelledby": string };

export type MeterProps = MeterOwnProps &
  Omit<BaseMeter.Root.Props, keyof MeterOwnProps | "children"> &
  MeterName;

interface Reading {
  text: string;
  value: number | null;
  band: MeasureBand | null;
}
const ReadingContext = createContext<Reading>({ text: "", value: null, band: null });

const heights = {
  sm: "h-(--glowyx-meter-height,--spacing(1)) [--meter-half:calc(var(--glowyx-meter-height,--spacing(1))/2)]",
  md: "h-(--glowyx-meter-height,--spacing(2)) [--meter-half:calc(var(--glowyx-meter-height,--spacing(2))/2)]",
  lg: "h-(--glowyx-meter-height,--spacing(3)) [--meter-half:calc(var(--glowyx-meter-height,--spacing(3))/2)]",
} as const;

const headerClasses = [
  "flex items-start justify-between gap-3",
  // As in Progress: short of room the value wraps first, down to 5rem or its longest word, and only then the label.
  "[&>[data-slot=meter-value]:not(:only-child,[class*='w-'],[class*='flex-'],[class*='basis-'],[class*='grow'])]:max-w-max",
  "[&>[data-slot=meter-value]:not(:only-child,[class*='w-'],[class*='flex-'],[class*='basis-'],[class*='grow'])]:flex-[1_0_5rem]",
].join(" ");

/**
 * No corner of a piece takes more than half the height: where two at one side don't fit, a browser makes
 * all four smaller, and the first and the last piece had none left inside the row.
 */
const segmentCorners =
  "rounded-[min(calc(var(--radius)*0.2),var(--meter-half))] first:rounded-s-[min(calc(var(--radius)*4),var(--meter-half))] last:rounded-e-[min(calc(var(--radius)*4),var(--meter-half))]";

const pieceClasses = [
  "relative min-w-0 flex-1 overflow-hidden",
  // The fill is inside, and inherits this: the two colours are the value.
  "[print-color-adjust:exact]",
  "print:border print:border-input forced-colors:border forced-colors:border-[CanvasText]",
].join(" ");

/** Stripes on the card, so that a missing value never passes for an empty bar. */
const unknownClasses =
  "bg-card bg-[repeating-linear-gradient(-45deg,color-mix(in_oklab,var(--muted-foreground)_55%,transparent)_0_2px,transparent_2px_6px)] forced-colors:forced-color-adjust-none forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(-45deg,CanvasText_0_1px,transparent_1px_6px)]";

/**
 * The share of the way from empty to full, in whole percent. It says 0% and 100% only for these two: a disk with a little
 * left isn't full, and one with a little on it isn't empty.
 */
function percentOf(fraction: number): number {
  // Without the noise of a division, which would make 101% of a full one.
  const percent = Number((fraction * 100).toPrecision(12));
  const rounded = Math.round(percent);
  if (rounded === 0 || rounded === 100) return rounded + Math.sign(percent - rounded);
  return rounded;
}

/** A level within known limits, which goes up and down: a disk, a quota, a score. A task that ends is a Progress. */
export const Meter = forwardRef<HTMLDivElement, MeterProps>(function Meter(
  {
    value: given,
    min = 0,
    max = 100,
    format,
    locale,
    tone: toneProp = "auto",
    size = "md",
    track = "solid",
    segments = 10,
    bands,
    marks,
    noValueLabel = "No data",
    getAriaValueText,
    className,
    children,
    ...props
  },
  ref,
) {
  const formatLocale = useFormatLocale(locale);
  const {
    fraction,
    clamped,
    band,
    bands: stretches,
    ticks,
  } = measureScale({
    min,
    max,
    value: given,
    bands,
    ticks: marks,
  });
  // Also null where the limits leave no room for a value, such as 0 of 0.
  const value = clamped === null ? null : given;

  let text = noValueLabel;
  if (value !== null) {
    text = format
      ? new Intl.NumberFormat(formatLocale, format).format(value)
      : new Intl.NumberFormat(formatLocale, { style: "percent" }).format(
          percentOf((value - min) / (max - min)) / 100,
        );
  }
  const reading = useMemo(() => ({ text, value, band }), [text, value, band]);

  const bandTone = band && band.tone !== "neutral" ? band.tone : "brand";
  const tone = toneProp === "auto" ? bandTone : toneProp;
  const pieces = track === "segments" ? Math.min(50, Math.max(1, Math.round(segments) || 1)) : 1;
  /** Where one band ends and another begins, without the ends of the bar. */
  const borders = stretches.slice(1).map(({ start }) => start);

  // Without a number there is no meter to a screen reader, whose role must have one: a group with its name and the words.
  const role =
    value === null
      ? ({
          role: "group",
          "aria-valuenow": undefined,
          "aria-valuemin": undefined,
          "aria-valuemax": undefined,
          "aria-valuetext": undefined,
        } as const)
      : undefined;

  return (
    <ReadingContext.Provider value={reading}>
      <BaseMeter.Root
        ref={ref}
        data-slot="meter"
        data-size={size}
        data-tone={value === null ? undefined : tone}
        suppressHydrationWarning
        value={clamped ?? min}
        min={min}
        max={max}
        getAriaValueText={() =>
          value === null
            ? text
            : (getAriaValueText?.(text, value, band) ?? (band ? `${text}, ${band.label}` : text))
        }
        className={mergeClassName(
          [
            "relative flex w-full flex-col gap-2",
            toneRing[tone],
            // Base UI's helper for a meter's name, which has a letter in it that a group would read out.
            value === null ? "[&>[role=presentation]:last-child]:hidden" : "",
          ],
          className,
        )}
        {...props}
        {...role}
      >
        {Children.toArray(children).length > 0 ? (
          <div data-slot="meter-header" className={headerClasses}>
            {children}
          </div>
        ) : null}
        {value === null ? (
          <span data-slot="meter-no-value" className="sr-only">
            {noValueLabel}
          </span>
        ) : null}
        <div data-slot="meter-scale" className="flex flex-col gap-0.5">
          <BaseMeter.Track data-slot="meter-track" className={`flex gap-0.5 ${heights[size]}`}>
            {Array.from({ length: pieces }, (_, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a piece is its place
                key={i}
                data-slot="meter-piece"
                className={`${pieceClasses} ${pieces > 1 ? segmentCorners : "rounded-[calc(var(--radius)*4)]"} ${fraction === null ? unknownClasses : "bg-muted print:bg-transparent"}`}
              >
                {fraction !== null && fraction * pieces > i ? (
                  <span
                    data-slot="meter-indicator"
                    className="absolute inset-y-0 start-0 min-w-0.5 rounded-[inherit] bg-(--glowyx-tone) transition-[width] duration-150 motion-reduce:transition-none forced-colors:bg-[Highlight]"
                    style={{
                      width: `${Number((Math.min(1, fraction * pieces - i) * 100).toFixed(2))}%`,
                    }}
                  />
                ) : null}
              </span>
            ))}
          </BaseMeter.Track>
          {borders.length + ticks.length > 0 ? (
            <div data-slot="meter-marks" aria-hidden="true" className="relative h-1.5">
              {borders.map((at) => (
                <span
                  key={`band ${at}`}
                  data-slot="meter-band-mark"
                  className="absolute top-0 h-1 w-px bg-muted-foreground forced-colors:bg-[CanvasText] [print-color-adjust:exact]"
                  style={{ insetInlineStart: `calc((100% - 1px) * ${at})` }}
                />
              ))}
              {ticks.map(({ value: mark, at }) => (
                <span
                  key={mark}
                  data-slot="meter-mark"
                  className="absolute top-0 h-1.5 w-0.5 bg-foreground forced-colors:bg-[CanvasText] [print-color-adjust:exact]"
                  style={{ insetInlineStart: `calc((100% - 2px) * ${at})` }}
                />
              ))}
            </div>
          ) : null}
        </div>
      </BaseMeter.Root>
    </ReadingContext.Provider>
  );
});

export type MeterLabelProps = BaseMeter.Label.Props;

/** Names the meter. */
export const MeterLabel = forwardRef<HTMLSpanElement, MeterLabelProps>(function MeterLabel(
  { className, ...props },
  ref,
) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Meter.Label names the meter through the root's context
    <BaseMeter.Label
      ref={ref}
      data-slot="meter-label"
      // A name without spaces, such as a file's, wraps and leaves the value its place.
      className={mergeClassName([labelClasses, "min-w-0 wrap-anywhere"], className)}
      {...props}
    />
  );
});

export interface MeterValueOwnProps {
  /**
   * Writes something else than the formatted value, such as "36 of 50 GB". `value` and `band` are null when there is none;
   * the formatted value is then the `noValueLabel`.
   */
  children?:
    | ((formattedValue: string, value: number | null, band: MeasureBand | null) => ReactNode)
    | undefined;
}

export type MeterValueProps = MeterValueOwnProps & Omit<BaseMeter.Value.Props, "children">;

/** The value as text: the true one, also past the limits. Screen readers have it from the meter itself. */
export const MeterValue = forwardRef<HTMLSpanElement, MeterValueProps>(function MeterValue(
  { className, children, ...props },
  ref,
) {
  const { text, value, band } = useContext(ReadingContext);
  return (
    <BaseMeter.Value
      ref={ref}
      data-slot="meter-value"
      className={mergeClassName(
        // The label's line height, so that their first lines stand on one baseline.
        "text-end text-muted-foreground text-sm leading-snug tabular-nums",
        className,
      )}
      {...props}
    >
      {/* Base UI hands on the value held between the limits, and ours is the true one. In a bdi, or "7 of 10" would begin
          with its "of" in a right-to-left page. */}
      {() => <bdi suppressHydrationWarning>{children ? children(text, value, band) : text}</bdi>}
    </BaseMeter.Value>
  );
});

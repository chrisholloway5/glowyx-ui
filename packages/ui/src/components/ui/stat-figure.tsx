"use client";

import type { CSSProperties } from "react";
import { NumberText, type NumberTextOwnProps } from "./number-text.js";

export interface StatFigureProps
  extends Pick<NumberTextOwnProps, "value" | "format" | "unit" | "locale"> {
  /** What a screen reader reads when there is no number. */
  noValueLabel: string;
}

/**
 * The width of the box, in rem, under which a figure of so many signs is shortened: there it wouldn't
 * fit at 1rem, its smallest size. Whole classes, since Tailwind only writes those it finds, and none
 * without a condition: the prebuilt stylesheet leaves out `hidden` and `inline`.
 */
const steps = [
  { signs: 11, full: "", short: undefined },
  { signs: 14, full: "@max-[8.7rem]:hidden", short: "@min-[8.7rem]:hidden" },
  { signs: 18, full: "@max-[11.2rem]:hidden", short: "@min-[11.2rem]:hidden" },
  { signs: 24, full: "@max-[14.9rem]:hidden", short: "@min-[14.9rem]:hidden" },
  { signs: 34, full: "@max-[21rem]:hidden", short: "@min-[21rem]:hidden" },
] as const;

// Physical sides: text-right text-left. A number has a direction of its own, always left to right, so
// its start and end are the wrong way round in a page from right to left.
const sides =
  "rtl:group-data-[align=start]/stat:text-right rtl:group-data-[align=end]/stat:text-left";

/** From the Stat's size down to 1rem, as wide as the box lets it be. A digit is about 0.6em wide. */
const fits =
  "text-[length:clamp(1rem,100cqi_/_(var(--glowyx-stat-signs)_*_0.62),var(--glowyx-stat-size,1.875rem))]";

/**
 * The number of a StatValue: as large as its box allows, and shortened ("1.2M") where even small
 * letters are too wide. A screen reader always reads it in full.
 */
export function StatFigure({ value, format, unit, locale, noValueLabel }: StatFigureProps) {
  return (
    <NumberText
      value={value}
      format={format}
      unit={unit}
      locale={locale}
      className={`block [&>[data-slot=number-text-value]]:block ${sides}`}
      fallback={
        <span data-slot="stat-no-value" className="relative">
          <span aria-hidden="true">{"\u2013"}</span>
          <span data-slot="stat-no-value-label" className="sr-only">
            {noValueLabel}
          </span>
        </span>
      }
      parts={(parts) => {
        const text = parts.map((part) => part.value).join("");
        const step = steps.find(({ signs }) => text.length <= signs) ?? steps[4];
        return (
          <span
            data-slot="stat-figure"
            // A box that asks its own width has none by its content, and would vanish in a row that goes
            // by it. The second class says how wide it would like to be, and a hair
            // more, as widths are rounded.
            className="@container block [contain-intrinsic-inline-size:calc(var(--glowyx-stat-signs)_*_0.62_*_var(--glowyx-stat-size,1.875rem)_+_1px)]"
            style={{ "--glowyx-stat-signs": text.length } as CSSProperties}
            suppressHydrationWarning
          >
            <span
              data-slot="stat-figure-full"
              className={`${fits} ${step.full}`}
              suppressHydrationWarning
            >
              {text}
            </span>
            {step.short && (
              <span data-slot="stat-figure-short" title={text} className={step.short}>
                <NumberText
                  compact
                  value={value}
                  format={{ ...format, maximumFractionDigits: 1, minimumFractionDigits: 0 }}
                  unit={unit}
                  locale={locale}
                  label={null}
                  // A unit of several words is as long as before, and goes on in the next line.
                  className="wrap-break-word whitespace-normal text-xl"
                />
              </span>
            )}
          </span>
        );
      }}
    />
  );
}

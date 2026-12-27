"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef } from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import type { TimeValue } from "../../lib/chart-time.js";
import { budgetPoints, type ErrorBudgetOptions, errorBudget } from "../../lib/error-budget-math.js";
import { Meter } from "../ui/meter.js";
import type { ChartFigureProps } from "./chart-figure.js";
import { ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartLines } from "./chart-lines.js";

export interface ErrorBudgetLabels {
  left: string;
  even: string;
  time: string;
  used: (share: string, amount: string, allowed: string) => string;
  goneAt: (date: string) => string;
  wasGone: (date: string) => string;
  lasts: string;
  early: string;
  over: (amount: string) => string;
  none: string;
  burn: (hours: string, rate: string) => string;
  fast: string;
  /** Stands at the line where the budget is used up. */
  mark: string;
  requests: (count: string) => string;
}

export interface ErrorBudgetChartOwnProps
  extends Omit<ChartFigureProps, "animate" | "format">,
    Omit<ErrorBudgetOptions, "now"> {
  /** Up to when to reckon. Default the time of the last point. */
  now?: TimeValue | undefined;
  /** Whose calendar the dates show, as an IANA name. Default "UTC". */
  timeZone?: string | undefined;
  /** The other words. Default English. */
  labels?: Partial<ErrorBudgetLabels> | undefined;
}

export type ErrorBudgetProps = ErrorBudgetChartOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "error-budget";
// The frame keeps its plot to the figure's height: here each gets the room it needs instead.
const grows =
  "[&_[data-slot=error-budget-stage]]:basis-auto! [&_[data-slot=error-budget-stage-grid]]:grid-rows-[auto_auto]";
const plots = {
  sm: "[&_[data-slot=error-budget-view]]:h-28",
  md: "[&_[data-slot=error-budget-view]]:h-48",
  lg: "[&_[data-slot=error-budget-view]]:h-72",
} as const;
const words: ErrorBudgetLabels = {
  left: "Budget left",
  even: "Even pace",
  time: "Time",
  used: (share, amount, allowed) => `${share} used: ${amount} of ${allowed}`,
  goneAt: (date) => `gone on ${date} at this pace`,
  wasGone: (date) => `used up on ${date}`,
  lasts: "lasts the window at this pace",
  early: "too early to tell how fast it goes",
  over: (amount) => `over by ${amount}`,
  none: "No failure is allowed",
  burn: (hours, rate) => `Last ${hours}: ${rate} times the even pace`,
  fast: "Burning fast",
  mark: "Used up",
  requests: (count) => `${count} requests`,
};

/** How much failure a month allows, how much is used, how fast it goes, and when it will be gone. */
export const ErrorBudget = forwardRef<HTMLElement, ErrorBudgetProps>(function ErrorBudget(
  {
    target,
    window,
    points,
    now = points.at(-1)?.at,
    unit = "minutes",
    burn,
    timeZone = "UTC",
    labels: givenLabels,
    locale: given,
    indexLabel,
    summary = false,
    size = "md",
    className,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  const labels = { ...words, ...givenLabels };
  const options = { target, window, points, now, unit, ...(burn ? { burn } : {}) };
  const budget = errorBudget(options);
  const { start, end, until, within } = budgetPoints(options);

  const count = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const minutes = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "minute",
    maximumFractionDigits: 1,
  });
  const hours = new Intl.NumberFormat(locale, { style: "unit", unit: "hour" });
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone });
  const amount = (n: number) =>
    unit === "minutes" ? minutes.format(n) : labels.requests(count.format(n));

  const share = budget.allowed > 0 ? budget.used / budget.allowed : budget.used > 0 ? 1 : 0;
  const gone = budget.used > 0 && budget.left <= 0;
  const sentence = [
    budget.allowed > 0
      ? labels.used(percent.format(share), amount(budget.used), amount(budget.allowed))
      : labels.none,
    budget.left < 0 ? labels.over(amount(-budget.left)) : "",
    budget.goneAt !== null
      ? (gone ? labels.wasGone : labels.goneAt)(date.format(budget.goneAt))
      : budget.early
        ? labels.early
        : budget.allowed > 0
          ? labels.lasts
          : "",
  ]
    .filter(Boolean)
    .join(", ");

  // The share that is left after each point, and the even pace from all of it to none.
  const even = (at: number) => (end > start ? (end - at) / (end - start) : 0);
  let spent = 0;
  const data =
    within.length === 0
      ? []
      : [
          { at: start, left: 1 as number | null, even: 1 },
          ...within.map((p) => {
            spent += p.bad;
            const left =
              budget.allowed > 0 ? (budget.allowed - spent) / budget.allowed : spent > 0 ? 0 : 1;
            return { at: p.at, left, even: even(p.at) };
          }),
          ...(until < end ? [{ at: end, left: null, even: 0 }] : []),
        ];

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot={slot}
      // The words and the bar stand above the plot, so the figure grows and the plot has the height of the size.
      size={size}
      className={cn("h-auto w-full", grows, plots[size], className)}
      locale={locale}
      summary={summary}
      indexLabel={indexLabel ?? labels.time}
      data={data}
      index="at"
      indexScale="time"
      timeZone={timeZone}
      format={{ style: "percent", maximumFractionDigits: 0 }}
      series={[
        { key: "left", label: labels.left },
        { key: "even", label: labels.even, color: "var(--muted-foreground)" },
      ]}
      annotations={
        budget.goneAt === null
          ? []
          : [{ type: "line", axis: "index", at: budget.goneAt, label: labels.mark, tone: "error" }]
      }
    >
      <ChartPlot>
        <ChartLines />
      </ChartPlot>
      <div
        data-slot={`${slot}-head`}
        className="flex min-w-0 flex-col gap-2 text-sm [grid-area:above]"
      >
        <p
          data-slot={`${slot}-sentence`}
          className="wrap-anywhere font-medium"
          suppressHydrationWarning
        >
          {sentence}
        </p>
        <Meter
          aria-label={props.label}
          value={Math.min(100, share * 100)}
          tone={gone ? "error" : budget.pace > 1 ? "warning" : "success"}
          getAriaValueText={() => sentence}
        />
        <ul data-slot={`${slot}-burns`} className="flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-xs">
          {budget.burn.map(({ over, rate, warn }) => (
            <li
              key={over}
              data-slot={`${slot}-burn`}
              data-warn={warn ? "" : undefined}
              className={cn(
                "wrap-anywhere min-w-0 text-muted-foreground",
                warn && "rounded-sm border border-destructive px-1 font-medium text-foreground",
              )}
              suppressHydrationWarning
            >
              {warn ? `${labels.fast}. ` : ""}
              {labels.burn(hours.format(over), count.format(rate))}
            </li>
          ))}
        </ul>
      </div>
    </ChartFrame>
  );
});

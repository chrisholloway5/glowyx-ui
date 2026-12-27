"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, useRef, useState } from "react";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { colorOf, exactFormat, round } from "../../lib/chart-utils.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";
import { ChartLegend } from "./chart-legend.js";

export interface ProgressRingGoal {
  /** Tells it apart from the others, also when the data changes. */
  id: string;
  label: string;
  /** How much is done. Null for nothing known, which is not the same as 0. */
  value: number | null;
  /** How much closes the ring. Zero or less is no goal: the track is then dashed. */
  goal: number;
  /** Any CSS colour. Default the chart colour of its place. */
  color?: string | undefined;
  /** Written after the numbers, such as "steps". */
  unit?: string | undefined;
  /** How this ring's numbers are written. Default the chart's `format`. */
  format?: Intl.NumberFormatOptions | undefined;
}

export interface ProgressRingOwnProps extends Omit<ChartFigureProps, "size"> {
  /** The goals, the outermost ring first. Of more than four, the first four are drawn and all are listed. */
  rings: readonly ProgressRingGoal[];
  /** The ring is 3, 7 or 12rem wide. The smallest has no text in it. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** Default "md". */
  thickness?: "thin" | "md" | "thick" | undefined;
  /** Names, values and shares beside the ring or below it. Without them a single ring is a meter. Default "end". */
  legend?: "end" | "bottom" | "none" | undefined;
  /** What stands in the middle of a single ring. Default "share". */
  center?: "share" | "value" | "none" | undefined;
  /** What a ring does past its goal: goes round again, or stays closed. Default "overlap". */
  over?: "overlap" | "stop" | undefined;
  /** How a value and its goal are written, with places for {value}, {goal} and {unit}. Default "{value} of {goal} {unit}". */
  valueText?: string | undefined;
  /** Stands for the share of a ring whose goal is zero. Default "No goal". */
  noGoalLabel?: string | undefined;
  /** What a screen reader hears of several rings, with places for {reached} and {count}. Default "{reached} of {count} goals reached.". */
  reachedText?: string | undefined;
  /** Headers of the table, after `indexLabel`. Default "Value", "Goal" and "Share". */
  valueLabel?: string | undefined;
  goalLabel?: string | undefined;
  shareLabel?: string | undefined;
}

export type ProgressRingProps = ProgressRingOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "progress-ring";
/** More rings than this leave none of them room. */
const MOST = 4;
/** From here on a ring looks the same, and the number tells the rest. */
const MOST_LAPS = 3;
/** The least radius of the hole. */
const HOLE = 6;

// All measures are of a drawing 100 wide. In a small one a gap and the edge of a head take more of it, to stay a pixel.
const sizes = {
  sm: { width: "w-(--glowyx-progress-ring-width,--spacing(12))", gap: 3.2, edge: 2.4 },
  md: { width: "w-(--glowyx-progress-ring-width,--spacing(28))", gap: 2.5, edge: 1.5 },
  lg: { width: "w-(--glowyx-progress-ring-width,--spacing(48))", gap: 2, edge: 1.1 },
} as const;
const strokes = { thin: 4, md: 7.5, thick: 12 } as const;

const arcClasses =
  "fill-none stroke-(--chart-color) [stroke-linecap:round] forced-colors:stroke-[CanvasText]";

/** One ring. `share` is what to draw of it, or null for its track alone. */
function Ring({
  share,
  goal,
  radius,
  width,
  edge,
}: {
  share: number | null;
  goal: boolean;
  radius: number;
  width: number;
  edge: number;
}) {
  const length = 2 * Math.PI * radius;
  const circle = { cx: 50, cy: 50, r: round(radius), strokeWidth: round(width) };
  // From the top, where a circle's own dashes begin at 3 o'clock.
  const dash = (part: number) => ({
    transform: "rotate(-90 50 50)",
    strokeDasharray: `${round(part)} ${round(length - part)}`,
  });
  const lap = (share ?? 0) > 1 ? (share as number) % 1 : null;
  /** The round end `ahead` of the head by some units along the ring. */
  const end = (ahead: number) => (
    <circle
      cx={50}
      cy={round(50 - radius)}
      r={round(width / 2)}
      transform={`rotate(${round((ahead / radius) * (180 / Math.PI))} 50 50)`}
    />
  );
  return (
    <>
      <circle
        data-slot={`${slot}-track`}
        {...circle}
        // Longer dashes than gaps, so that it still reads as a ring.
        strokeDasharray={goal ? undefined : "3 2.5"}
        strokeOpacity={goal ? 0.16 : 0.45}
        className="fill-none stroke-(--chart-color) forced-colors:stroke-[CanvasText] forced-colors:[stroke-opacity:1] forced-colors:[stroke-width:1]"
      />
      {share === null ? null : (
        <circle
          data-slot={`${slot}-arc`}
          {...circle}
          // Short of the goal, its round ends never meet: a ring that isn't full shows a gap.
          {...(share < 1 ? dash(Math.min(share * length, length - width - edge)) : {})}
          className={arcClasses}
        />
      )}
      {lap === null ? null : (
        <>
          {/* What lies ahead of the head: an edge in the card's colour, and a shadow before it. */}
          <g data-slot={`${slot}-head`} transform={`rotate(${round(lap * 360)} 50 50)`}>
            <g data-slot={`${slot}-shadow`} className="fill-black/15 forced-colors:hidden">
              {end(edge * 3.2)}
              {end(edge * 2.3)}
            </g>
            <g data-slot={`${slot}-edge`} className="fill-card forced-colors:fill-[Canvas]">
              {end(edge)}
            </g>
          </g>
          <circle
            data-slot={`${slot}-lap`}
            {...circle}
            {...dash(lap * length)}
            className={arcClasses}
          />
        </>
      )}
    </>
  );
}

/** Goals as rings that close, and go round again past 100%. */
export const ProgressRing = forwardRef<HTMLElement, ProgressRingProps>(function ProgressRing(
  {
    rings,
    size = "md",
    thickness = "md",
    legend = "end",
    center = "share",
    over = "overlap",
    valueText = "{value} of {goal} {unit}",
    noGoalLabel = "No goal",
    reachedText = "{reached} of {count} goals reached.",
    indexLabel = "Name",
    valueLabel = "Value",
    goalLabel = "Goal",
    shareLabel = "Share",
    noValueLabel = "No data",
    format,
    locale: given,
    animate,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const [hovered, setHovered] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const goals = rings.map((ring, index) => {
    const value = ring.value !== null && Number.isFinite(ring.value) ? ring.value : null;
    const goal = ring.goal > 0 && Number.isFinite(ring.goal) ? ring.goal : null;
    const number = exactFormat([value, goal], locale, ring.format ?? format);
    const part = value === null || goal === null ? null : value / goal;
    // Ten times 0.1 is a hair less than 1, and closes the ring all the same.
    const share = part !== null && Math.abs(part - 1) < 1e-9 ? 1 : part;
    const unit = ring.unit ?? "";
    // Without the value's place, what goes under the number in the middle.
    const say = (template: string) =>
      fillTemplate(template, {
        value: value === null ? "" : number.format(value),
        goal: goal === null ? "" : number.format(goal),
        unit,
      }).trim();
    const template = goal === null ? "{value} {unit}" : valueText;
    // Cut and not rounded: 99.6% isn't a goal that is reached, and a little isn't nothing.
    const whole = share === null ? 0 : Math.trunc(share * 100 + Math.sign(share) * 1e-9) / 100 + 0;
    return {
      ...ring,
      value,
      goal,
      share,
      whole,
      color: seriesStyle(index, ring.color).color,
      number: value === null ? noValueLabel : number.format(value),
      note: value === null ? "" : say(template.replace("{value}", "")),
      valueText: value === null ? noValueLabel : say(template),
      goalText: goal === null ? noGoalLabel : `${number.format(goal)} ${unit}`.trim(),
      shareText:
        goal === null
          ? noGoalLabel
          : share === null
            ? ""
            : share > 0 && whole === 0
              ? `<${percent.format(0.01)}`
              : percent.format(whole),
    };
  });

  const drawn = goals.slice(0, MOST);
  const most = over === "stop" ? 1 : MOST_LAPS;
  const { values, reveal } = useChartMotion(
    [drawn.map(({ share }) => (share === null ? null : Math.min(most, Math.max(0, share))))],
    { ref: boxRef, series: ["share"], keys: drawn.map(({ id }) => id), animate, duration: 300 },
  );

  const { width, gap, edge } = sizes[size];
  const count = Math.max(1, drawn.length);
  const stroke = Math.min(strokes[thickness], (50 - HOLE - (count - 1) * gap) / count);

  const single = goals.length === 1 ? goals[0] : undefined;
  const share = single?.share ?? null;
  const isMeter = legend === "none" && single !== undefined && share !== null;
  const byKey = (text: (goal: (typeof goals)[number]) => string) =>
    Object.fromEntries(goals.map((goal) => [goal.id, text(goal)]));
  const asShare = center === "share" && share !== null;
  const headline = asShare ? single?.shareText : single?.number;
  const note = asShare ? "" : single?.note;
  // A ring by itself is as wide as itself, so that it can stand in a table row.
  const alone = legend === "none" && !props.showLabel;

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      classes={alone ? cn(width, "max-w-full") : undefined}
      empty={goals.length === 0}
      summaryText={
        single
          ? undefined
          : fillTemplate(reachedText, {
              reached: goals.filter((goal) => (goal.share ?? 0) >= 1).length,
              count: goals.length,
            })
      }
      table={
        // The legend is a table itself, and a meter says it all.
        legend === "none" && !isMeter
          ? {
              head: [indexLabel, valueLabel, goalLabel, shareLabel],
              rows: goals.map((goal) => ({
                header: goal.label,
                cells: [
                  `${goal.number} ${goal.value === null ? "" : (goal.unit ?? "")}`.trim(),
                  goal.goalText,
                  goal.goal === null ? "" : goal.shareText,
                ],
              })),
            }
          : undefined
      }
      handle={{
        label: props.label,
        rows: goals.map(({ label }) => label),
        visible: goals.map((_, row) => row),
        values: [goals.map(({ value }) => value), goals.map(({ goal }) => goal)],
        series: [valueLabel, goalLabel].map((label, index) => ({
          ...seriesStyle(index),
          key: ["value", "goal"][index] as string,
          label,
          index,
          hidden: false,
          dimmed: false,
          muted: false,
          axis: "start",
          swatch: "dot",
        })),
        show: (row) => setHovered(goals[row]?.id ?? null),
        hide: () => setHovered(null),
      }}
    >
      <div
        data-slot={`${slot}-body`}
        className={cn(
          "flex min-w-0 items-center gap-y-3",
          legend === "end" ? "flex-wrap gap-x-5" : "flex-col",
        )}
      >
        <div
          ref={boxRef}
          data-slot={`${slot}-box`}
          data-size={size}
          className={cn("@container relative max-w-full shrink-0", alone ? "w-full" : width)}
          suppressHydrationWarning
          {...(isMeter
            ? {
                role: "meter",
                "aria-label": single.label,
                "aria-valuemin": 0,
                "aria-valuemax": 100,
                "aria-valuenow": Math.min(100, Math.max(0, Math.round(single.whole * 100))),
                "aria-valuetext": `${single.valueText}, ${single.shareText}`,
              }
            : {})}
        >
          <svg
            data-slot={`${slot}-svg`}
            aria-hidden="true"
            viewBox="0 0 100 100"
            // The glow of a closed ring goes over the edge.
            className="block aspect-square w-full overflow-visible"
          >
            {drawn.map(({ id, color, goal }, i) => {
              const part = values[0]?.[i] ?? null;
              const closed = part !== null && part >= 1;
              return (
                <g
                  key={id}
                  data-slot={`${slot}-ring`}
                  data-closed={closed ? "" : undefined}
                  data-dimmed={
                    hovered !== null && hovered !== id && drawn.some((one) => one.id === hovered)
                      ? ""
                      : undefined
                  }
                  className={cn(
                    "transition-opacity duration-150 data-dimmed:opacity-35 motion-reduce:transition-none",
                    // In light mode its strength is 0, and so is its colour.
                    closed &&
                      "[filter:drop-shadow(0_0_calc(2.5px*var(--glow-dark,0))_color-mix(in_oklab,var(--chart-color)_calc(50%*var(--glow-dark,0)),transparent))] print:[filter:none] forced-colors:[filter:none]",
                  )}
                  style={colorOf(color)}
                >
                  <Ring
                    share={part === null ? null : part * reveal}
                    goal={goal !== null}
                    radius={50 - stroke / 2 - i * (stroke + gap)}
                    width={stroke}
                    edge={edge}
                  />
                </g>
              );
            })}
          </svg>
          {single && center !== "none" && size !== "sm" ? (
            <div
              data-slot={`${slot}-center`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
            >
              <bdi
                data-slot={`${slot}-center-value`}
                className="whitespace-nowrap font-semibold text-foreground leading-tight tabular-nums"
                // By its length, so that it stays inside the hole.
                style={{
                  fontSize: `min(2.25rem, ${round(96 / Math.max(4, (headline as string).length))}cqi)`,
                }}
                suppressHydrationWarning
              >
                {headline}
              </bdi>
              {note ? (
                <span
                  data-slot={`${slot}-center-note`}
                  className="line-clamp-2 max-w-[62%] wrap-anywhere text-[length:min(0.75rem,10cqi)] text-muted-foreground"
                  suppressHydrationWarning
                >
                  {note}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
        {legend === "none" ? null : (
          <ChartLegend
            series={goals.map(({ id, label, color }, i) => ({
              key: id,
              label,
              // One that isn't drawn has no colour to match.
              color: i < MOST ? color : "transparent",
            }))}
            swatch="dot"
            values={byKey((goal) => goal.valueText)}
            shares={byKey((goal) => goal.shareText)}
            label={indexLabel}
            valueLabel={valueLabel}
            shareLabel={shareLabel}
            onItemHover={setHovered}
            placement={legend}
            className={cn(
              // It is short, so it never scrolls by itself.
              "max-h-none max-w-full @sm:max-w-full",
              // Below the ring where it hasn't 10rem beside it. Beside it, a name breaks between words, but for one that
              // is wider than the ring and the numbers leave.
              legend === "end" &&
                "flex-1 basis-40 p-0 @sm:[&_[data-slot=chart-legend-label]]:max-w-[max(6rem,100cqi-22rem)] @sm:[&_[data-slot=chart-legend-label]]:wrap-break-word",
            )}
          />
        )}
      </div>
    </ChartFigure>
  );
});

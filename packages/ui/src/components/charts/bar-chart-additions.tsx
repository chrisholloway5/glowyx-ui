"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode, useContext, useState } from "react";
import {
  ChartContext,
  type ChartFrameView,
  ChartGroupContext,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { longestText } from "../../lib/chart-axis-math.js";
import { seriesStyle, toneStyle } from "../../lib/chart-marks.js";
import { tooltipLines } from "../../lib/chart-tooltip-lines.js";
import {
  type ChartSeries,
  colorOf,
  exactFormat,
  labelOf,
  readValue,
  round,
} from "../../lib/chart-utils.js";
import { ChartBarLabel, type ChartBarLabels, ChartBars } from "./chart-bars.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";

/** What Bar Chart hands over when it is asked for more than plain bars. Its own file says what each prop does. */
export interface FramedBarsProps
  extends Omit<ChartBaseProps<object>, "idKey">,
    Omit<
      PartProps<"figure">,
      "children" | "defaultValue" | Exclude<keyof ChartBaseProps<object>, "idKey">
    > {
  data: readonly object[];
  index: string;
  series: readonly ChartSeries[];
  idKey?: string | undefined;
  orientation?: "vertical" | "horizontal" | undefined;
  labels?: ChartBarLabels | undefined;
  highlight?: string | readonly string[] | null | undefined;
  colorBy?: "series" | "sign" | "row" | undefined;
  track?: boolean | undefined;
  goalKey?: string | undefined;
  goalLabel?: string | undefined;
  reachedLabel?: string | undefined;
  compareKey?: string | undefined;
  compareLabel?: string | undefined;
  changeLabels?: boolean | undefined;
  goodWhen?: "up" | "down" | undefined;
  barSize?: "auto" | "thin" | "full" | undefined;
  indexScale?: "label" | "time" | undefined;
  min?: number | undefined;
  max?: number | undefined;
  valueScale?: "linear" | "symlog" | undefined;
  axis?: boolean | undefined;
}

type BarSize = NonNullable<FramedBarsProps["barSize"]>;

/** A grey that keeps 3:1 against the card in both modes, and a pale one for what lies behind. */
const GREY = "color-mix(in oklab, var(--foreground, CanvasText) 48%, var(--card, Canvas))";
const PALE = "color-mix(in oklab, var(--foreground, CanvasText) 16%, var(--card, Canvas))";
const TRACK = "color-mix(in oklab, var(--foreground, CanvasText) 5%, transparent)";

const percent = (n: number) => `${round(n)}%`;

/** The change in whole percent. Null from nothing, from 0 and to nothing. */
const changeOf = (value: number | null | undefined, before: number | null | undefined) => {
  if (value == null || !before) return null;
  const change = Math.round(((value - before) / Math.abs(before)) * 100);
  return Number.isFinite(change) ? change / 100 : null;
};

const changeFormat = (locale: Intl.LocalesArgument) =>
  new Intl.NumberFormat(locale, { style: "percent", signDisplay: "exceptZero" });

/** Some of a chart's rows, or its series in other colours: the marks inside see that chart. */
function Within({
  frame,
  color,
  late = false,
  children,
  ...changes
}: Partial<Pick<ChartFrameView, "visible" | "slot" | "extent">> & {
  frame: ChartFrameView;
  color?: string | undefined;
  /** Whether it comes to a chart that is there already, and so has no entrance. Only what it is at first counts. */
  late?: boolean | undefined;
  children: ReactNode;
}) {
  const [added] = useState(late);
  const animate = added && frame.animate === "enter" ? "change" : frame.animate;
  const series = color ? frame.series.map((item) => ({ ...item, color })) : frame.series;
  return (
    <ChartContext.Provider value={{ ...frame, animate, series, ...changes }}>
      {children}
    </ChartContext.Provider>
  );
}

interface MarksProps {
  /** The key of the only series, when there is one. */
  single: string | undefined;
  keys: readonly string[];
  size: BarSize;
  highlight: readonly string[];
  colorBy: NonNullable<FramedBarsProps["colorBy"]>;
  track: boolean;
  /** The keys of the two values a bar can be set against. */
  goal: string | undefined;
  earlier: string | undefined;
  labels: ChartBarLabels;
  changes: boolean;
  goodWhen: "up" | "down";
}

function Marks({
  single,
  keys,
  size: given,
  highlight,
  colorBy,
  track,
  goal,
  earlier,
  labels,
  changes,
  goodWhen,
}: MarksProps) {
  const frame = useChartFrame("BarChart");
  const { visible, selected, slot } = frame;
  // So many columns have no room for gaps.
  const size = given === "auto" && visible.length > 60 ? "full" : given;
  const against = single !== undefined && (goal ?? earlier) !== undefined;

  // The bars of each colour are drawn together, and all of them in one go when nothing stands out.
  const groups = new Map<string, { rows: number[]; color: string | undefined; grey: boolean }>();
  for (const row of visible) {
    const grey =
      highlight.length > 0 &&
      !highlight.includes(frame.ids[row] as string) &&
      !highlight.includes(frame.rows[row] as string);
    const own = colorBy === "row" && single ? row % 8 : null;
    const key = grey ? "grey" : `${own}`;
    const color = grey ? GREY : own === null ? undefined : seriesStyle(own).color;
    const group = groups.get(key);
    if (group) group.rows.push(row);
    else groups.set(key, { rows: [row], color, grey });
  }
  // A highlight that comes or goes makes new groups, whose bars mustn't grow from zero again.
  const kinds = [...groups.keys()].join();
  const [first] = useState(kinds);
  const [regrouped, setRegrouped] = useState(false);
  if (!regrouped && kinds !== first) setRegrouped(true);
  const [up, down] = goodWhen === "up" ? (["up", "down"] as const) : (["down", "up"] as const);
  const signs = colorBy === "sign" && single !== undefined;
  // In front of an earlier value a bar is narrower.
  const extent = (row: number) => {
    const { from, to } = frame.extent(row);
    const off = (to - from) / 8;
    return { from: from + off, to: to - off };
  };
  const [low, high] = frame.valueScales.start.domain;

  return (
    <>
      {track ? (
        // Without colours a track is an outline like that of a bar, and would look like one.
        <div data-slot={`${slot}-tracks`} className="absolute inset-0 forced-colors:opacity-0">
          <Within frame={{ ...frame, animate: "none" }} slot={`${slot}-track`} color={TRACK}>
            <ChartBars
              keys={keys}
              barSize={size}
              fill="solid"
              spans={frame.series
                .filter(({ key, hidden }) => !hidden && keys.includes(key))
                .map(() => frame.rows.map(() => ({ from: low, to: high })))}
            />
          </Within>
        </div>
      ) : null}
      {earlier === undefined ? null : <Earlier name={earlier} size={size} />}
      {Array.from(groups, ([key, { rows, color, grey }]) => (
        <Within
          key={key}
          frame={frame}
          visible={rows}
          color={color}
          late={regrouped}
          {...(earlier === undefined ? {} : { extent })}
        >
          <div
            data-slot={`${slot}-bar-set`}
            className={cn(
              "absolute inset-0",
              // Without colours the grey is no other than the rest.
              grey && "forced-colors:[&_[data-slot=bar-chart-bar]]:opacity-50",
            )}
          >
            <ChartBars
              keys={keys}
              barSize={size}
              labels={against ? "none" : labels}
              toneAt={
                signs && !grey
                  ? (s, row) => ((frame.values[s]?.[row] ?? 0) < 0 ? down : up)
                  : undefined
              }
              dim={selected === null ? undefined : (row) => row !== selected}
            />
          </div>
        </Within>
      ))}
      {goal === undefined ? null : <Goals name={goal} size={size} />}
      {against && (labels !== "none" || changes) ? (
        <Labels
          placement={labels === "none" ? "outside" : labels}
          words={labels !== "none"}
          goal={goal}
          earlier={earlier}
          changes={changes}
          goodWhen={goodWhen}
        />
      ) : null}
    </>
  );
}

/** The place of one of the two extra values in the frame's list, as long as people see it. */
const extraOf = (frame: ChartFrameView, key: string | undefined) =>
  frame.series.find((item) => item.key === key && !item.hidden)?.index;

/** Where the values of a series go, on their way to a new place. */
function useEnds(frame: ChartFrameView, key: string) {
  const s = extraOf(frame, key);
  const ends = frame.visible.map((row) => {
    const value = s === undefined ? null : (frame.values[s]?.[row] ?? null);
    return value === null ? null : frame.y(value);
  });
  const { values, reveal } = useChartMotion([ends], {
    ref: frame.plotRef,
    series: [key],
    keys: frame.visible.map((row) => frame.ids[row] as string),
    animate: frame.animate,
  });
  const rest = frame.y(frame.base());
  return {
    rest,
    ends: (values[0] ?? []).map((end) => (end === null ? null : rest + (end - rest) * reveal)),
  };
}

/** How thick a mark is that goes out over the bar on both sides. */
const thickness = (band: number, size: BarSize, share: number, upright: boolean) =>
  size === "full"
    ? percent(band)
    : `min(${percent(band * share)}, ${size === "thin" ? "1rem" : upright ? "4rem" : "2rem"})`;

/** What stands back with its bar when another one is picked. */
const fades =
  "transition-opacity duration-150 [print-color-adjust:exact] motion-reduce:transition-none";

/** The value of the time before, pale and wide behind each bar. */
function Earlier({ name, size }: { name: string; size: BarSize }) {
  const frame = useChartFrame("BarChart");
  const { rest, ends } = useEnds(frame, name);
  const { slot, visible, orientation, selected } = frame;
  const upright = orientation === "vertical";
  return visible.map((row, i) => {
    const end = ends[i] ?? null;
    if (end === null || end === rest) return null;
    const { from, to } = frame.extent(row);
    const thick = thickness(to - from, size, 0.84, upright);
    const [start, length] = [percent(Math.min(end, rest)), percent(Math.abs(end - rest))];
    return (
      <span
        key={row}
        data-slot={`${slot}-earlier`}
        className={cn(
          fades,
          "absolute border bg-(--chart-color) forced-colors:border-[CanvasText]",
          selected !== null && row !== selected && "opacity-30",
        )}
        style={{
          ...colorOf(PALE),
          borderColor: GREY,
          borderRadius: "calc(var(--radius)/4)",
          ...(upright
            ? { left: percent((from + to) / 2), top: start, height: length, width: thick }
            : { top: percent((from + to) / 2), left: start, width: length, height: thick }),
          translate: upright ? "-50% 0" : "0 -50%",
        }}
      />
    );
  });
}

/** A dashed line across each bar, like a target. The card's colour around it keeps it apart from the bar. */
function Goals({ name, size }: { name: string; size: BarSize }) {
  const frame = useChartFrame("BarChart");
  const { ends } = useEnds(frame, name);
  const { slot, visible, orientation, selected } = frame;
  const upright = orientation === "vertical";
  return visible.map((row, i) => {
    const end = ends[i] ?? null;
    if (end === null) return null;
    const { from, to } = frame.extent(row);
    const thick = thickness(to - from, size, 0.94, upright);
    return (
      <span
        key={row}
        data-slot={`${slot}-goal`}
        className={cn(
          fades,
          "absolute border-foreground border-dashed bg-card shadow-[0_0_0_1px_var(--card)]",
          upright ? "border-t-2" : "border-s-2",
          selected !== null && row !== selected && "opacity-30",
        )}
        style={{
          ...(upright
            ? { left: percent((from + to) / 2), top: percent(end), width: thick }
            : { top: percent((from + to) / 2), left: percent(end), height: thick }),
          translate: "-50% -50%",
        }}
      />
    );
  });
}

/**
 * The value at its bar, with the change if there is one. Beyond a goal or an earlier value it would be read as theirs, so
 * there it goes into the bar. A change by itself belongs to both, and stands beyond the furthest.
 */
function Labels({
  placement,
  words,
  changes,
  goodWhen,
  goal: goalName,
  earlier: earlierName,
}: Pick<MarksProps, "changes" | "goodWhen" | "goal" | "earlier"> & {
  placement: Exclude<ChartBarLabels, "none">;
  words: boolean;
}) {
  const frame = useChartFrame("BarChart");
  const { slot, visible, values, series, locale } = frame;
  const [bar] = series;
  if (!bar || bar.hidden) return null;
  const before = extraOf(frame, earlierName);
  const goal = extraOf(frame, goalName);
  const rest = frame.y(frame.base());
  const format = changeFormat(locale);
  return visible.map((row) => {
    const value = values[bar.index]?.[row] ?? null;
    if (value === null) return null;
    const earlier = before === undefined ? null : values[before]?.[row];
    const change = changes ? changeOf(value, earlier) : null;
    const written = change === null ? "" : format.format(change);
    const text = words
      ? `${frame.formatValue(value, bar.index)}${written ? ` ${written}` : ""}`
      : written;
    if (!text) return null;

    let end = frame.y(value);
    let where = placement;
    if (placement === "outside") {
      const away = Math.sign(end - rest) || (frame.orientation === "vertical" ? -1 : 1);
      const past = (place: number | null) => place !== null && (place - end) * away > 0;
      const placeOf = (other: number | null | undefined) => (other == null ? null : frame.y(other));
      const back = placeOf(earlier);
      const mark = placeOf(goal === undefined ? null : values[goal]?.[row]);
      if (words) {
        if (past(back) || past(mark)) where = "auto";
      } else {
        if (past(back)) end = back as number;
        // One that is far off leaves room for the text below it.
        if (past(mark) && Math.abs((mark as number) - end) < 14) end = mark as number;
      }
    }
    const { from, to } = frame.extent(row);
    const good =
      change === 0 ? "neutral" : (change ?? 0) > 0 === (goodWhen === "up") ? "up" : "down";
    return (
      <span
        key={row}
        data-slot={`${slot}-value`}
        data-tone={change === null ? undefined : good}
        className={cn(
          "[print-color-adjust:exact]",
          // The arrow has the colour, for the text has to be read on the card.
          change &&
            "[&_bdi]:before:me-1 [&_bdi]:before:inline-block [&_bdi]:before:size-2 [&_bdi]:before:bg-(--chart-color) [&_bdi]:before:content-[''] forced-colors:[&_bdi]:before:bg-[CanvasText]",
          change &&
            (change > 0
              ? "[&_bdi]:before:[clip-path:polygon(50%_5%,100%_95%,0_95%)]"
              : "[&_bdi]:before:[clip-path:polygon(0_5%,100%_5%,50%_95%)]"),
        )}
        style={colorOf(toneStyle(good).color)}
      >
        <ChartBarLabel
          at={percent((from + to) / 2)}
          from={rest}
          to={end}
          text={text}
          placement={where}
          room={`${round(to - from)}cqi`}
        />
      </span>
    );
  });
}

/** The height of a row with one bar in rem, by the chart's size. */
const rowHeights = { sm: 1.5, md: 2.25, lg: 3 } as const;
/** The room that a text above a bar takes of the plot's height. */
const above = { sm: 0.2, md: 0.12, lg: 0.07 } as const;

/** Bar Chart on a ChartFrame. A chart without any of the newer props doesn't come here, and is drawn as it always was. */
export const FramedBars = forwardRef<HTMLElement, FramedBarsProps>(function BarChart(
  {
    data,
    index,
    series: given,
    orientation = "vertical",
    axis = false,
    labels: givenLabels,
    highlight,
    colorBy = "series",
    track = false,
    goalKey,
    goalLabel = "Goal",
    reachedLabel = "reached",
    compareKey,
    compareLabel = "Before",
    changeLabels = false,
    goodWhen = "up",
    barSize = "auto",
    min,
    max,
    valueScale,
    valueAxis,
    grid,
    tooltip = true,
    children,
    className,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const { size = "md", format, noValueLabel = "No data" } = props;
  const locale = useFormatLocale(props.locale);
  const grouped = useContext(ChartGroupContext) !== null;
  const level = orientation === "horizontal";
  const [first] = given;
  const single = given.length === 1 ? first : undefined;
  // Two values for each bar beside each other would say whose they are to nobody.
  const goal = single ? goalKey : undefined;
  const earlier = single ? compareKey : undefined;
  const extras = goal !== undefined || earlier !== undefined;
  // Without an axis the numbers have to stand somewhere.
  const labels = givenLabels ?? (level && !axis && !changeLabels ? "outside" : "none");

  const fields = [
    ...given.map(({ key }) => key),
    ...[goal, earlier].filter((key) => key !== undefined),
  ];
  const values = fields.map((key) => data.map((row) => readValue(row, key)));
  const mine = values[0] ?? [];
  const goals = goal === undefined ? undefined : values[1];
  const before = earlier === undefined ? undefined : values[values.length - 1];
  const series = [
    ...given,
    ...(goal === undefined
      ? []
      : [
          {
            key: goal,
            label: goalLabel,
            color: "var(--foreground, CanvasText)",
            swatch: "line" as const,
          },
        ]),
    ...(earlier === undefined
      ? []
      : [{ key: earlier, label: compareLabel, color: PALE, swatch: "cell" as const }]),
  ];

  const change = changeFormat(locale);
  const noteAt = (s: number, row: number) => {
    if (s === 0 && before) {
      const by = changeOf(mine[row], before[row]);
      return by === null ? undefined : change.format(by);
    }
    const [value, target] = [mine[row] ?? null, goals?.[row] ?? null];
    if (s !== 1 || value === null || target === null) return undefined;
    return (goodWhen === "up" ? value >= target : value <= target) ? reachedLabel : undefined;
  };

  // Room for the texts beyond the longest bars, by moving the ends of the axis out.
  const number = exactFormat(mine, locale, format);
  const outside = labels === "outside" || labels === "auto" || changeLabels;
  const reach: number[] = [];
  if (outside && valueScale !== "symlog") {
    const all = values.flat().filter((value) => value !== null);
    const [low, high] = [
      all.reduce((a, b) => Math.min(a, b), 0),
      all.reduce((a, b) => Math.max(a, b), 0),
    ];
    const texts = level ? all.map((value) => number.format(value)) : [];
    // Beside a bar the share of a plot 200px wide, which is what a phone has.
    const share = Math.min(0.4, 0.05 + (longestText(texts) + (changeLabels ? 6 : 0)) * 0.0325);
    const room = level ? share / (1 - share) : above[size];
    if (high > 0) reach.push(high + (high - low) * room);
    if (low < 0) reach.push(low - (high - low) * room);
  }

  // Nobody reads the round numbers of an axis that isn't drawn, so the bars fill the plot as far as their texts let them.
  // Not where something else has a say in how far the axis goes.
  const hidden = valueAxis?.hidden ?? (level && !axis);
  const tight =
    hidden && !grouped && !children && !props.annotations?.length && props.legend !== "toggle";
  const most = tight ? reach.find((end) => end > 0) : undefined;
  const least = tight ? reach.find((end) => end < 0) : undefined;

  const names = highlight == null ? [] : typeof highlight === "string" ? [highlight] : highlight;
  const plain = colorBy !== "series" && single !== undefined && !extras;

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="bar-chart"
      // The room beside the bars is counted in digits, and a short name of wide letters, such as "Mon", would break in it.
      className={cn(
        tooltipLines,
        level &&
          longestText(data.map((row) => labelOf(row, index))) <= 8 &&
          "[&_[data-slot=bar-chart-index-text]]:min-w-max",
        className,
      )}
      data={data}
      index={index as never}
      idKey={props.idKey as never}
      series={series as never}
      values={values}
      mode="band"
      orientation={orientation}
      swatch="bar"
      activeDots={false}
      // A bar that doesn't begin at zero lies about its length.
      min={min !== undefined && min <= 0 ? min : least}
      max={max !== undefined && max >= 0 ? max : most}
      valueScale={valueScale}
      reach={reach}
      noteAt={extras ? noteAt : undefined}
      rowHeight={single ? rowHeights[size] : undefined}
      valueAxis={level && !axis ? { hidden: true, ...valueAxis } : valueAxis}
      grid={level && !axis ? { lines: "none", ...grid } : grid}
      // Bars and goals have no sum.
      tooltip={extras && typeof tooltip === "object" ? { ...tooltip, total: false } : tooltip}
      // Coloured by row or by sign, a bar doesn't have the colour of the sample.
      details={
        plain
          ? (row) => {
              const value = mine[row] ?? null;
              return [
                {
                  key: single.key,
                  label: single.label,
                  value,
                  text: value === null ? noValueLabel : number.format(value),
                },
              ];
            }
          : undefined
      }
    >
      <ChartPlot>
        <Marks
          single={single?.key}
          keys={given.map(({ key }) => key)}
          size={barSize}
          highlight={names}
          colorBy={colorBy}
          track={track}
          goal={goal}
          earlier={earlier}
          labels={labels}
          changes={changeLabels && earlier !== undefined}
          goodWhen={goodWhen}
        />
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

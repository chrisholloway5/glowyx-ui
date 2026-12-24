"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  type ChartFrameMark,
  type ChartGivenDetail,
  useChartActive,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { PartProps } from "../../hooks/use-part.js";
import {
  type RaceBar,
  raceBars,
  raceRanks,
  raceReach,
  raceResults,
} from "../../lib/bar-race-chart-ranks.js";
import { longestText } from "../../lib/chart-axis-math.js";
import { seriesStyle, shadeOf } from "../../lib/chart-marks.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import { formatTime, timeUnit } from "../../lib/chart-time.js";
import {
  colorOf,
  exactFormat,
  type LabelKey,
  type NumericKey,
  round,
  valueFormat,
} from "../../lib/chart-utils.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartPlayer, useChartPlayer } from "./chart-player.js";

// Physical sides: right-0 right-full pr-2 text-right ml-[calc(var(--chart-gutter)*-1)] mr-[calc((var(--chart-gutter-end)+var(--chart-names-end))*-1)]. A plot runs from left to right on every page, with the names before the bars and the numbers after them.

export interface BarRaceChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    | "legend"
    | "legendPlacement"
    | "indexAxis"
    | "guide"
    | "rowWidth"
    | "group"
    | "range"
    | "defaultRange"
    | "onRangeChange"
    | "hiddenSeries"
    | "defaultHiddenSeries"
    | "onHiddenSeriesChange"
    | "idKey"
    | "children"
  > {
  /** One row for each name at each time, in any order. */
  data: readonly T[];
  /** The field with the time. */
  index: LabelKey<T> | TimeKey<T>;
  /** The field with the name of whoever takes part. */
  nameKey: LabelKey<T>;
  /** The number field that the places go by. */
  valueKey: NumericKey<T>;
  /** What the numbers are, in the tooltip and the table. Default "Value". */
  valueLabel?: string | undefined;
  /** Texts in the order in which they first come, or times or numbers, which are sorted. Default "number" where every time is one, else "label". */
  indexScale?: "label" | "time" | "number" | undefined;
  /** How many places there are. Default 10. */
  top?: number | undefined;
  /** The names at the end of their bars, or after them where they don't fit; or in a column before the bars. Default "inside". */
  labels?: "inside" | "beside" | undefined;
  /** Any CSS colour, by name. Default the chart colours, by first appearance. */
  colors?: Readonly<Record<string, string>> | undefined;
  /** A 16px picture before a name, such as a flag. */
  icons?: Readonly<Record<string, ReactNode>> | undefined;
  /** Writes the sum of everybody at that time above the bars, also of those that aren't in sight. Default false. */
  total?: boolean | undefined;
  /** Which of the times shows, counted from 0, when you hold it. */
  step?: number | undefined;
  /** Default 0. */
  defaultStep?: number | undefined;
  onStepChange?: ((step: number) => void) | undefined;
  /** Whether it plays, when you hold it. */
  playing?: boolean | undefined;
  /** Starts by itself, but not for people who ask for reduced motion. Default false. */
  defaultPlaying?: boolean | undefined;
  onPlayingChange?: ((playing: boolean) => void) | undefined;
  /** Times for each second. Default 1. */
  speed?: number | undefined;
  /** Begins again after the last time. Default false. */
  loop?: boolean | undefined;
  /** Names the player and its slider. Default "Time". */
  timeLabel?: string | undefined;
  /** Default "Place". */
  placeLabel?: string | undefined;
  /** The table's column with the best place of each name. Default "Best place". */
  bestPlaceLabel?: string | undefined;
  /** Default "Total". */
  totalLabel?: string | undefined;
  /** Default "Play". */
  playLabel?: string | undefined;
  /** Default "Pause". */
  pauseLabel?: string | undefined;
  /** Default "Restart". */
  restartLabel?: string | undefined;
}

export type BarRaceChartProps<T extends object = object> = BarRaceChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type ErasedProps = Omit<BarRaceChartOwnProps<object>, "index" | "nameKey" | "valueKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    nameKey: string;
    valueKey: string;
  };

const slot = "bar-race-chart";
/** One that comes in may be longer than the axis has grown, and waits at its end. */
const inPlot = (place: number) => Math.min(100, Math.max(0, place));
const percent = (n: number) => `${round(n)}%`;
/** The height of a row in rem. */
const rowHeights = { sm: 1.5, md: 2.25, lg: 3 } as const;
/** Below the plot, in rem. The player has one line or two, by its width, and the rows share the difference. */
const playerHeights = { sm: 3.6, md: 4.4, lg: 4.4 } as const;
const TOTAL = 1.25;
/** About as long as two bars take to change places, in milliseconds. */
const SWAP = 250;
/** How long bars take to a time that somebody chose. */
const GLIDE = 200;

/** The letters of a large chart are this much wider than those that the frame reckons with. */
const LARGE = 1.2;

interface Look {
  names: readonly string[];
  /** The places there are. */
  rows: number;
  colors: readonly string[];
  icons: Readonly<Record<string, ReactNode>>;
  inside: boolean;
  large: boolean;
  /** How long bars take to a time that somebody chose. */
  duration: number;
  write(value: number): string;
}

function Name({ children, icon }: { children: string; icon: ReactNode }) {
  return (
    <>
      {icon ? (
        <span
          data-slot={`${slot}-icon`}
          className="flex size-4 shrink-0 items-center justify-center [&>svg]:size-4"
        >
          {icon}
        </span>
      ) : null}
      <bdi data-slot={`${slot}-name-text`} className="min-w-0 truncate">
        {children}
      </bdi>
    </>
  );
}

function Bars({ bars, look }: { bars: readonly RaceBar[]; look: Look }) {
  const { y, base, plotRef, animate, picked } = useChartFrame("BarRaceChart");
  const { names, rows, colors, icons, inside, large, duration } = look;
  const { values: drawn, reveal } = useChartMotion(
    [bars.map(({ place }) => place), bars.map(({ value }) => inPlot(y(value)))],
    {
      ref: plotRef,
      series: ["place", "end"],
      keys: bars.map(({ name }) => names[name] as string),
      animate,
      duration,
    },
  );
  const start = y(base());
  // Names that don't fit into their bars stand after them, or before them where the wider side of the zero line is.
  const ahead = start > 50;
  // One of the race that isn't in sight now still keeps the others back.
  const follows = picked !== null && names.includes(picked);

  return (
    <div
      data-slot={`${slot}-bars`}
      aria-hidden="true"
      // Bars come from below the last place, and names and numbers stand beside the plot.
      className={cn("absolute inset-0 [clip-path:inset(0_-20rem)]", large && "text-sm")}
    >
      {bars.map(({ name, value }, i) => {
        const text = names[name] as string;
        const place = drawn[0]?.[i] ?? 0;
        const end = start + ((drawn[1]?.[i] ?? start) - start) * reveal;
        const length = Math.abs(end - start);
        const back = end < start;
        const room = ahead ? Math.min(start, end) : 100 - Math.max(start, end);
        // Beside a bar that is longer than the room there, a name would run out of the chart. It stays in, and is cut.
        const kept = length >= room;
        const own = text === picked;
        const shade = shadeOf(colors[name] as string, follows && !own ? 3 : 0);
        const icon = icons[text];
        // Millions of pixels where the bar is long enough for its name, and less than none where it isn't.
        const fits = `(${round(length)}cqi - ${longestText([text]) + 1}ch - ${icon ? 2.375 : 1}rem) * 9999`;
        const label = <Name icon={icon}>{text}</Name>;
        const outside = inside ? (
          <span
            data-slot={`${slot}-name-after`}
            className="flex items-center gap-1.5 overflow-hidden font-medium"
            style={{
              maxWidth: kept ? 0 : `clamp(0px, -1 * ${fits}, ${round(room)}cqi - 0.5rem)`,
            }}
          >
            {label}
            {/* In the box, so that it goes with the name. */}
            <span data-slot={`${slot}-gap`} className="w-0.5 shrink-0" />
          </span>
        ) : null;
        return (
          <div
            key={text}
            data-slot={`${slot}-row`}
            data-name={text}
            // Plots don't mirror, and the end of a line would.
            dir="ltr"
            className="absolute inset-x-0"
            style={{
              ...colorOf(colors[name] as string),
              top: percent((place / rows) * 100),
              height: percent(100 / rows),
              opacity: round(Math.min(1, rows - place)),
            }}
          >
            <span
              data-slot={`${slot}-bar`}
              data-leading={place < 0.5 ? "" : undefined}
              className={cn(
                "absolute inset-y-[6%] flex items-center overflow-hidden font-medium [print-color-adjust:exact] forced-color-adjust-none",
                !back && "justify-end",
                place < 0.5 &&
                  !back &&
                  "shadow-[4px_0_14px_-2px_color-mix(in_oklab,var(--chart-color)_calc(60%_*_var(--glow-dark,0)),transparent)]",
              )}
              style={{
                left: percent(Math.min(start, end)),
                width: percent(length),
                minWidth: value === 0 ? undefined : 2,
                borderRadius: back
                  ? "calc(var(--radius)/2) 0 0 calc(var(--radius)/2)"
                  : "0 calc(var(--radius)/2) calc(var(--radius)/2) 0",
                background: shade.fill,
                color: shade.text,
              }}
            >
              {inside ? (
                <span
                  data-slot={`${slot}-name`}
                  className="flex min-w-0 items-center gap-1.5 overflow-hidden"
                  style={{ maxWidth: kept ? "100%" : `clamp(0px, ${fits}, 100%)` }}
                >
                  <span
                    data-slot={`${slot}-name-inner`}
                    className="flex min-w-0 items-center gap-1.5 px-2"
                  >
                    {label}
                  </span>
                </span>
              ) : null}
            </span>
            {inside ? null : (
              <span
                data-slot={`${slot}-name`}
                className={cn(
                  "absolute inset-y-0 right-full flex w-(--chart-gutter) items-center justify-end gap-1.5 pr-2 text-right text-muted-foreground",
                  own && "font-semibold text-foreground",
                )}
              >
                {label}
              </span>
            )}
            {ahead && outside ? (
              <span
                data-slot={`${slot}-start`}
                className="absolute inset-y-0 flex items-center whitespace-nowrap text-foreground"
                style={{ right: percent(100 - Math.min(start, end)), translate: "-6px 0" }}
              >
                {outside}
              </span>
            ) : null}
            <span
              data-slot={`${slot}-end`}
              className="absolute inset-y-0 flex items-center whitespace-nowrap text-foreground"
              // A bar that goes back has its texts on the other side of where it starts, off the names.
              style={{ left: percent(Math.max(start, end)), translate: "6px 0" }}
            >
              {ahead ? null : outside}
              <bdi
                data-slot={`${slot}-value`}
                className={cn("tabular-nums", own && "font-semibold")}
              >
                {look.write(value)}
              </bdi>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** A frame round the bar that the pointer or the keyboard is on. */
function Active() {
  const { mark } = useChartActive("BarRaceChart");
  if (!mark) return null;
  const [width, height] = [mark.width ?? 0, mark.height ?? 0];
  return (
    <span
      data-slot={`${slot}-active`}
      aria-hidden="true"
      className="pointer-events-none absolute rounded-sm border-2 border-foreground/70 [print-color-adjust:exact] forced-colors:border-[Highlight] print:hidden"
      style={{
        left: `calc(${percent(mark.x - width / 2)} - 2px)`,
        top: `calc(${percent(mark.y - height / 2)} - 1px)`,
        width: `calc(${percent(width)} + 4px)`,
        height: `calc(${percent(height)} + 2px)`,
      }}
    />
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function BarRaceChart(
  {
    data,
    index,
    nameKey,
    valueKey,
    valueLabel = "Value",
    indexScale,
    top = 10,
    labels = "inside",
    colors: given = {},
    icons = {},
    total = false,
    step: givenStep,
    defaultStep,
    onStepChange,
    playing: givenPlaying,
    defaultPlaying,
    onPlayingChange,
    speed = 1,
    loop,
    timeLabel = "Time",
    placeLabel = "Place",
    bestPlaceLabel = "Best place",
    totalLabel = "Total",
    playLabel,
    pauseLabel,
    restartLabel,
    ...props
  },
  forwardedRef: ForwardedRef<HTMLElement>,
) {
  const {
    size = "md",
    format,
    timeZone = "UTC",
    animate = "change",
    indexLabel = nameKey,
    noValueLabel = "No data",
  } = props;
  const locale = useFormatLocale(props.locale);
  const race = useMemo(
    () => raceRanks(data, { index, nameKey, valueKey, indexScale, timeZone }),
    [data, index, nameKey, valueKey, indexScale, timeZone],
  );
  const { names, steps, digits } = race;
  const rows = Math.min(Math.max(1, Math.round(top)), race.most);
  const inside = labels === "inside";

  const player = useChartPlayer({
    steps,
    step: givenStep,
    defaultStep,
    onStepChange,
    playing: givenPlaying,
    defaultPlaying,
    onPlayingChange,
    speed,
    loop,
    glide: animate !== "none",
  });
  const { step, playing } = player;
  const ref = useMergedRefs(forwardedRef, player.ref as unknown as Ref<HTMLElement>);

  // Once for the whole race, and not with every frame.
  const { number, steady, ordinal, longest, times, results } = useMemo(() => {
    const all = race.values.flat();
    const number = exactFormat(all, locale, format);
    const {
      notation,
      minimumFractionDigits: least = 0,
      maximumFractionDigits: most = 0,
    } = number.resolvedOptions();
    // On the way from 7.9 to 8.1 there is an "8", which would make the number jump. So all have the same digits.
    const own = race.digits - (format?.style === "percent" ? 2 : 0);
    const steady =
      notation === "standard"
        ? valueFormat(locale, {
            ...format,
            minimumFractionDigits: Math.max(least, Math.min(own, most)),
            maximumFractionDigits: most,
          })
        : number;
    const unit = indexScale === "time" ? timeUnit(race.steps as readonly number[], timeZone) : null;
    return {
      number,
      steady,
      ordinal: valueFormat(locale),
      longest: longestText(all.map((value) => (value === null ? "" : steady.format(value)))),
      times: race.steps.map((at) =>
        unit ? formatTime(at as number, unit, locale, timeZone) : String(at),
      ),
      results: raceResults(race),
    };
  }, [race, locale, format, indexScale, timeZone]);
  // Between two times no number has more digits than the data. The zero takes the sign off a rounded -0.1.
  const write = (value: number | null | undefined, by = number) =>
    value === null || value === undefined
      ? noValueLabel
      : by.format(Number(value.toFixed(digits)) + 0);
  const placeText = (place: number) => ordinal.format(place + 1);

  // At rest it stands at a time that there is: between two, the numbers would belong to neither.
  const position = playing ? player.position : step;
  const parts = Math.min(20, Math.max(1, Math.round(1000 / SWAP / (speed || 1))));
  const [low, high] = raceReach(race, position, rows);
  const bars = raceBars(race, position, rows, parts);

  const now = race.values[step] ?? [];
  const places = race.places[step] ?? [];
  /** Who is in which place at this time, by place in `names`. */
  const ranking: number[] = [];
  names.forEach((_, name) => {
    if ((places[name] as number) < rows) ranking[places[name] as number] = name;
  });
  const said = ranking
    .slice(0, 3)
    .map((name, place) => `${placeText(place)} ${names[name]} ${write(now[name])}`)
    .join(", ");

  // While it plays nothing is said. When it stops, or somebody moves the slider, the player says the time, and this who leads.
  const { announce, region } = useAnnounce();
  const moved = useRef(false);
  const before = useRef(playing);
  useEffect(() => {
    if (playing) announce("");
    else if (moved.current || before.current) announce(said);
    before.current = playing;
  }, [playing, said, announce]);
  // After every render: an owner who refuses the reader's step, and later sets one, isn't the reader.
  useEffect(() => {
    moved.current = false;
  });

  const marks = ({ y, base }: ReturnType<typeof useChartFrame>): ChartFrameMark[] => {
    const start = y(base());
    return ranking.flatMap((name, place) => {
      const bar = bars.find((one) => one.name === name);
      if (!bar) return [];
      const end = inPlot(y(bar.value));
      const value = now[name] ?? null;
      const details: ChartGivenDetail[] = [
        { key: "value", label: valueLabel, value, text: write(value) },
        { key: "place", label: placeLabel, value: place + 1, text: placeText(place) },
      ];
      return {
        id: names[name] as string,
        row: place,
        x: (start + end) / 2,
        y: ((bar.place + 0.5) / rows) * 100,
        width: Math.abs(end - start),
        height: 88 / rows,
        title: names[name] as string,
        details,
      };
    });
  };

  const wider = size === "lg" ? LARGE : 1;
  const widest = longestText(names) + (names.some((name) => icons[name]) ? 3 : 1);
  const slots = Array.from({ length: rows }, (_, place) => ({
    place: String(place + 1),
    // The names glide with their bars, so the axis doesn't write them. It only keeps the room that the longest needs.
    room: " ".repeat(Math.ceil(widest * wider)),
  }));

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot={slot}
      data={slots}
      index="room"
      idKey="place"
      rowText={(place) => names[ranking[place] ?? -1] ?? ""}
      series={[{ key: "value" as never, label: valueLabel }]}
      values={[slots.map((_, place) => now[ranking[place] ?? -1] ?? null)]}
      orientation="horizontal"
      mode="band"
      min={low}
      max={high > low ? high : 1}
      rowHeight={rowHeights[size] + (playerHeights[size] + (total ? TOTAL : 0)) / (rows || 1)}
      gutters={{ end: Math.ceil(longest * wider) }}
      indexAxis={{ labels: inside ? "none" : "auto" }}
      activeDots={false}
      marks={marks}
      cursor={{ start: 0 }}
      summaryText={`${times[step]}: ${said}.`}
      table={{
        head: [indexLabel, times[times.length - 1] ?? "", placeLabel, bestPlaceLabel],
        rows: results.map(({ name, value, place, best, bestStep }) => ({
          header: names[name] as string,
          cells: [
            write(value),
            place === null ? noValueLabel : placeText(place),
            `${placeText(best)} (${times[bestStep]})`,
          ],
        })),
      }}
    >
      {total ? (
        <p
          data-slot={`${slot}-total`}
          className="mr-[calc((var(--chart-gutter-end)+var(--chart-names-end))*-1)] flex h-5 items-start justify-end gap-1.5 text-muted-foreground leading-4 [grid-area:above]"
        >
          <span data-slot={`${slot}-total-label`}>{totalLabel}</span>
          <bdi
            data-slot={`${slot}-total-value`}
            className="font-medium text-foreground tabular-nums"
          >
            {write(now.reduce<number>((sum, value) => sum + (value ?? 0), 0))}
          </bdi>
        </p>
      ) : null}
      <ChartPlot>
        <span
          data-slot={`${slot}-time`}
          // The player writes it to be read. In forced colours it would be as strong as the numbers on it.
          aria-hidden="true"
          className="absolute right-0 bottom-0 whitespace-nowrap pb-[0.1em] font-bold text-foreground/12 tabular-nums leading-none forced-colors:hidden"
          style={{
            fontSize: `min(${round(Math.min(4.5, rows * rowHeights[size] * 0.7))}rem, ${round(110 / longestText(times))}cqi)`,
          }}
        >
          <bdi>{times[step]}</bdi>
        </span>
        <Bars
          bars={bars}
          look={{
            names,
            rows,
            colors: names.map((name, i) => given[name] ?? seriesStyle(i).color),
            icons,
            inside,
            large: size === "lg",
            duration: playing ? 0 : GLIDE,
            write: (value) => write(value, playing ? steady : number),
          }}
        />
        <Active />
      </ChartPlot>
      <div
        data-slot={`${slot}-player`}
        className="relative mt-3 mr-[calc((var(--chart-gutter-end)+var(--chart-names-end))*-1)] ml-[calc(var(--chart-gutter)*-1)]"
      >
        <ChartPlayer
          player={{
            ...player,
            // At rest the bars stand at the time that is written, so it goes on from there, too.
            pause: () => player.setStep(step),
            setStep: (next) => {
              moved.current = true;
              player.setStep(next);
            },
          }}
          label={timeLabel}
          formatStep={(at) => times[steps.indexOf(at)] ?? ""}
          size={size === "sm" ? "sm" : "md"}
          playLabel={playLabel}
          pauseLabel={pauseLabel}
          restartLabel={restartLabel}
        />
        {region}
      </div>
    </ChartFrame>
  );
});

/** A ranking that plays through time: bars grow, and change places as they pass each other. */
export const BarRaceChart = Chart as unknown as <T extends object>(
  props: BarRaceChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;

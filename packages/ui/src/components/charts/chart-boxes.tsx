"use client";

import { cn } from "cn";
import { type CSSProperties, type ReactNode, useMemo } from "react";
import {
  type ChartFrameView,
  type ChartSeriesView,
  shownSeries,
  useChartActive,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { swarm } from "../../lib/chart-layout.js";
import { colorOf, round } from "../../lib/chart-utils.js";

/** One box: its five numbers in order, and what is drawn around them. */
export interface ChartBox {
  low: number;
  q1: number;
  median: number;
  q3: number;
  high: number;
  mean?: number | undefined;
  /** How many values there were. */
  count?: number | undefined;
  /** The values to draw as rings. */
  outliers: readonly number[];
  /** The values to draw one by one. */
  dots: readonly number[];
  /** Too few values for a box: only its dots and its median are drawn. */
  few: boolean;
}

export interface ChartBoxesProps {
  /** For each series of the chart one for each row. */
  boxes: readonly (readonly (ChartBox | null)[])[];
  /** Whether there are dots beside the boxes, in place of rings. */
  points: boolean;
  mean: boolean;
  notch: boolean;
  /** Whether boxes with more values are wider. */
  byCount: boolean;
}

/** About how long the value axis is in pixels, rather too short: the dots of a longer one only have more air. */
const lengths = { sm: 96, md: 184, lg: 300 } as const;
/** The room for the dots of one box in pixels, and the size of a dot. */
const LANE = 36;
const DOT = 4;
/** Half of the larger dots of a group that has no box, with some air. */
const FEW = 3.5;

/** A place in the box of one mark, which is as long as the value axis: across it, and along that axis. */
const spot = (upright: boolean, across: number, along: number): CSSProperties =>
  upright
    ? { left: `${round(across)}%`, top: `${round(along)}%` }
    : { left: `${round(along)}%`, top: `${round(across)}%` };

/** The box around one mark. */
function Slot({
  frame,
  series,
  item,
  row,
  wide,
  picked = false,
  children,
}: {
  frame: ChartFrameView;
  series: readonly ChartSeriesView[];
  item: ChartSeriesView;
  row: number;
  /** Whether there are dots beside the box. */
  wide: boolean;
  picked?: boolean | undefined;
  children: ReactNode;
}) {
  const upright = frame.orientation === "vertical";
  const { from, to } = frame.extent(row);
  const count = series.length;
  const width = `min(${round(((to - from) * 0.8) / count)}%, ${wide ? 5.5 : 3}rem)`;
  const beside = series.indexOf(item) - (count - 1) / 2;
  const middle = `calc(${round((from + to) / 2)}% + ${beside} * (${width} + 4px))`;
  return (
    <span
      data-slot={`${frame.slot}-group`}
      data-series={item.key}
      className={cn(
        "absolute transition-opacity duration-150 motion-reduce:transition-none",
        upright ? "inset-y-0 -translate-x-1/2" : "inset-x-0 -translate-y-1/2",
        item.dimmed && "opacity-20",
        picked &&
          "rounded-sm bg-foreground/6 outline-[1.5px] outline-foreground/60 [print-color-adjust:exact]",
      )}
      style={{
        ...colorOf(item.color),
        ...(upright ? { left: middle, width } : { top: middle, height: width }),
      }}
    >
      {children}
    </span>
  );
}

/**
 * Whiskers, box and median in one drawing, whose lines keep their width however it is stretched. It alone hears where the
 * reader is, so that a moving pointer draws none of the dots.
 */
function Shape({
  slot,
  item,
  row,
  upright,
  places,
  notch,
  center,
  half,
  few,
}: {
  slot: string;
  item: ChartSeriesView;
  row: number;
  upright: boolean;
  /** Of low, q1, median, q3 and high, in percent of the value axis. */
  places: readonly number[];
  /** The same of the notch's two ends. */
  notch: readonly [number, number] | null;
  center: number;
  half: number;
  few: boolean;
}) {
  const { mark } = useChartActive("ChartBoxes");
  const active = mark?.row === row && mark.series === item.index;
  const [low, q1, median, q3, high] = places as [number, number, number, number, number];
  const at = (across: number, along: number) =>
    upright ? `${round(across)} ${round(along)}` : `${round(along)} ${round(across)}`;
  const [left, right] = [center - half, center + half];
  const cap = half * 0.4;
  const waist = notch ? half * 0.5 : half;
  const whisker = (from: number, to: number) =>
    `M${at(center, from)}L${at(center, to)}M${at(center - cap, to)}L${at(center + cap, to)}`;
  const corners = notch
    ? [
        [left, q1],
        [left, notch[0]],
        [center - waist, median],
        [left, notch[1]],
        [left, q3],
        [right, q3],
        [right, notch[1]],
        [center + waist, median],
        [right, notch[0]],
        [right, q1],
      ]
    : [
        [left, q1],
        [left, q3],
        [right, q3],
        [right, q1],
      ];
  const line =
    "stroke-(--chart-color) [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]";
  return (
    <svg
      aria-hidden="true"
      data-slot={`${slot}-shape`}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      strokeWidth={active ? 2 : 1.5}
      strokeLinejoin="round"
      className="absolute inset-0 size-full overflow-visible"
      style={{ "--chart-dash": item.dash || "none" } as CSSProperties}
    >
      {few ? null : (
        <>
          <path
            data-slot={`${slot}-whiskers`}
            d={whisker(q1, low) + whisker(q3, high)}
            className={cn("fill-none", line)}
          />
          <path
            data-slot={`${slot}-box`}
            d={`M${corners.map(([across, along]) => at(across as number, along as number)).join("L")}Z`}
            className={cn(
              line,
              // Without colours the dash of its edge tells a box from the one beside it, as in the legend.
              "forced-colors:fill-[Canvas] forced-colors:[stroke-dasharray:var(--chart-dash)]",
              active
                ? "fill-[color-mix(in_oklab,var(--chart-color)_45%,var(--card,Canvas))]"
                : "fill-[color-mix(in_oklab,var(--chart-color)_22%,var(--card,Canvas))]",
            )}
          />
        </>
      )}
      <path
        data-slot={`${slot}-median`}
        d={`M${at(center - waist, median)}L${at(center + waist, median)}`}
        strokeWidth={active ? 3.5 : 2.5}
        className={line}
      />
    </svg>
  );
}

/** Boxes with whiskers for the rows of a chart in mode "band", upright or level. Its marks say which one is picked. */
export function ChartBoxes({ boxes, points, mean, notch, byCount }: ChartBoxesProps) {
  const frame = useChartFrame("ChartBoxes");
  const { slot, visible, picked, marks } = frame;
  const series = shownSeries(frame, undefined, "ChartBoxes");
  const upright = frame.orientation === "vertical";
  const { values: moved, reveal } = useChartMotion(
    series.flatMap(({ index }) =>
      (["low", "q1", "median", "q3", "high"] as const).map((part) =>
        visible.map((row) => {
          const box = boxes[index]?.[row];
          return box ? frame.y(box[part]) : null;
        }),
      ),
    ),
    {
      ref: frame.plotRef,
      series: series.flatMap(({ key }) => [1, 2, 3, 4, 5].map((part) => `${part} ${key}`)),
      keys: visible.map((row) => frame.ids[row] as string),
      animate: frame.animate,
    },
  );

  // Where the dots of each box lie across their lane, all with one size.
  const lanes = useMemo(() => {
    const length = frame.orientation === "vertical" ? lengths[frame.size] : 240;
    const place = (radius: number) =>
      boxes.map((line) =>
        line.map((box) =>
          swarm(
            (box?.dots ?? []).map((value) => frame.y(value)),
            {
              size:
                frame.orientation === "vertical"
                  ? { width: LANE, height: length }
                  : { width: length, height: LANE },
              radius: box?.few ? FEW : radius,
              orientation: frame.orientation,
            },
          ),
        ),
      );
    const radius = (DOT + 1) / 2;
    const first = place(radius);
    const scale = Math.min(1, ...first.flatMap((line) => line.map((one) => one.scale)));
    return { scale, places: scale < 1 ? place(radius * scale) : first };
  }, [boxes, frame]);
  const dot = Math.max(2, DOT * lanes.scale);
  const most = Math.max(1, ...boxes.flat().map((box) => box?.count ?? 0));

  return (
    <div data-slot={`${slot}-boxes`} aria-hidden="true" className="absolute inset-0">
      {series.flatMap((item, s) =>
        visible.map((row, i) => {
          const box = boxes[item.index]?.[row];
          if (!box) return null;
          const middle = moved[s * 5 + 2]?.[i] ?? 0;
          const places = [0, 1, 2, 3, 4].map(
            (part) => middle + ((moved[s * 5 + part]?.[i] ?? middle) - middle) * reveal,
          );
          const { few, count, q1, q3, median } = box;
          // Room for the box alone, or for it and its dots. Few dots stand in the middle of their median.
          const [center, room] = points && !few ? [22, 22] : [50, few ? 35 : 50];
          const share = byCount && count && !few ? Math.sqrt(count / most) : 1;
          const reach = notch && count && !few ? (1.57 * (q3 - q1)) / Math.sqrt(count) : 0;
          const mine = marks?.find((one) => one.row === row && one.series === item.index);
          const spots = lanes.places[item.index]?.[row]?.dots ?? [];
          const [start, lane] = few ? [25, 0.5] : [56, 0.44];
          return (
            <Slot
              key={`${item.key} ${row}`}
              frame={frame}
              series={series}
              item={item}
              row={row}
              wide={points}
              picked={picked !== null && mine?.id === picked}
            >
              <Shape
                slot={slot}
                item={item}
                row={row}
                upright={upright}
                places={places}
                // One that is wider than the box would fold back.
                notch={
                  reach > 0
                    ? [frame.y(Math.max(q1, median - reach)), frame.y(Math.min(q3, median + reach))]
                    : null
                }
                center={center}
                half={room * Math.max(0.2, share)}
                few={few}
              />
              {/* One for each place: several on top of each other look like one anyway. */}
              {points
                ? null
                : [...new Set(box.outliers)].map((value) => (
                    <span
                      key={`outlier ${value}`}
                      data-slot={`${slot}-outlier`}
                      className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-(--chart-color) bg-card forced-colors:border-[CanvasText]"
                      style={spot(upright, center, frame.y(value))}
                    />
                  ))}
              {spots.map((place, d) =>
                place ? (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: equal values have nothing else to tell them apart
                    key={d}
                    data-slot={`${slot}-dot`}
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) opacity-70 [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                    style={{
                      ...spot(
                        upright,
                        start + (upright ? place.x : place.y) * lane,
                        upright ? place.y : place.x,
                      ),
                      width: few ? 6 : dot,
                      height: few ? 6 : dot,
                    }}
                  />
                ) : null,
              )}
              {mean && box.mean !== undefined ? (
                <span
                  data-slot={`${slot}-mean`}
                  className="absolute size-[0.4375rem] -translate-x-1/2 -translate-y-1/2 rotate-45 border-[1.5px] border-foreground bg-card"
                  style={spot(upright, center, frame.y(box.mean))}
                />
              ) : null}
            </Slot>
          );
        }),
      )}
    </div>
  );
}

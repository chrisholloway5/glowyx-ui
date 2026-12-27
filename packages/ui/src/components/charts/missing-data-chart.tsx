"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useMemo,
  useRef,
  useState,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { round } from "../../lib/chart-utils.js";
import { limitText } from "../../lib/limit-text.js";
import {
  isMissingValue,
  type MissingColumn,
  missingData,
  missingOrder,
  missingStrips,
} from "../../lib/missing-data-math.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";

export interface MissingDataColumn<T = object> extends MissingColumn<T> {
  label: string;
}

export interface MissingDataChartLabels {
  /** The headings of the table. Default "Column", "Missing", "Share". */
  column: string;
  missing: string;
  share: string;
  /** The name of the list of columns. Default "Columns". */
  columns: string;
  /** What a column says as a button. Default "Phone: 2.1%, 214 missing". */
  item: (name: string, count: string, share: string) => string;
  /** The heading of the pairs. Default "Missing together". */
  together: string;
  /** Default "Phone and mail are missing together in 214 rows." */
  pair: (first: string, second: string, rows: number, rowsText: string) => string;
  /** Default "And 3 more pairs." */
  more: (count: number, countText: string) => string;
  /** The summary. Default "3 of 8 columns have holes. Phone has the most, 2.1% of 100 rows." */
  summary: (holed: number, columns: number, holedText: string, columnsText: string) => string;
  /** One column, or `count` that have as many holes each. Default "Phone and Mail have the most, each 2.1% of 100 rows." */
  most: (names: string, count: number, share: string, rows: number, rowsText: string) => string;
  /** In place of more than three names. Default "5 columns". */
  several: (count: number, countText: string) => string;
  /** Default "No column has a hole in 100 rows." */
  none: (rows: number, rowsText: string) => string;
}

export interface MissingDataChartOwnProps<T extends object = object>
  extends Omit<ChartFigureProps, "animate" | "indexLabel" | "noValueLabel"> {
  rows: readonly T[];
  columns: readonly MissingDataColumn<T>[];
  /** Whether a value isn't there. Default null, undefined, "", NaN and a date that is none. */
  isMissing?: ((value: unknown) => boolean) | undefined;
  /** The columns as given, or the one with the most holes first. Default "data". */
  sort?: "data" | "most-missing" | undefined;
  /** The id of a column by whose values the rows are drawn. Default as they are. */
  sortRowsBy?: string | undefined;
  /** The rows as they are, or those with the same holes side by side. Default "rows". */
  view?: "rows" | "together" | undefined;
  /** The id of the picked column. With it it changes only through this prop. Default its own. */
  value?: string | null | undefined;
  /** Default none. */
  defaultValue?: string | null | undefined;
  /** Default none. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The words, for another language. Default English. */
  labels?: Partial<MissingDataChartLabels> | undefined;
}
export type MissingDataChartProps<T extends object = object> = MissingDataChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type Erased = MissingDataChartOwnProps<object> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const rowsWord = (rows: number) => (rows === 1 ? "row" : "rows");

const english: MissingDataChartLabels = {
  column: "Column",
  missing: "Missing",
  share: "Share",
  columns: "Columns",
  // The name and the share first, as they are written on the button: a voice asks for what it sees.
  item: (name, count, share) => `${name}: ${share}, ${count} missing`,
  together: "Missing together",
  pair: (first, second, rows, text) =>
    `${first} and ${second} are missing together in ${text} ${rowsWord(rows)}.`,
  more: (count, text) => `And ${text} more ${count === 1 ? "pair" : "pairs"}.`,
  summary: (holed, columns, text, all) =>
    `${text} of ${all} ${columns === 1 ? "column" : "columns"} ${holed === 1 ? "has" : "have"} holes.`,
  most: (names, count, share, rows, text) =>
    `${names} ${count === 1 ? "has the most," : "have the most, each"} ${share} of ${text} ${rowsWord(rows)}.`,
  several: (_, text) => `${text} columns`,
  none: (rows, text) => `No column has a hole in ${text} ${rowsWord(rows)}.`,
};

/** The most strips that are drawn: with more rows a strip stands for several. */
const STRIPS = 200;
/** The most pairs that are written. */
const PAIRS = 5;
/** How strong a strip is. The faintest is still plain to see, and the full ink is one that is missing wholly. */
const LEVELS = [0.5, 0.65, 0.8, 1];
const levelOf = (share: number) => (share === 1 ? 3 : share > 0.5 ? 2 : share > 0.25 ? 1 : 0);

/** The strips of a column as one path for each strength. Neighbours of one strength are one block. */
function strokes(shares: readonly number[], left: number, width: number, high: number): string[] {
  const paths = LEVELS.map(() => "");
  for (let from = 0, to = 1; from < shares.length; from = to++) {
    const share = shares[from] as number;
    if (!share) continue;
    const level = levelOf(share);
    while (shares[to] && levelOf(shares[to] as number) === level) to++;
    paths[level] +=
      `M${round(left)} ${round(from * high)}h${round(width)}V${round(to * high)}h${round(-width)}z`;
  }
  return paths;
}

const Chart = forwardRef<HTMLElement, Erased>(function MissingDataChart(
  {
    rows,
    columns,
    isMissing = isMissingValue,
    sort = "data",
    sortRowsBy,
    view = "rows",
    value,
    defaultValue = null,
    onValueChange,
    labels: own,
    size = "md",
    format,
    locale: given,
    className,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  const words = { ...english, ...own } as MissingDataChartLabels;
  // Columns written in the app's render are new each time, and a press must not count the whole table again.
  const [kept, setKept] = useState(columns);
  const isSame =
    kept.length === columns.length &&
    kept.every(({ id, value }, c) => id === columns[c]?.id && value === columns[c]?.value);
  if (!isSame) setKept(columns);
  const counted = isSame ? kept : columns;
  const data = useMemo(() => missingData(rows, counted, isMissing), [rows, counted, isMissing]);
  const by = view === "together" ? "pattern" : columns.find((one) => one.id === sortRowsBy);
  const sorted =
    by === "pattern" || !by
      ? by
      : { value: by.value ?? ((row: object) => (row as Record<string, unknown>)[by.id]) };
  // biome-ignore lint/correctness/useExhaustiveDependencies: `sorted` is made anew each time, and these two say when it changes
  const strips = useMemo(
    () => missingStrips(data.holes, missingOrder(rows, data, sorted, isMissing), STRIPS),
    // eslint-disable-next-line -- `sorted` is made anew each time, and these two say when it changes
    [data, rows, view, sortRowsBy],
  );
  const whole = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(
    locale,
    format ?? { style: "percent", maximumFractionDigits: 1 },
  );
  const shareOf = (count: number) =>
    limitText(data.total ? count / data.total : 0, [0, 1], percent);
  const order = data.columns.map((_, c) => c);
  if (sort === "most-missing") {
    order.sort((a, b) => (data.columns[b]?.missing ?? 0) - (data.columns[a]?.missing ?? 0));
  }
  const nameOf = (id: string) => columns.find((one) => one.id === id)?.label ?? id;
  const [picked, setPicked] = useOwnState(value, defaultValue, onValueChange);
  const [at, setAt] = useState<string | null>(null);
  const [pointed, setPointed] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const ids = order.map((c) => data.columns[c]?.id as string);
  // The one that Tab reaches: where the reader was, else the picked one, else the first.
  const tabbed = [at, picked, ids[0]].find((id) => id != null && ids.includes(id));
  useFocusHandover(list, ids.join(), () =>
    list.current?.querySelector<HTMLElement>('[tabindex="0"]'),
  );

  const holed = data.columns.filter((column) => column.missing > 0).length;
  const most = Math.max(0, ...data.columns.map((column) => column.missing));
  // Those that share the first place are named together: none of them has the most by itself.
  const worst = data.columns.filter((column) => column.missing === most);
  const total = whole.format(data.total);
  const summaryText = holed
    ? [
        words.summary(holed, columns.length, whole.format(holed), whole.format(columns.length)),
        words.most(
          worst.length > 3
            ? words.several(worst.length, whole.format(worst.length))
            : new Intl.ListFormat(locale as string).format(worst.map(({ id }) => nameOf(id))),
          worst.length,
          shareOf(most),
          data.total,
          total,
        ),
      ].join(" ")
    : words.none(data.total, total);
  const marked = pointed ?? picked;
  const heights = { sm: "h-32", md: "h-48", lg: "h-72" }[size];
  const wide = 100 / Math.max(1, columns.length);
  const count = strips[0]?.length ?? 0;
  const high = 100 / Math.max(1, count);

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot="missing-data-chart"
      className={cn("min-w-0", className)}
      empty={rows.length === 0 || columns.length === 0}
      summaryText={summaryText}
      table={{
        head: [words.column, words.missing, words.share],
        rows: order.map((c) => {
          const column = data.columns[c] as { id: string; missing: number };
          return {
            header: nameOf(column.id),
            cells: [whole.format(column.missing), shareOf(column.missing)],
          };
        }),
      }}
    >
      <div data-slot="missing-data-chart-body" className="flex min-w-0 flex-wrap items-start gap-3">
        <svg
          data-slot="missing-data-chart-plot"
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className={cn(
            "min-w-0 flex-[1_1_12rem] rounded-sm border border-border text-foreground",
            heights,
          )}
          onPointerLeave={() => setPointed(null)}
        >
          {order.map((c, place) => {
            const id = ids[place] as string;
            const paths = strokes(strips[c] ?? [], (place + 0.1) * wide, wide * 0.8, high);
            return (
              <g
                key={id}
                data-slot="missing-data-chart-column"
                data-column={id}
                onPointerEnter={() => setPointed(id)}
              >
                <rect
                  data-slot="missing-data-chart-hit"
                  x={place * wide}
                  y={0}
                  width={wide}
                  height={100}
                  className="fill-transparent"
                />
                {paths.map((d, level) =>
                  d ? (
                    <path
                      key={LEVELS[level]}
                      data-slot="missing-data-chart-holes"
                      data-level={LEVELS[level]}
                      d={d}
                      fillOpacity={LEVELS[level]}
                      className="fill-current forced-colors:fill-[CanvasText]"
                    />
                  ) : null,
                )}
                {marked === id ? (
                  <rect
                    data-slot="missing-data-chart-mark"
                    x={place * wide}
                    y={0}
                    width={wide}
                    height={100}
                    vectorEffect="non-scaling-stroke"
                    className="pointer-events-none fill-none stroke-2 stroke-primary forced-colors:stroke-[Highlight]"
                  />
                ) : null}
              </g>
            );
          })}
        </svg>
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for fields, and these are buttons */}
        <div
          ref={list}
          role="group"
          aria-label={words.columns}
          data-slot="missing-data-chart-list"
          className="flex min-w-0 flex-[1_1_10rem] flex-col gap-0.5"
        >
          {order.map((c, place) => {
            const column = data.columns[c] as { id: string; missing: number };
            const name = nameOf(column.id);
            return (
              <button
                key={column.id}
                type="button"
                data-slot="missing-data-chart-item"
                data-column={column.id}
                tabIndex={column.id === tabbed ? 0 : -1}
                aria-pressed={column.id === picked}
                suppressHydrationWarning
                aria-label={words.item(name, whole.format(column.missing), shareOf(column.missing))}
                className={cn(
                  "flex min-h-6 min-w-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-between gap-2 rounded-sm border border-transparent px-1.5 text-start focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
                  column.id === marked && "bg-accent text-accent-foreground",
                  // A border without a colour has one in forced colours.
                  column.id === picked
                    ? "border-primary font-medium forced-colors:border-[Highlight]"
                    : "forced-colors:border-[Canvas]",
                )}
                onClick={() => setPicked(column.id === picked ? null : column.id)}
                onFocus={() => {
                  setAt(column.id);
                  setPointed(column.id);
                }}
                onBlur={() => setPointed(null)}
                onPointerEnter={() => setPointed(column.id)}
                onPointerLeave={() => setPointed(null)}
                onKeyDown={(event) => {
                  const last = ids.length - 1;
                  // Down the list, which is from left to right across the drawing.
                  const next = {
                    ArrowDown: place + 1,
                    ArrowRight: place + 1,
                    ArrowUp: place - 1,
                    ArrowLeft: place - 1,
                    Home: 0,
                    End: last,
                  }[event.key];
                  if (next === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
                  event.preventDefault();
                  const buttons = list.current?.querySelectorAll("button");
                  buttons?.[Math.min(last, Math.max(0, next))]?.focus();
                }}
              >
                <bdi data-slot="missing-data-chart-name" className="min-w-0 wrap-anywhere">
                  {name}
                </bdi>{" "}
                <span data-slot="missing-data-chart-share" className="shrink-0 tabular-nums">
                  <bdi data-slot="missing-data-chart-share-text" suppressHydrationWarning>
                    {shareOf(column.missing)}
                  </bdi>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {data.together.length ? (
        <div data-slot="missing-data-chart-together" className="flex min-w-0 flex-col gap-1">
          <p data-slot="missing-data-chart-heading" className="m-0 font-medium">
            {words.together}
          </p>
          <ul
            data-slot="missing-data-chart-pairs"
            className="m-0 flex list-none flex-col gap-0.5 p-0"
          >
            {data.together.slice(0, PAIRS).map(({ ids: [first = "", second = ""], count }) => (
              <li
                key={`${first}\n${second}`}
                data-slot="missing-data-chart-pair"
                suppressHydrationWarning
              >
                {words.pair(nameOf(first), nameOf(second), count, whole.format(count))}
              </li>
            ))}
          </ul>
          {data.together.length > PAIRS ? (
            <p
              data-slot="missing-data-chart-more"
              className="m-0 text-muted-foreground"
              suppressHydrationWarning
            >
              {words.more(data.together.length - PAIRS, whole.format(data.together.length - PAIRS))}
            </p>
          ) : null}
        </div>
      ) : null}
    </ChartFigure>
  );
});

/** Where a table has holes: which columns, which rows, and which gaps come together. It fills nothing in. */
export const MissingDataChart = Chart as unknown as <T extends object>(
  props: MissingDataChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;

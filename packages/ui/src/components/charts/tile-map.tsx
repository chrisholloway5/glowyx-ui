"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useMemo,
  useRef,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useChartCursor } from "../../hooks/use-chart-cursor.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { type ColorScaleOptions, colorSteps, noValueFill } from "../../lib/chart-color-scale.js";
import { seriesStyle, shadeOf } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { exactFormat, type LabelKey, labelOf, readValue, round } from "../../lib/chart-utils.js";
import { mapStep } from "../../lib/mark-steps.js";
import {
  layTiles,
  matchTiles,
  type TileLayoutName,
  type TilePlace,
  tileLayouts,
  tileUnder,
} from "../../lib/tile-map-layouts.js";
import { ChartFigure, ChartFigurePlot, type ChartFigureProps } from "./chart-figure.js";
import { ChartScaleLegend } from "./chart-scale-legend.js";
import { ChartTooltip } from "./chart-tooltip.js";
import { MarkAction } from "./mark-action.js";
import { TileMapTiles, tileCorner } from "./tile-map-tiles.js";

/** A kind of place, for a map that shows no number. */
export interface TileMapCategory {
  /** What stands in the data. */
  key: string;
  label: string;
  /** Any CSS colour. Default the chart colours, in order. */
  color?: string | undefined;
  /** A letter or two for it, which `showValues` and forced colours write on the tile. Default the label's first letter. */
  mark?: string | undefined;
}

export interface TileMapOwnProps<T extends object = object>
  extends Omit<ChartFigureProps, "animate"> {
  /** One row for each place, in any order. */
  data: readonly T[];
  /** The field with the place's code, or its name. */
  index: LabelKey<T>;
  /** The number field, and what it is called. With `categories` the field that holds the key of one. */
  series: { key: LabelKey<T>; label: string };
  /** Where the places lie: a layout by name, or your own. */
  layout: TileLayoutName | readonly TilePlace[];
  /** Default "square". */
  tile?: "square" | "hexagon" | undefined;
  /** How values turn into steps of colour. Default five equal steps from little to much. */
  scale?: ColorScaleOptions | undefined;
  /** What the places can be, when they have a kind and not a number. */
  categories?: readonly TileMapCategory[] | undefined;
  /** Writes the value below the code, where a tile has room for it. Default false. */
  showValues?: boolean | undefined;
  /** Explains the colours below the map. Default true. */
  legend?: boolean | undefined;
  /** How large a tile gets: 2.25, 3 or 4rem. In a narrow place all get smaller. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** The picked place, by its `id` in the layout, when you hold it. */
  value?: string | null | undefined;
  /** The place that is picked to begin with. */
  defaultValue?: string | null | undefined;
  /** Called with the picked place's `id`, and with null when it is picked again. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** How a place stands among the others. Default "3rd of 50". An empty text leaves it out. */
  rankText?: ((rank: number, count: number) => string) | undefined;
  /** The summary for screen readers. Default "Highest: {highest} in {highestAt}. Lowest: {lowest} in {lowestAt}." */
  extremesLabel?: string | undefined;
  /** Names codes that the layout doesn't have. Default "Not on this map: {names}". */
  unknownLabel?: string | undefined;
  /** The button below. Default "Select {name}" and "Deselect {name}". */
  actionText?: ((name: string, picked: boolean) => string) | undefined;
  /** What stands there before a tile was pointed at. Default "Point at a tile to select it". */
  hintLabel?: string | undefined;
}

export type TileMapProps<T extends object = object> = TileMapOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type ErasedProps = Omit<TileMapOwnProps<object>, "index" | "series"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: { key: string; label: string };
  };

const slot = "tile-map";

/** The most a tile grows to, in rem, and the height without data. */
const sizes = { sm: 2.25, md: 3, lg: 4 } as const;
const blanks = { sm: "min-h-40", md: "min-h-64", lg: "min-h-96" } as const;

const ordinal = /* @__PURE__ */ new Intl.PluralRules("en", { type: "ordinal" });
const endings: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "st", two: "nd", few: "rd" };
const inEnglish = (rank: number, count: number) =>
  `${rank}${endings[ordinal.select(rank)] ?? "th"} of ${count}`;

const Chart = forwardRef<HTMLElement, ErasedProps>(function TileMap(
  {
    data,
    index,
    series,
    layout,
    tile = "square",
    scale,
    categories,
    showValues = false,
    legend = true,
    size = "md",
    value,
    defaultValue,
    onValueChange,
    rankText = inEnglish,
    extremesLabel = "Highest: {highest} in {highestAt}. Lowest: {lowest} in {lowestAt}.",
    unknownLabel = "Not on this map: {names}",
    actionText = (name, picked) => `${picked ? "Deselect" : "Select"} ${name}`,
    hintLabel = "Point at a tile to select it",
    format,
    locale: givenLocale,
    indexLabel,
    noValueLabel = "No data",
    className,
    style,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const hex = tile === "hexagon";
  const given = typeof layout === "string" ? tileLayouts[layout] : layout;
  // By name: so the slider's Home and End lead to the first and the last one, as in the table.
  const places = useMemo(() => {
    const { compare } = new Intl.Collator(locale);
    return [...given].sort((a, b) => compare(a.name, b.name));
  }, [given, locale]);
  const grid = useMemo(() => layTiles(places, hex), [places, hex]);
  const step = useMemo(
    () =>
      mapStep(
        grid.tiles.map((box) => ({ x: box.left, y: box.top })),
        { aspect: grid.across / grid.down },
      ),
    [grid],
  );

  const { rowOf, unknown } = matchTiles(
    places,
    data.map((row) => labelOf(row, index)),
  );
  const values = data.map((row) => (categories ? null : readValue(row, series.key)));
  const number = exactFormat(values, locale, format);
  // Of the places that are drawn: a code that isn't on the map mustn't leave all others pale.
  const steps = colorSteps(
    rowOf.map((row) => (row === null ? null : values[row])),
    scale,
  );
  const looks = categories?.map(({ color }, i) => shadeOf(seriesStyle(i, color).color, 0));
  const markOf = ({ label, mark = label.slice(0, 1) }: TileMapCategory) => mark;
  /** What a row of the data says: its text, what is written on the tile, and the colours. */
  const read = (row: number | null) => {
    const value = row === null ? null : (values[row] ?? null);
    const key = row === null || !categories ? "" : labelOf(data[row] as object, series.key);
    const kind = categories?.find((one) => one.key === key);
    const at = kind && categories ? categories.indexOf(kind) : steps.stepOf(value);
    return {
      value,
      // A kind that nobody has described is still said.
      text: kind?.label ?? (key || (value === null ? noValueLabel : number.format(value))),
      mark: kind ? markOf(kind) : value === null ? "" : number.format(value),
      fill: at === null ? undefined : (looks?.[at]?.fill ?? steps.colors[at]),
      ink: at === null ? undefined : (looks?.[at]?.text ?? steps.onColors[at]),
    };
  };
  const cells = places.map((place, i) => ({ ...place, ...read(rowOf[i] ?? null) }));
  const known = cells.flatMap(({ value }) => (value === null ? [] : [value]));
  const rankOf = (value: number | null) =>
    value === null ? "" : rankText(1 + known.filter((other) => other > value).length, known.length);

  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  // A value alone shows which one is picked, and leaves picking to something else on the page.
  const canPick =
    onValueChange !== undefined || (value === undefined && defaultValue !== undefined);
  const pickedAt = picked === null ? -1 : places.findIndex(({ id }) => id === picked);
  const pick = (at: number) => setPicked(at === pickedAt ? null : (places[at] as TilePlace).id);

  const plotRef = useRef<HTMLDivElement>(null);
  const cursor = useChartCursor({
    items: places.map(({ id }) => id),
    plotRef,
    start: Math.max(0, pickedAt),
    locate: (pointer) => tileUnder(pointer, grid),
    step,
    textAt: (at) => {
      const cell = cells[at];
      if (!cell) return "";
      const rank = rankOf(cell.value);
      return `${cell.name}: ${cell.text}${rank && `, ${rank}`}`;
    },
    onPick: canPick ? pick : undefined,
  });
  const active = cursor.active === null ? undefined : cells[cursor.active];
  const box = cursor.active === null ? undefined : grid.tiles[cursor.active];
  // The tile one was on last, and before that the picked one, which can then be let go.
  const lastAt = cursor.index ?? pickedAt;
  const last = cells[lastAt];

  const [high, low] = [Math.max(...known), Math.min(...known)];
  const at = (value: number) => cells.find((cell) => cell.value === value)?.name ?? "";
  const summary = categories
    ? categories
        .map(({ label }) => `${label}: ${cells.filter(({ text }) => text === label).length}`)
        .join(", ")
    : known.length > 0
      ? fillTemplate(extremesLabel, {
          highest: number.format(high),
          highestAt: at(high),
          lowest: number.format(low),
          lowestAt: at(low),
        })
      : undefined;

  const missing = cells.some(({ fill }) => fill === undefined);
  const edge = exactFormat(steps.edges.filter(Number.isFinite), locale, format);
  const empty =
    places.length === 0 ||
    data.every((row, i) => (categories ? !labelOf(row, series.key) : values[i] === null));

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      classes="w-full max-w-(--glowyx-tile-map-width)"
      className={cn(empty && blanks[size], className)}
      style={
        {
          "--glowyx-tile-map-width": `${round((grid.across || 11) * sizes[size])}rem`,
          ...style,
        } as CSSProperties
      }
      empty={empty}
      summaryText={summary}
      table={{
        head: [indexLabel ?? index, series.label],
        rows: [
          ...cells.map(({ name, text }) => ({ header: name, cells: [text] })),
          ...unknown.map(({ code, row }) => ({ header: code, cells: [read(row).text] })),
        ],
      }}
      handle={{
        label: props.label,
        rows: places.map(({ name }) => name),
        values: [cells.map((cell) => cell.value)],
        visible: places.map((_, i) => i),
        series: [
          {
            ...seriesStyle(0),
            ...series,
            index: 0,
            hidden: false,
            dimmed: false,
            muted: false,
            axis: "start",
            swatch: "cell",
          },
        ],
        show: cursor.show,
        hide: cursor.hide,
      }}
    >
      <ChartFigurePlot
        slot={slot}
        label={props.label}
        cursor={cursor}
        plotRef={plotRef}
        aspect={`${round(grid.across)} / ${round(grid.down)}`}
      >
        <TileMapTiles
          cells={cells}
          grid={grid}
          showValues={showValues}
          active={cursor.active}
          picked={pickedAt}
        />
        {active && box ? (
          <ChartTooltip
            x={box.left + box.width / 2}
            // From the tile's own edge, on the side where the tooltip has room.
            y={box.top + (box.top < 50 ? box.height : 0)}
            clear={6}
            title={active.name}
            rows={[
              {
                label: series.label,
                value: active.text,
                color: active.fill,
                swatch: active.fill ? "cell" : undefined,
              },
            ]}
            note={rankOf(active.value)}
          />
        ) : null}
      </ChartFigurePlot>
      {legend && categories ? (
        <ul
          // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
          role="list"
          data-slot={`${slot}-legend`}
          className="flex min-w-0 list-none flex-wrap gap-x-4 gap-y-2 text-muted-foreground"
        >
          {[...categories, ...(missing ? [null] : [])].map((kind, i) => (
            <li
              key={kind?.key ?? ""}
              data-slot={`${slot}-kind`}
              className="flex min-w-0 items-center gap-1.5"
            >
              <span
                aria-hidden="true"
                data-slot={`${slot}-swatch`}
                className={cn(
                  "flex h-4 min-w-4 shrink-0 items-center justify-center px-1 text-[0.625rem] leading-none [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
                  tileCorner,
                  !kind && [noValueFill, "border border-border"],
                )}
                style={{ background: looks?.[i]?.fill, color: looks?.[i]?.text }}
              >
                {kind ? (
                  <span
                    data-slot={`${slot}-swatch-mark`}
                    className={showValues ? undefined : "not-forced-colors:hidden"}
                  >
                    {markOf(kind)}
                  </span>
                ) : null}
              </span>
              <span data-slot={`${slot}-kind-label`} className="wrap-anywhere min-w-0">
                <bdi>{kind?.label ?? noValueLabel}</bdi>
              </span>
            </li>
          ))}
        </ul>
      ) : legend ? (
        <ChartScaleLegend
          slot={`${slot}-legend`}
          scale={steps}
          format={edge.format}
          noValue={missing}
          noValueLabel={noValueLabel}
        />
      ) : null}
      {unknown.length > 0 ? (
        <p data-slot={`${slot}-unknown`} className="wrap-anywhere text-muted-foreground">
          {fillTemplate(unknownLabel, {
            names: `${unknown
              .slice(0, 10)
              .map(({ code }) => code)
              .join(", ")}${unknown.length > 10 ? ", …" : ""}`,
          })}
        </p>
      ) : null}
      {canPick ? (
        <MarkAction
          slot={`${slot}-action`}
          text={last?.name ?? hintLabel}
          actionLabel={last && actionText(last.name, last.id === picked)}
          onAction={last && (() => pick(lastAt))}
        />
      ) : null}
    </ChartFigure>
  );
});

/** A country or a town as tiles of one size, each shaded by its number or its kind. */
export const TileMap = Chart as unknown as <T extends object>(
  props: TileMapProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;

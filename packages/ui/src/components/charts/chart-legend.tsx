"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  useContext,
  useId,
  useRef,
  useState,
} from "react";
import { ChartContext, type ChartSwatchKind, useOwnState } from "../../hooks/chart-context.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { pointShapes, seriesStyle } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { colorOf } from "../../lib/chart-utils.js";

const boxes = {
  bar: "size-(--glowyx-chart-legend-swatch-size,--spacing(2.5)) rounded-[calc(var(--radius)/4)]",
  dot: "size-(--glowyx-chart-legend-swatch-size,--spacing(2.5)) rounded-full bg-(--chart-color)",
} as const;

export interface ChartSwatchProps {
  swatch: ChartSwatchKind;
  /** The series' place among all of the chart, which gives it its dash, its fill and its shape. */
  index: number;
  /** Any CSS colour. Default the chart colour of that place. */
  color?: string | undefined;
  /** Whether the series is switched off: the swatch is then an outline. Default false. */
  hollow?: boolean | undefined;
}

/** The sample before a series' name: it repeats the dash, the fill or the shape, so that names and marks meet without colour. */
export function ChartSwatch({ swatch, index, color, hollow = false }: ChartSwatchProps) {
  const style = seriesStyle(index, color);
  if (swatch === "area") {
    // The line of the layer, and the tint below it. A stack dashes its lines only where there are no colours.
    return (
      <svg
        aria-hidden="true"
        data-slot="chart-swatch"
        viewBox="0 0 14 10"
        className={cn(
          "block h-(--glowyx-chart-legend-swatch-size,--spacing(2.5)) w-[calc(var(--glowyx-chart-legend-swatch-size,--spacing(2.5))*1.4)] shrink-0",
          hollow && "opacity-40",
        )}
        style={{ ...colorOf(style.color), "--chart-dash": style.dash || "none" } as CSSProperties}
      >
        <path
          data-slot="chart-swatch-tint"
          d="M0 0H14V10H0Z"
          className={cn(
            "fill-(--chart-color) [fill-opacity:0.28] forced-colors:fill-none",
            hollow && "fill-none",
          )}
        />
        <path
          data-slot="chart-swatch-edge"
          d="M0 1H14"
          strokeWidth="2"
          className="stroke-(--chart-color) forced-colors:stroke-[CanvasText] forced-colors:[stroke-dasharray:var(--chart-dash)]"
        />
      </svg>
    );
  }
  if (swatch === "cell") {
    // Without colours all full fills look alike, so its edge then has the dash that the marks' edges have.
    return (
      <svg
        aria-hidden="true"
        data-slot="chart-swatch"
        viewBox="0 0 10 10"
        className={cn(
          "block size-(--glowyx-chart-legend-swatch-size,--spacing(2.5)) shrink-0",
          hollow && "opacity-40",
        )}
        style={{ ...colorOf(style.color), "--chart-dash": style.dash || "none" } as CSSProperties}
      >
        <rect
          data-slot="chart-swatch-cell"
          x="0.75"
          y="0.75"
          width="8.5"
          height="8.5"
          rx="1.5"
          strokeWidth="1.5"
          className={cn(
            "fill-(--chart-color) stroke-(--chart-color) forced-colors:fill-none forced-colors:stroke-[CanvasText] forced-colors:[stroke-dasharray:var(--chart-dash)]",
            hollow && "fill-none",
          )}
        />
      </svg>
    );
  }
  if (swatch === "line" || swatch === "point") {
    const line = swatch === "line";
    return (
      <svg
        aria-hidden="true"
        data-slot="chart-swatch"
        viewBox={line ? "0 0 16 2" : "0 0 10 10"}
        className={cn(
          "block shrink-0 overflow-visible forced-colors:stroke-[CanvasText]",
          line
            ? "h-[calc(var(--glowyx-chart-legend-swatch-size,--spacing(2.5))*0.2)] w-[calc(var(--glowyx-chart-legend-swatch-size,--spacing(2.5))*1.6)] stroke-(--chart-color)"
            : "size-(--glowyx-chart-legend-swatch-size,--spacing(2.5))",
          hollow && "opacity-40",
        )}
        style={colorOf(style.color)}
      >
        {line ? (
          <line
            x1="0"
            y1="1"
            x2="16"
            y2="1"
            strokeWidth="2"
            strokeDasharray={style.dash || undefined}
            strokeLinecap={style.cap}
          />
        ) : (
          <path
            data-slot="chart-swatch-shape"
            d={pointShapes[style.shape]}
            className={
              hollow
                ? "fill-none stroke-(--chart-color)"
                : "fill-(--chart-color) stroke-none forced-colors:fill-[CanvasText]"
            }
          />
        )}
      </svg>
    );
  }
  return (
    <span
      aria-hidden="true"
      data-slot="chart-swatch"
      className={cn(
        "shrink-0 [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
        boxes[swatch],
        swatch === "bar" && style.fill,
        hollow && "border-[1.5px] border-(--chart-color) bg-transparent bg-none",
      )}
      style={colorOf(style.color)}
    />
  );
}

export interface ChartLegendSeries {
  key: string;
  label: string;
  /** Any CSS colour. Default the chart colour of its place in the list. */
  color?: string | undefined;
  /** Its own sample, in a chart that mixes bars and lines. */
  swatch?: ChartSwatchKind | undefined;
}

export interface ChartLegendOwnProps {
  /** What to name, in the chart's order. */
  series: readonly ChartLegendSeries[];
  /** The sample before each name: as the chart draws it. Default "line". */
  swatch?: ChartSwatchKind | undefined;
  /** A text after each name, by its key, such as the latest value. With one the legend is a table. */
  values?: Readonly<Record<string, string>> | undefined;
  /** A second text in grey, by key, such as a share. */
  shares?: Readonly<Record<string, string>> | undefined;
  /**
   * "toggle" makes each name a button that hides or shows its series; a double press, or Shift with a press, leaves only
   * that one. "select" lets people pick one name. Default "static".
   */
  mode?: "static" | "toggle" | "select" | undefined;
  /** The hidden keys in mode "toggle", when you hold them. */
  hidden?: readonly string[] | undefined;
  /** The keys that are hidden to begin with. */
  defaultHidden?: readonly string[] | undefined;
  onHiddenChange?: ((keys: readonly string[]) => void) | undefined;
  /** The picked key in mode "select", or null, when you hold it. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** The key that was picked. Null when the picked one is pressed again. */
  onValueChange?: ((key: string | null) => void) | undefined;
  /** The key a mouse or the focus is on, to let the others fade, and null when it goes. */
  onItemHover?: ((key: string | null) => void) | undefined;
  /** A row above or below the plot, or a column beside it. Default "top". */
  placement?: "top" | "bottom" | "end" | undefined;
  /** Default "sm", the size of a chart's own text. */
  size?: "sm" | "md" | undefined;
  /** Names the group of buttons. Default "Series". */
  label?: string | undefined;
  /** Headers of the table that `values` and `shares` make. Default "Value" and "Share". */
  valueLabel?: string | undefined;
  shareLabel?: string | undefined;
  /** On the button that unfolds more than eight names, with a place for {count}. Default "Show all {count}". */
  showAllLabel?: string | undefined;
  /** Default "Show fewer". */
  showFewerLabel?: string | undefined;
}

export type ChartLegendProps = ChartLegendOwnProps &
  Omit<PartProps<"div">, "children" | "defaultValue" | "hidden">;

/** This many names show in a row before the rest fold away. */
const SHOWN = 8;

const itemButton =
  "-mx-1 flex min-h-6 min-w-6 cursor-(--glowyx-cursor-action,pointer) items-center gap-1.5 rounded-sm px-1 text-start transition-colors duration-150 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none";

export interface ChartLegendItemProps {
  item: ChartLegendSeries;
  index: number;
  swatch: ChartSwatchKind;
  /** What a press does. Without it the item is plain text. */
  onPress?: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined;
  /** For a button: shown, or picked. */
  pressed?: boolean | undefined;
  /** Whether its series is switched off. Default false. */
  off?: boolean | undefined;
  onHover?: ((key: string | null) => void) | undefined;
}

/** One name with its sample: a text, or a button when a press does something. */
export function ChartLegendItem({
  item,
  index,
  swatch,
  onPress,
  pressed,
  off = false,
  onHover,
}: ChartLegendItemProps) {
  const inside = (
    <>
      <ChartSwatch swatch={item.swatch ?? swatch} index={index} color={item.color} hollow={off} />
      <span
        data-slot="chart-legend-label"
        className={cn("wrap-anywhere min-w-0", off && "line-through decoration-1")}
      >
        {item.label}
      </span>
    </>
  );
  if (!onPress) {
    return (
      <span
        data-slot="chart-legend-item"
        className="flex min-w-0 items-center gap-1.5"
        onPointerEnter={onHover ? () => onHover(item.key) : undefined}
        onPointerLeave={onHover ? () => onHover(null) : undefined}
      >
        {inside}
      </span>
    );
  }
  return (
    <button
      type="button"
      data-slot="chart-legend-item"
      aria-pressed={pressed}
      className={cn(itemButton, pressed && "text-foreground")}
      onClick={onPress}
      // A finger presses to hide, and would leave the others faded.
      onPointerEnter={(event) => event.pointerType === "touch" || onHover?.(item.key)}
      onPointerLeave={() => onHover?.(null)}
      onFocus={(event) => event.currentTarget.matches(":focus-visible") && onHover?.(item.key)}
      onBlur={() => onHover?.(null)}
    >
      {inside}
    </button>
  );
}

/** Names the series of a chart, and lets people hide them, single one out or pick one. For several charts at once, too. */
export const ChartLegend = forwardRef<HTMLElement, ChartLegendProps>(function ChartLegend(
  {
    series,
    swatch = "line",
    values,
    shares,
    mode = "static",
    hidden: givenHidden,
    defaultHidden = [],
    onHiddenChange,
    value: givenValue,
    defaultValue = null,
    onValueChange,
    onItemHover,
    placement = "top",
    size = "sm",
    label = "Series",
    valueLabel = "Value",
    shareLabel = "Share",
    showAllLabel = "Show all {count}",
    showFewerLabel = "Show fewer",
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const [hidden, setHidden] = useOwnState(givenHidden, defaultHidden, onHiddenChange);
  const [value, setValue] = useOwnState(givenValue, defaultValue, onValueChange);
  const [open, setOpen] = useState(false);
  const listId = useId();
  /** Whether a series stood alone when the first press of a double one came. */
  const alone = useRef(false);
  const column = placement === "end";
  const isStatic = mode === "static";
  const inChart = useContext(ChartContext) !== null;
  const asTable = values !== undefined || shares !== undefined;

  const press = (key: string) => (event: MouseEvent<HTMLButtonElement>) => {
    if (mode === "select") {
      setValue(value === key ? null : key);
      return;
    }
    const shown = series.filter((item) => !hidden.includes(item.key));
    const only = shown.length === 1 && shown[0]?.key === key;
    const others = series.flatMap((item) => (item.key === key ? [] : [item.key]));
    if (event.detail === 2) {
      // The first press has switched this one, or brought all back; this one says what was meant.
      setHidden(alone.current ? [] : others);
      return;
    }
    alone.current = only;
    // Nobody should face an empty chart: the last one brings the others back.
    if (only) setHidden([]);
    else if (event.shiftKey) setHidden(others);
    else setHidden(hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key]);
  };

  const itemOf = (item: ChartLegendSeries, index: number) => {
    const off = mode === "toggle" && hidden.includes(item.key);
    return (
      <ChartLegendItem
        item={item}
        index={index}
        swatch={swatch}
        off={off}
        pressed={mode === "select" ? value === item.key : !off}
        onPress={isStatic ? undefined : press(item.key)}
        onHover={onItemHover}
      />
    );
  };

  const folds = !column && !asTable && series.length > SHOWN;
  const listed = folds && !open ? series.slice(0, SHOWN) : series;
  let content: ReactNode;
  if (asTable) {
    content = (
      <table data-slot="chart-legend-table" className="border-collapse">
        <thead data-slot="chart-legend-head">
          <tr>
            {[label, ...(values ? [valueLabel] : []), ...(shares ? [shareLabel] : [])].map(
              (text) => (
                <th key={text} scope="col" data-slot="chart-legend-head-cell" className="p-0">
                  <span data-slot="chart-legend-head-text" className="sr-only">
                    {text}
                  </span>
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {series.map((item, index) => (
            <tr key={item.key}>
              <th
                scope="row"
                data-slot="chart-legend-name"
                className="min-w-0 py-0.5 ps-0 pe-4 text-start font-normal"
              >
                {itemOf(item, index)}
              </th>
              {[values, shares].map((texts, i) =>
                texts ? (
                  <td
                    key={i === 0 ? "value" : "share"}
                    data-slot={i === 0 ? "chart-legend-value" : "chart-legend-share"}
                    className={cn(
                      "py-0.5 ps-0 pe-3 text-end tabular-nums last:pe-0",
                      i === 0 && "text-foreground",
                    )}
                  >
                    <bdi suppressHydrationWarning>{texts[item.key]}</bdi>
                  </td>
                ) : null,
              )}
            </tr>
          ))}
        </tbody>
      </table>
    );
  } else {
    content = (
      <ul
        // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
        role="list"
        id={listId}
        data-slot="chart-legend-list"
        // Inside a chart its table and its slider name every series.
        aria-hidden={isStatic && inChart ? "true" : undefined}
        className={cn(
          "flex min-w-0 list-none gap-x-(--glowyx-chart-legend-gap,--spacing(4)) gap-y-1",
          column ? "flex-col" : "flex-wrap items-center",
        )}
      >
        {listed.map((item, index) => (
          <li key={item.key} data-slot="chart-legend-row" className="flex min-w-0 max-w-full">
            {itemOf(item, index)}
          </li>
        ))}
      </ul>
    );
  }

  return usePart(
    "div",
    "chart-legend",
    cn(
      "relative flex min-w-0 shrink-0 flex-wrap items-start gap-x-(--glowyx-chart-legend-gap,--spacing(4)) gap-y-1 text-muted-foreground",
      size === "sm" ? "text-xs" : "text-sm",
      // Beside the plot it takes the height there is and scrolls; below a narrow one it has a height of its own.
      column &&
        "max-h-(--glowyx-chart-legend-list-height,--spacing(32)) overflow-y-auto p-1 @sm:max-h-full @sm:max-w-[40%]",
    ),
    {
      ...props,
      children: (
        <>
          {content}
          {folds ? (
            <button
              type="button"
              data-slot="chart-legend-more"
              aria-expanded={open}
              aria-controls={listId}
              className={cn(itemButton, "underline underline-offset-2")}
              onClick={() => setOpen(!open)}
            >
              {open ? showFewerLabel : fillTemplate(showAllLabel, { count: series.length })}
            </button>
          ) : null}
        </>
      ),
    },
    ref,
    {
      "data-mode": mode,
      "data-placement": placement,
      ...(isStatic || asTable ? {} : { role: "group", "aria-label": label }),
    },
  );
});

export interface ChartSizeLegendOwnProps {
  /** Up to three sizes, as the chart draws them: the diameter in pixels, and what it stands for. */
  sizes: readonly { size: number; label: string }[];
  /** Says what the size means, such as "Population". */
  label: string;
}
export type ChartSizeLegendProps = ChartSizeLegendOwnProps & Omit<PartProps<"div">, "children">;

/** The key to a chart whose marks grow with a number: circles in each other, each with its number. */
export const ChartSizeLegend = forwardRef<HTMLElement, ChartSizeLegendProps>(
  function ChartSizeLegend({ sizes, label, ...props }, ref: ForwardedRef<HTMLElement>) {
    const sorted = [...sizes].sort((a, b) => b.size - a.size);
    const largest = sorted[0]?.size ?? 0;
    // Each number stands level with the top of its circle, and never nearer to the one above than a line is high.
    let bottom = 0;
    const lines = sorted.map(({ size }) => {
      const top = Math.max(bottom, largest - size);
      const gap = top - bottom;
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      bottom = top + 16;
      return gap;
    });
    return usePart(
      "div",
      "chart-size-legend",
      "flex min-w-0 flex-wrap items-end gap-x-3 gap-y-1 text-muted-foreground text-xs",
      {
        ...props,
        children: (
          <>
            <span data-slot="chart-size-legend-label" className="wrap-anywhere min-w-0">
              {label}
            </span>
            <span data-slot="chart-size-legend-key" className="flex shrink-0 items-start gap-2">
              <span
                aria-hidden="true"
                data-slot="chart-size-legend-circles"
                className="relative mt-2 block"
                style={{ width: largest, height: largest }}
              >
                {sorted.map(({ size, label: text }) => (
                  <span
                    key={text}
                    data-slot="chart-size-legend-circle"
                    className="absolute bottom-0 rounded-full border border-current"
                    style={{ width: size, height: size, insetInlineStart: (largest - size) / 2 }}
                  />
                ))}
              </span>
              <span data-slot="chart-size-legend-numbers" className="block">
                {sorted.map(({ label: text }, i) => (
                  <bdi
                    key={text}
                    data-slot="chart-size-legend-number"
                    className="flex h-4 items-center whitespace-nowrap tabular-nums"
                    style={{ marginTop: lines[i] }}
                  >
                    {text}
                  </bdi>
                ))}
              </span>
            </span>
          </>
        ),
      },
      ref,
    );
  },
);

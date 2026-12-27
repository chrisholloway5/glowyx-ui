"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { seriesStyle, toneStyle } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { colorOf, exactFormat, round, shares } from "../../lib/chart-utils.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

export interface BarListItem {
  /** What the row is called. It also tells the rows apart. */
  name: string;
  /** Null for one that isn't known. One of zero or below has no bar. */
  value: number | null;
  /** An earlier value, for `compare`. */
  before?: number | null | undefined;
  /** Makes the row a link. */
  href?: string | undefined;
  /** Your router's link in place of the `<a>`: `<Link href="/pricing" />`. */
  render?: ReactElement | undefined;
  /** A 16px picture before the name, such as a flag. */
  icon?: ReactNode | undefined;
  /** A second, smaller line. */
  description?: string | undefined;
  /** Any CSS colour for its bar. Default the list's. */
  color?: string | undefined;
}

export type BarListChange = "up" | "down" | "same" | "new";

export interface BarListOwnProps
  extends Omit<ChartFigureProps, "summary" | "indexLabel" | "noValueLabel"> {
  /** One row for each. The names tell them apart. */
  data: readonly BarListItem[];
  /** What a bar of full width means: the largest value, the sum of all, or a number of yours. Default "largest". */
  scale?: "largest" | "total" | number | undefined;
  /** The largest first, or as given. Equal ones stay as given. Default "value". */
  sort?: "value" | "none" | undefined;
  /** Writes the share of the sum beside each value. Default false. */
  share?: boolean | undefined;
  /** Writes the change since `before` beside each value. Default false. */
  compare?: boolean | undefined;
  /** Above this many rows the others fold away under a button. Default 10. */
  max?: number | undefined;
  /** The picked row, by its name. With it, `defaultValue` or `onValueChange` rows without a link are buttons. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** The name that was picked, and null when the picked one is pressed again. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The colour of the bars. Default the first of the theme's chart colours. */
  color?: string | undefined;
  /** 28, 36 or 44px for each row. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** On the button that unfolds the rest, with a place for {count}. Default "Show all {count}". */
  moreLabel?: string | undefined;
  /** Default "Show fewer". */
  fewerLabel?: string | undefined;
  /** Stands for a value that is null. Default "No data". */
  noValueLabel?: string | undefined;
  /** Stands for a change from zero, which has no percentage. Default "New". */
  newLabel?: string | undefined;
  /** What a screen reader says for a change. Default "up 12%", "down 12%" and "no change". */
  changeText?: ((change: Exclude<BarListChange, "new">, percent: string) => string) | undefined;
}

export type BarListProps = BarListOwnProps &
  Omit<PartProps<"figure">, "children" | "color" | "defaultValue">;

const slot = "bar-list";
const texts = { sm: "text-xs", md: "text-sm", lg: "text-base" } as const;
const rowClasses = {
  sm: "min-h-(--glowyx-bar-list-height,--spacing(7))",
  md: "min-h-(--glowyx-bar-list-height,--spacing(9))",
  lg: "min-h-(--glowyx-bar-list-height,--spacing(11))",
} as const;
const nameClasses = { sm: "gap-1.5 px-2 py-1", md: "gap-2 px-2.5 py-1.5", lg: "gap-2.5 px-3 py-2" };
const words = {
  up: (percent: string) => `up ${percent}`,
  down: (percent: string) => `down ${percent}`,
  same: () => "no change",
};
const arrows = { up: "M4 1L7.5 7H.5Z", down: "M4 7L.5 1H7.5Z", same: "M1 3H7V5H1Z" } as const;
const tones = { up: "up", down: "down", same: "neutral" } as const;

/** Rows that change places glide there. A row that is new stands where it belongs at once. */
function useGlide(ref: RefObject<HTMLElement | null>, keys: readonly string[], still: boolean) {
  const tops = useRef(new Map<string, number>());
  // As one text, which is the same as long as the rows are.
  const order = JSON.stringify(keys);
  useBrowserLayoutEffect(() => {
    const before = tops.current;
    const names: string[] = JSON.parse(order);
    tops.current = new Map();
    Array.from(ref.current?.children ?? []).forEach((row, i) => {
      const key = names[i] as string;
      const { offsetTop: top } = row as HTMLElement;
      const from = before.get(key);
      tops.current.set(key, top);
      if (still || from === undefined || from === top) return;
      row.animate?.([{ translate: `0 ${from - top}px` }, { translate: "0 0" }], {
        duration: 200,
        easing: "ease-out",
      });
    });
  }, [order, still, ref]);
}

/** How far a value has come, as people read it. Null without an earlier one. */
function changeOf(value: number | null, before: number | null | undefined) {
  if (value === null || before === null || before === undefined) return null;
  if (before === 0) return value === 0 ? { way: "same" as const, by: 0 } : { way: "new" as const };
  const part = (value - before) / Math.abs(before);
  // To a tenth of a percent below 10%, and whole above.
  const steps = Math.abs(part) < 0.0995 ? 1000 : 100;
  const by = Math.round(part * steps) / steps;
  return { way: by > 0 ? ("up" as const) : by < 0 ? ("down" as const) : ("same" as const), by };
}

interface RowProps {
  item: BarListItem;
  size: "sm" | "md" | "lg";
  children: ReactNode;
  lit: boolean;
  /** For a button: whether it is the picked one. */
  pressed?: boolean | undefined;
  onPress?: (() => void) | undefined;
}

/** The whole row is the target, whatever it is. */
function Row({ item: { href, render }, size, children, lit, pressed, onPress }: RowProps) {
  const links = href !== undefined || render !== undefined;
  const tag = links ? "a" : onPress ? "button" : "div";
  return usePart(
    tag,
    `${slot}-row`,
    cn(
      "group/row relative col-span-full grid w-full min-w-0 items-center rounded-(--glowyx-bar-list-radius,--theme(--radius-md)) text-start [grid-template-columns:inherit] supports-[grid-template-columns:subgrid]:grid-cols-subgrid",
      rowClasses[size],
      tag !== "div" &&
        "cursor-(--glowyx-cursor-action,pointer) outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) forced-colors:border forced-colors:border-[Canvas]",
      tag === "button" &&
        "aria-pressed:bg-primary/8 aria-pressed:inset-ring-[1.5px] aria-pressed:inset-ring-primary forced-colors:aria-pressed:border-[Highlight]",
    ),
    {
      children,
      ...(links ? { href, render } : {}),
      ...(tag === "button" ? { type: "button" as const, onClick: onPress } : {}),
    } as PartProps<"a">,
    null,
    {
      "data-active": lit ? "" : undefined,
      ...(tag === "button" ? { "aria-pressed": pressed === true } : {}),
    },
  );
}

/** A ranked list with a bar behind each name, whose rows can lead somewhere or be picked. */
export const BarList = forwardRef<HTMLElement, BarListProps>(function BarList(
  {
    data,
    scale = "largest",
    sort = "value",
    share = false,
    compare = false,
    max = 10,
    value,
    defaultValue,
    onValueChange,
    color,
    size = "md",
    format,
    locale: given,
    animate = "change",
    moreLabel = "Show all {count}",
    fewerLabel = "Show fewer",
    noValueLabel = "No data",
    newLabel = "New",
    changeText = (change, percent) => words[change](percent),
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  const listId = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const [open, setOpen] = useState(false);
  const [lit, setLit] = useState<number | null>(null);
  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const picks = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;

  const values = data.map((item) => (Number.isFinite(item.value) ? item.value : null));
  const bars = values.map((n) => Math.max(0, n ?? 0));
  const sum = bars.reduce((all, n) => all + n, 0);
  const parts = shares(bars);
  const full = typeof scale === "number" ? scale : scale === "total" ? sum : Math.max(0, ...bars);
  const number = exactFormat(values, locale, format);
  const percent = (part: number, options?: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat(locale, { style: "percent", ...options }).format(part);

  const rows = data.map((_, i) => i);
  if (sort === "value") {
    const rank = (i: number) => values[i] ?? Number.NEGATIVE_INFINITY;
    // Two without a value would make NaN.
    rows.sort((a, b) => (rank(a) === rank(b) ? 0 : rank(b) - rank(a)));
  }
  const folds = rows.length > max;
  // A filter that is on has to be in sight, or nobody could take it off.
  const shown =
    folds && !open ? rows.filter((i, place) => place < max || data[i]?.name === picked) : rows;

  const seen = new Map<string, number>();
  const keys = shown.map((i) => {
    const name = data[i]?.name ?? "";
    const times = seen.get(name) ?? 0;
    seen.set(name, times + 1);
    // With a character that no name has, or the second "Home" would be a "Home 1" that is there, too.
    return times ? `${name}\u0000${times}` : name;
  });
  const still = useReducedMotion() || animate === "none";
  useGlide(listRef, keys, still);
  const { values: widths, reveal } = useChartMotion(
    [shown.map((i) => (full > 0 ? Math.min(100, ((bars[i] as number) / full) * 100) : 0))],
    { ref: listRef, series: ["value"], keys, animate },
  );

  const columns = 1 + (share ? 1 : 0) + (compare ? 1 : 0);
  const cell =
    "max-w-[40cqi] wrap-anywhere text-end tabular-nums last:pe-2.5 @max-[14rem]:max-w-none";
  const comma = (
    <span data-slot={`${slot}-comma`} className="sr-only">
      {", "}
    </span>
  );

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      classes={texts[size]}
      summary={false}
      empty={data.length === 0}
      // For a Chart Panel around it.
      handle={{
        label: props.label,
        rows: data.map(({ name }) => name),
        values: [values],
        visible: rows,
        series: [
          {
            ...seriesStyle(0, color),
            key: "value",
            label: props.label,
            index: 0,
            hidden: false,
            dimmed: false,
            muted: false,
            axis: "start",
            swatch: "cell",
          },
        ],
        show: setLit,
        hide: () => setLit(null),
      }}
    >
      <ol
        ref={listRef}
        id={listId}
        // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
        role="list"
        data-slot={`${slot}-list`}
        className="relative grid list-none gap-x-3 gap-y-(--glowyx-bar-list-gap,--spacing(1))"
        style={{ gridTemplateColumns: `minmax(0, 1fr) repeat(${columns}, auto)` }}
      >
        {shown.map((i, place) => {
          const item = data[i] as BarListItem;
          const own = values[i] ?? null;
          const width = (widths[0]?.[place] ?? 0) * reveal;
          const part = (parts[i] ?? 0) / 100;
          const change = compare ? changeOf(own, item.before) : null;
          return (
            <li
              key={keys[place]}
              data-slot={`${slot}-item`}
              className="col-span-full grid break-inside-avoid [grid-template-columns:inherit] supports-[grid-template-columns:subgrid]:grid-cols-subgrid"
            >
              <Row
                item={item}
                size={size}
                lit={lit === i}
                pressed={item.name === picked}
                onPress={
                  picks ? () => setPicked(item.name === picked ? null : item.name) : undefined
                }
              >
                <span
                  data-slot={`${slot}-name`}
                  className={cn(
                    // In large text on a phone the numbers go below it, or it would be cut inside its words.
                    "relative flex min-w-0 items-center self-stretch @max-[14rem]:col-span-full",
                    nameClasses[size],
                  )}
                >
                  {(bars[i] as number) > 0 ? (
                    <span
                      data-slot={`${slot}-bar`}
                      aria-hidden="true"
                      // A tint that every text reads on. The numbers beside it say what it shows.
                      className="absolute inset-y-0 start-0 min-w-0.5 rounded-(--glowyx-bar-list-radius,--theme(--radius-md)) bg-[color-mix(in_oklab,var(--chart-color)_calc(14%+6%*var(--glow-dark,0)),transparent)] transition-[background-color] duration-150 [print-color-adjust:exact] in-[a:hover]:bg-[color-mix(in_oklab,var(--chart-color)_26%,transparent)] in-[button:hover]:bg-[color-mix(in_oklab,var(--chart-color)_26%,transparent)] group-data-active/row:bg-[color-mix(in_oklab,var(--chart-color)_26%,transparent)] motion-reduce:transition-none forced-colors:border forced-colors:border-[CanvasText]"
                      style={
                        {
                          ...colorOf(seriesStyle(0, item.color ?? color).color),
                          width: `${round(width)}%`,
                        } as CSSProperties
                      }
                    />
                  ) : null}
                  {item.icon ? (
                    <span
                      data-slot={`${slot}-icon`}
                      aria-hidden="true"
                      className="relative flex size-4 shrink-0 items-center justify-center [&>svg]:size-4"
                    >
                      {item.icon}
                    </span>
                  ) : null}
                  <span data-slot={`${slot}-text`} className="relative min-w-0">
                    <span
                      data-slot={`${slot}-label`}
                      dir="auto"
                      className="wrap-anywhere block text-start underline-offset-4 in-[a:hover]:underline"
                    >
                      {item.name}
                    </span>
                    {item.description ? (
                      <span
                        data-slot={`${slot}-description`}
                        // Under the pointer the bar is stronger, and grey on it would be too weak.
                        className="wrap-anywhere block text-muted-foreground text-xs in-[a:hover]:text-foreground in-[button:hover]:text-foreground group-data-active/row:text-foreground"
                      >
                        {item.description}
                      </span>
                    ) : null}
                  </span>
                </span>
                <span
                  data-slot={`${slot}-value`}
                  className={cn(
                    cell,
                    "relative font-medium @max-[14rem]:col-span-2 @max-[14rem]:col-start-1",
                  )}
                >
                  {comma}
                  <bdi suppressHydrationWarning>
                    {own === null ? noValueLabel : number.format(own)}
                  </bdi>
                </span>
                {share ? (
                  <span
                    data-slot={`${slot}-share`}
                    className={cn(cell, "relative text-muted-foreground")}
                  >
                    {own === null ? null : (
                      <>
                        {comma}
                        <bdi suppressHydrationWarning>
                          {part === 0 && own > 0 ? `<${percent(0.01)}` : percent(part)}
                        </bdi>
                      </>
                    )}
                  </span>
                ) : null}
                {compare ? (
                  <span
                    data-slot={`${slot}-change`}
                    data-change={change?.way}
                    className={cn(cell, "relative text-muted-foreground")}
                  >
                    {change === null ? null : change.way === "new" ? (
                      <>
                        {comma}
                        {newLabel}
                      </>
                    ) : (
                      <>
                        <span
                          data-slot={`${slot}-change-words`}
                          className="sr-only"
                          suppressHydrationWarning
                        >
                          {`, ${changeText(change.way, percent(Math.abs(change.by), { maximumFractionDigits: 1 }))}`}
                        </span>
                        <span
                          data-slot={`${slot}-change-figure`}
                          aria-hidden="true"
                          className="inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <svg
                            aria-hidden="true"
                            data-slot={`${slot}-change-icon`}
                            viewBox="0 0 8 8"
                            className="size-2 shrink-0 fill-(--chart-color) forced-colors:fill-[CanvasText]"
                            style={colorOf(toneStyle(tones[change.way]).color)}
                          >
                            <path d={arrows[change.way]} />
                          </svg>
                          <bdi suppressHydrationWarning>
                            {percent(change.by, {
                              maximumFractionDigits: 1,
                              signDisplay: "exceptZero",
                            })}
                          </bdi>
                        </span>
                      </>
                    )}
                  </span>
                ) : null}
              </Row>
            </li>
          );
        })}
      </ol>
      {folds ? (
        <button
          type="button"
          data-slot={`${slot}-more`}
          aria-expanded={open}
          aria-controls={listId}
          className="min-h-7 cursor-(--glowyx-cursor-action,pointer) self-start rounded-md px-2.5 text-muted-foreground underline decoration-foreground/30 underline-offset-4 outline-ring transition-colors duration-150 hover:text-foreground focus-visible:outline-(length:--glowyx-ring-width,3px) motion-reduce:transition-none"
          onClick={(event) => {
            const button = event.currentTarget;
            setOpen(!open);
            // The rows above it go, and the button with them, perhaps out of sight.
            if (open) requestAnimationFrame(() => button.scrollIntoView?.({ block: "nearest" }));
          }}
        >
          {open ? fewerLabel : fillTemplate(moreLabel, { count: data.length })}
        </button>
      ) : null}
    </ChartFigure>
  );
});

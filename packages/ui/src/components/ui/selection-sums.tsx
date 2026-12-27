"use client";

import { cn } from "cn";
import { SlidersHorizontalIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { useDataGrid, useDataGridState } from "../../hooks/data-grid-context.js";
import {
  type SelectionSum,
  useSelectionFigures,
  type ValueSource,
} from "../../hooks/selection-sums-work.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useCopy } from "../../hooks/use-copy.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatDecimal } from "../../lib/decimal-text.js";
import { columnValue, type DataValue } from "../../lib/table-model.js";
import { CopyCheckIcon } from "../icons/copy-check-icon.js";
import { Button } from "./button.js";
import { Menu, MenuCheckboxItem, MenuContent, MenuTrigger } from "./menu.js";

/** The words of SelectionSums. Numbers come as text, written for the reader's language. */
export interface SelectionSumsLabels extends Record<SelectionSum, string> {
  /** Names the group: "Of the 12 marked cells". */
  group: (count: string) => string;
  /** The name of a figure's button: "Sum 1,240, copy". It begins as what is seen, for whoever says it aloud. */
  copy: (name: string, value: string) => string;
  /** Said aloud once it is on the clipboard: "1240 copied". */
  copied: (text: string) => string;
  /** Said aloud when the browser refused. Default "Not copied". */
  failed: string;
  /** How many of the values have no part in the sum: "3 without a number". */
  others: (count: string) => string;
  /** Stands in place of a figure while many values are read. Default "…". */
  working: string;
  /** Names the button that opens the list of figures. Default "Choose figures". */
  choose: string;
}

const defaultLabels: SelectionSumsLabels = {
  sum: "Sum",
  average: "Average",
  count: "Count",
  min: "Lowest",
  max: "Highest",
  distinct: "Different",
  group: (count) =>
    `Of the ${count === "0" ? "" : `${count} `}marked ${count === "1" ? "cell" : "cells"}`,
  copy: (name, value) => `${name} ${value}, copy`,
  copied: (text) => `${text} copied`,
  failed: "Not copied",
  others: (count) => `${count} without a number`,
  working: "…",
  choose: "Choose figures",
};

export interface SelectionSumsOwnProps {
  /** The values to add up, such as those of the ticked rows. Default: the marked cells of the DataGrid around it. */
  values?: readonly DataValue[] | undefined;
  /** Which figures there are, when you hold that yourself. */
  show?: readonly SelectionSum[] | undefined;
  /** The ones it begins with. Default `["sum", "average", "count"]`. */
  defaultShow?: readonly SelectionSum[] | undefined;
  /** Called when somebody chooses others from the list. */
  onShowChange?: ((show: SelectionSum[]) => void) | undefined;
  /** Writes a figure, such as with a currency. What is copied stays the plain number. */
  format?: ((value: number, kind: SelectionSum) => string) | undefined;
  /** How many values it takes to show something. Default `2`. */
  minimum?: number | undefined;
  /** 24 or 32px high. Default `"sm"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<SelectionSumsLabels> | undefined;
  /** For the numbers. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

export type SelectionSumsProps = SelectionSumsOwnProps &
  Omit<PartProps<"div">, keyof SelectionSumsOwnProps | "children">;

const every = ["sum", "average", "count", "min", "max", "distinct"] as const;
const usual: readonly SelectionSum[] = ["sum", "average", "count"];
const heights = { sm: "min-h-6 text-xs", md: "min-h-8 text-sm" };
const presses = { sm: "h-6 px-1", md: "h-8 px-1.5" };
const empty: ValueSource = { size: 0, at: () => null };

interface FiguresProps extends Omit<SelectionSumsProps, "values"> {
  source: ValueSource;
}

const Figures = forwardRef<HTMLElement, FiguresProps>(function Figures(
  {
    source,
    show: ownShow,
    defaultShow = usual,
    onShowChange,
    format,
    minimum = 2,
    size = "sm",
    labels,
    locale: ownLocale,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const locale = useFormatLocale(ownLocale);
  const [show, setShow] = useControllableState<readonly SelectionSum[]>({
    value: ownShow,
    defaultValue: defaultShow,
    onValueChange: (next) => onShowChange?.([...next]),
    name: "show",
  });
  const isShown = source.size >= minimum;
  const figures = useSelectionFigures(isShown ? source : empty);
  const { announce, region } = useAnnounce();
  const { copy, copied } = useCopy();
  const [pressed, setPressed] = useState<SelectionSum | null>(null);

  const count = new Intl.NumberFormat(locale);
  const write = (value: number, kind: SelectionSum) => {
    if (format) return format(value, kind);
    // An average of whole numbers has no end. Of the others all digits are shown.
    const digits = kind !== "average" ? 20 : Math.abs(value) >= 1 ? 2 : undefined;
    return new Intl.NumberFormat(
      locale,
      digits === undefined ? { maximumSignificantDigits: 3 } : { maximumFractionDigits: digits },
    ).format(value);
  };
  const chosen = every.filter((kind) => show.includes(kind));
  const texts = chosen.flatMap((kind) => {
    const value = figures?.[kind];
    return value === null || value === undefined ? [] : [`${words[kind]} ${write(value, kind)}`];
  });
  const news = isShown && figures ? texts.join(", ") : "";
  /** What was said last. What a page begins with is no news. */
  const told = useRef(news);
  // Said once it rests: of several in a row only the last one is spoken.
  useEffect(() => {
    if (told.current === news) return;
    told.current = news;
    announce(news);
  }, [news, announce]);

  const others = figures && isShown && figures.sum !== null ? figures.others : 0;
  return usePart(
    "div",
    "selection-sums",
    cn("flex min-w-0 flex-wrap items-center gap-x-2 text-muted-foreground", heights[size]),
    {
      role: "group",
      "aria-label": words.group(count.format(source.size)),
      suppressHydrationWarning: true,
      ...props,
      children: (
        <>
          {/* Unseen they keep their place, so that nothing below moves when a block is marked. */}
          <div
            data-slot="selection-sums-figures"
            className={cn("flex min-w-0 flex-wrap items-center gap-x-1", !isShown && "invisible")}
          >
            {chosen.map((kind) => {
              const value = figures?.[kind] ?? null;
              const text = figures ? (value === null ? "–" : write(value, kind)) : words.working;
              return (
                <button
                  key={kind}
                  type="button"
                  data-slot="selection-sums-figure"
                  data-kind={kind}
                  aria-label={value === null ? undefined : words.copy(words[kind], text)}
                  aria-disabled={value === null || undefined}
                  suppressHydrationWarning
                  onClick={async (event) => {
                    if (value === null) return;
                    setPressed(kind);
                    // As the reader's spreadsheet reads it: their decimal sign, and nothing between the thousands.
                    const plain =
                      formatDecimal(String(value), { locale, useGrouping: false }) || String(value);
                    const isDone = await copy(plain, { near: event.currentTarget });
                    announce(isDone ? words.copied(plain) : words.failed);
                  }}
                  className={cn(
                    "group/figure flex items-center gap-1 rounded-sm outline-ring hover:bg-muted focus-visible:outline-2 aria-disabled:cursor-default aria-disabled:hover:bg-transparent",
                    presses[size],
                  )}
                >
                  <span>{words[kind]}</span>{" "}
                  <bdi
                    data-slot="selection-sums-value"
                    className="font-medium text-foreground tabular-nums"
                    suppressHydrationWarning
                  >
                    {text}
                  </bdi>
                  <CopyCheckIcon
                    on={copied && pressed === kind}
                    className="size-3 opacity-0 group-hover/figure:opacity-100 group-focus-visible/figure:opacity-100 data-on:opacity-100 pointer-coarse:opacity-100"
                  />
                </button>
              );
            })}
          </div>
          {others > 0 && (
            <span data-slot="selection-sums-others" suppressHydrationWarning>
              {words.others(count.format(others))}
            </span>
          )}
          <Menu>
            <MenuTrigger
              render={
                <Button
                  size={size === "sm" ? "icon-xs" : "icon-sm"}
                  variant="ghost"
                  aria-label={words.choose}
                />
              }
            >
              <SlidersHorizontalIcon aria-hidden="true" />
            </MenuTrigger>
            <MenuContent align="end">
              {every.map((kind) => (
                <MenuCheckboxItem
                  key={kind}
                  checked={show.includes(kind)}
                  onCheckedChange={(on) =>
                    setShow((last) =>
                      every.filter((each) => (each === kind ? on : last.includes(each))),
                    )
                  }
                >
                  {words[kind]}
                </MenuCheckboxItem>
              ))}
            </MenuContent>
          </Menu>
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size },
  );
});

const FromGrid = forwardRef<HTMLElement, Omit<FiguresProps, "source">>(
  function FromGrid(props, ref) {
    const rows = useDataGridState((state) => state.rows);
    const columns = useDataGridState((state) => state.columns);
    const range = useDataGridState((state) => state.range);
    const saving = useDataGridState((state) => state.saving);
    const grid = useDataGrid();
    // biome-ignore lint/correctness/useExhaustiveDependencies: a value that is being saved counts as it is shown
    const source = useMemo((): ValueSource => {
      if (!range) return empty;
      const { start, end } = range;
      const wide = end.column - start.column + 1;
      return {
        size: (end.row - start.row + 1) * wide,
        at(place) {
          const column = columns[start.column + (place % wide)];
          const row = rows[start.row + Math.floor(place / wide)];
          if (!column || saving.length === 0) return column && columnValue(column, row);
          return columnValue({ ...column, value: () => grid.value(row, column) as DataValue }, row);
        },
      };
    }, [rows, columns, range, saving, grid]);
    return <Figures {...props} source={source} ref={ref} />;
  },
);

const FromValues = forwardRef<
  HTMLElement,
  Omit<FiguresProps, "source"> & { values: readonly DataValue[] }
>(function FromValues({ values, ...props }, ref) {
  // An app may well make the list anew with each draw.
  const [last, setLast] = useState(values);
  const isSame =
    last === values ||
    (last.length === values.length && last.every((value, at) => Object.is(value, values[at])));
  if (!isSame) setLast(values);
  const held = isSame ? last : values;
  const source = useMemo(
    (): ValueSource => ({ size: held.length, at: (place) => held[place] }),
    [held],
  );
  return <Figures {...props} source={source} ref={ref} />;
});

/**
 * Sum, average, count and more of the cells that are marked, at the foot of a DataGrid, or of the values you give it.
 * A press on a figure copies it.
 */
export const SelectionSums = forwardRef<HTMLElement, SelectionSumsProps>(function SelectionSums(
  { values, ...props },
  ref,
) {
  return values ? (
    <FromValues {...props} values={values} ref={ref} />
  ) : (
    <FromGrid {...props} ref={ref} />
  );
});

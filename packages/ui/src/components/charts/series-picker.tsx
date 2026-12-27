"use client";

import { cn } from "cn";
import { ChevronDown } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useEarlyText } from "../../hooks/use-early-text.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import { fieldClasses } from "../../lib/field-styles.js";
import { matchScore } from "../../lib/match-score.js";
import { useSeriesColors } from "../../lib/series-picker-colors.js";
import {
  SeriesPickerChosen,
  SeriesPickerFoot,
  SeriesPickerOption,
  seriesRows,
  seriesRuns,
} from "../../lib/series-picker-parts.js";
import { Button } from "../ui/button.js";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover.js";

export { useSeriesColors };

export interface SeriesPickerSeries {
  id: string;
  label: string;
  /** The heading it stands under. */
  group?: string | undefined;
  /** Its own colour. Default one that it keeps while it is chosen. */
  color?: string | undefined;
  /** A second line, such as a unit. */
  detail?: string | undefined;
}

export interface SeriesPickerLabels {
  /** The name of the picker, and of its button. Default "Series". */
  name: string;
  /** The button, and what is said once the choice has changed. Default "Series: 3 chosen". */
  button: (count: number, written: string) => string;
  /** Default "Find a series". */
  search: string;
  /** What a chosen option says. Default "chosen, 3 of 8". */
  chosen: (place: string, max: string) => string;
  /** Shows, and is said, when no more can be chosen. Default "8 at most". */
  limit: (max: number, written: string) => string;
  /** The button beside a chosen series. Default "Only this one". */
  onlyShort: string;
  /** Its full name. Default "Only this one: {name}". */
  only: (name: string) => string;
  /** Default "Remove {name}". */
  remove: (name: string) => string;
  /** Default "Back to the first choice". */
  reset: string;
  /** Default "Nothing found". */
  empty: string;
  /** The names of the two ways of the other lines. Default "Other lines", "Pale", "Hidden". */
  rest: string;
  pale: string;
  hidden: string;
}

export interface SeriesPickerOwnProps {
  series: readonly SeriesPickerSeries[];
  /** The chosen ids, in order. With it they change only through this prop. Default its own. */
  value?: readonly string[] | undefined;
  /** The ids chosen to begin with. Default `start`, else none. */
  defaultValue?: readonly string[] | undefined;
  /** Default none. */
  onValueChange?: ((ids: string[]) => void) | undefined;
  /** The most that can be chosen. Default 8. */
  max?: number | undefined;
  /** What "Back to the first choice" goes to. Default `defaultValue`. */
  start?: readonly string[] | undefined;
  /** What your chart does with the other lines. Default "pale". */
  rest?: "pale" | "hidden" | undefined;
  /** With it the reader can choose between pale and hidden. Default none. */
  onRestChange?: ((rest: "pale" | "hidden") => void) | undefined;
  /** The line pointed at, or null: light it in your chart. Default none. */
  onHover?: ((id: string | null) => void) | undefined;
  /** Default "popover": a button that opens it. */
  variant?: "panel" | "popover" | undefined;
  /** Default "md". */
  size?: "sm" | "md" | undefined;
  /** Default false. */
  disabled?: boolean | undefined;
  /** The language of the numbers. Default the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words it writes, for another language. Default English. */
  labels?: Partial<SeriesPickerLabels> | undefined;
}
export type SeriesPickerProps = SeriesPickerOwnProps &
  Omit<PartProps<"div">, "children" | "defaultValue">;

const english: SeriesPickerLabels = {
  name: "Series",
  button: (_, written) => `Series: ${written} chosen`,
  search: "Find a series",
  chosen: (place, max) => `chosen, ${place} of ${max}`,
  limit: (_, written) => `${written} at most`,
  onlyShort: "Only this one",
  only: (name) => `Only this one: ${name}`,
  remove: (name) => `Remove ${name}`,
  reset: "Back to the first choice",
  empty: "Nothing found",
  rest: "Other lines",
  pale: "Pale",
  hidden: "Hidden",
};

interface PanelProps {
  series: readonly SeriesPickerSeries[];
  value: readonly string[];
  choose: (ids: string[]) => void;
  colors: Record<string, string>;
  max: number;
  start: readonly string[] | undefined;
  rest: "pale" | "hidden";
  onRestChange: ((rest: "pale" | "hidden") => void) | undefined;
  onHover: ((id: string | null) => void) | undefined;
  disabled: boolean;
  locale: Intl.LocalesArgument;
  words: SeriesPickerLabels;
  size: "sm" | "md";
}

/** The search, what is chosen and what can be chosen. */
function Panel({
  series,
  value,
  choose,
  colors,
  max,
  start,
  rest,
  onRestChange,
  onHover,
  disabled,
  locale,
  words,
  size,
}: PanelProps) {
  const id = useId();
  const number = new Intl.NumberFormat(locale);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState<string | null>(null);
  const [inside, setInside] = useState(false);
  const { announce, region } = useAnnounce();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const byId = new Map(series.map((item) => [item.id, item]));
  const chosen = value.flatMap((key) => byId.get(key) ?? []);
  const full = chosen.length >= max;
  const found = series.filter((item) =>
    matchScore(item.label, query, item.group ? [item.group] : []),
  );
  const rows = seriesRows(found);
  const options = rows.flatMap((row) => row.item ?? []);
  const active = options.find((item) => item.id === at) ?? options[0];
  const activeRow = rows.findIndex((row) => row.item === active);
  const virtual = useVirtualRows({
    count: rows.length,
    getKey: (i) => rows[i]?.item?.id ?? `group ${rows[i]?.header}`,
    estimate: (i) => (rows[i]?.item?.detail ? 48 : 32),
    scroller: list,
    keep: activeRow < 0 ? [] : [activeRow],
  });
  const ids = chosen.map((item) => item.id).join();
  // A chosen row that goes, by a press or with its data, hands the focus to the search.
  useFocusHandover(root, ids, () => input.current);
  useEarlyText(input, (field) => setQuery(field.value));
  // Once it is so: the app may have refused a press, or changed the choice itself.
  const now = value.join();
  const said = useRef(now);
  useEffect(() => {
    if (said.current === now) return;
    said.current = now;
    announce(words.button(chosen.length, number.format(chosen.length)));
  });

  const news = query && found.length === 0 ? words.empty : "";
  const told = useRef("");
  useEffect(() => {
    if (told.current === news) return;
    told.current = news;
    announce(news);
  });

  /** Goes to an option, or with null back to the first, and lights its line in the chart. */
  const light = (key: string | null) => {
    setAt(key);
    onHover?.(key);
  };

  const toggle = (item: SeriesPickerSeries) => {
    if (disabled) return;
    const has = value.includes(item.id);
    if (!has && full) return announce(words.limit(max, number.format(max)));
    choose(has ? value.filter((key) => key !== item.id) : [...value, item.id]);
  };
  const only = (item: SeriesPickerSeries) => {
    if (!disabled) choose([item.id]);
  };

  const find = (text: string) => {
    setQuery(text);
    light(null);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    const now = options.indexOf(active as SeriesPickerSeries);
    const to: Record<string, number> = {
      ArrowDown: now + 1,
      ArrowUp: now - 1,
      PageDown: now + 10,
      PageUp: now - 10,
    };
    const next = to[event.key];
    if (next !== undefined) {
      event.preventDefault();
      const item = options[Math.min(options.length - 1, Math.max(0, next))];
      if (!item) return;
      light(item.id);
      virtual.scrollToIndex(
        rows.findIndex((row) => row.item === item),
        { align: "nearest" },
      );
    } else if (event.key === "Enter" && active) {
      event.preventDefault();
      if (event.repeat) return;
      if (event.shiftKey) only(active);
      else toggle(active);
    } else if (event.key === "Escape" && query) {
      // Only the search is emptied, and not the popup closed.
      event.preventDefault();
      event.stopPropagation();
      find("");
    }
  };

  const listId = `${id}list`;
  const optionId = (key: string) => `${id}o${key}`;
  const option = (item: SeriesPickerSeries) => {
    const rank = chosen.indexOf(item);
    const isFull = rank < 0 && full;
    return (
      <SeriesPickerOption
        id={optionId(item.id)}
        label={item.label}
        detail={item.detail}
        chosen={rank < 0 ? undefined : words.chosen(number.format(rank + 1), number.format(max))}
        isActive={item === active && (inside || at !== null)}
        isOff={disabled || isFull}
        reason={isFull && !disabled ? `${id}limit` : undefined}
        place={options.indexOf(item) + 1}
        count={options.length}
        onPoint={() => light(item.id)}
        onLeave={() => onHover?.(null)}
        onPress={() => {
          setAt(item.id);
          toggle(item);
        }}
      />
    );
  };

  const runs = seriesRuns(virtual.items, rows);

  const reset = start !== undefined && start.join("\n") !== value.join("\n");
  return (
    <div ref={root} data-slot="series-picker-panel" className="flex w-full min-w-0 flex-col gap-2">
      <input
        ref={input}
        type="text"
        role="combobox"
        aria-expanded="true"
        aria-controls={listId}
        aria-activedescendant={active ? optionId(active.id) : undefined}
        aria-label={words.search}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder={words.search}
        data-slot="series-picker-search"
        value={query}
        // Not `disabled`: what has the focus keeps it while the app loads a line.
        readOnly={disabled}
        aria-disabled={disabled || undefined}
        data-disabled={disabled ? "" : undefined}
        onChange={(event) => find(event.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => setInside(true)}
        onBlur={() => {
          setInside(false);
          onHover?.(null);
        }}
        className={cn(
          fieldClasses.box,
          fieldClasses.height[size],
          fieldClasses.padding[size],
          fieldClasses.text[size],
          fieldClasses.typing,
          fieldClasses.states,
        )}
      />
      <SeriesPickerChosen
        chosen={chosen}
        colors={colors}
        words={words}
        disabled={disabled}
        onOnly={only}
        onRemove={toggle}
        onHover={onHover}
      />
      {full ? (
        <p
          id={`${id}limit`}
          data-slot="series-picker-limit"
          suppressHydrationWarning
          className="m-0 text-muted-foreground text-xs"
        >
          {words.limit(max, number.format(max))}
        </p>
      ) : null}
      <div
        ref={list}
        id={listId}
        role="listbox"
        aria-multiselectable="true"
        aria-label={words.name}
        data-slot="series-picker-list"
        className="relative max-h-64 min-h-0 overflow-y-auto"
      >
        <div
          data-slot="series-picker-before"
          role="presentation"
          style={{ height: virtual.before }}
        />
        {runs.map((run) => (
          <div
            // By its name, so that the rows stay the same elements while the list scrolls.
            key={run.name}
            {...(run.name ? { role: "group", "aria-label": run.name } : { role: "presentation" })}
            data-slot="series-picker-group"
          >
            {run.rows.map((row) => {
              const data = rows[row.index];
              return (
                <div
                  key={row.key}
                  ref={row.measure}
                  role="presentation"
                  data-slot="series-picker-row"
                  style={{ marginTop: row.gap || undefined }}
                >
                  {data?.item ? (
                    option(data.item)
                  ) : (
                    <div
                      data-slot="series-picker-header"
                      aria-hidden="true"
                      className="px-2 py-1 font-medium text-muted-foreground text-xs"
                    >
                      <bdi data-slot="series-picker-header-text">{data?.header}</bdi>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
        <div
          data-slot="series-picker-after"
          role="presentation"
          style={{ height: virtual.after }}
        />
      </div>
      {found.length === 0 ? (
        <p data-slot="series-picker-empty" className="m-0 text-muted-foreground">
          {words.empty}
        </p>
      ) : null}
      <SeriesPickerFoot
        start={start}
        changed={reset}
        rest={rest}
        onRestChange={onRestChange}
        words={words}
        disabled={disabled}
        choose={choose}
      />
      {region}
    </div>
  );
}

const Picker = forwardRef<HTMLElement, SeriesPickerProps>(function SeriesPicker(
  {
    series,
    value,
    defaultValue,
    onValueChange,
    max = 8,
    start,
    rest = "pale",
    onRestChange,
    onHover,
    variant = "popover",
    size = "md",
    disabled = false,
    locale: given,
    labels: own,
    className,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  const words = { ...english, ...own } as SeriesPickerLabels;
  const first = start ?? defaultValue;
  const [ids, setIds] = useOwnState<readonly string[]>(value, defaultValue ?? start ?? [], (next) =>
    onValueChange?.([...next]),
  );
  const colors = useSeriesColors(ids);
  const count = ids.filter((id) => series.some((item) => item.id === id)).length;
  const panel = (
    <Panel
      series={series}
      value={ids}
      choose={(next) => setIds(next)}
      colors={colors}
      max={max}
      start={first}
      rest={rest}
      onRestChange={onRestChange}
      onHover={onHover}
      disabled={disabled}
      locale={locale}
      words={words}
      size={size}
    />
  );
  return usePart(
    "div",
    "series-picker",
    cn(
      "min-w-0 text-foreground text-sm print:hidden",
      variant === "panel" && "w-full max-w-sm",
      className,
    ),
    {
      ...props,
      children:
        variant === "panel" ? (
          panel
        ) : (
          <Popover onOpenChange={(open) => open || onHover?.(null)}>
            <PopoverTrigger
              disabled={disabled}
              // The focus comes back to it, also when the app has switched it off meanwhile.
              render={
                <Button
                  variant="outline"
                  size={size === "sm" ? "sm" : "default"}
                  focusableWhenDisabled
                />
              }
            >
              <span data-slot="series-picker-count" suppressHydrationWarning>
                {words.button(count, new Intl.NumberFormat(locale).format(count))}
              </span>
              <ChevronDown aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent align="start" aria-label={words.name}>
              {panel}
            </PopoverContent>
          </Popover>
        ),
    },
    ref,
    { role: "group", "aria-label": words.name },
  );
});

/**
 * Finds the few lines that somebody wants out of many, by search or by group, with a limit and a colour that each
 * chosen line keeps. It draws no chart: hand its choice to yours.
 */
export const SeriesPicker = Picker;

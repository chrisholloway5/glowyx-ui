"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  PlusIcon,
  XIcon,
} from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { findText } from "../../lib/find-text.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { FormValue } from "./form-value.js";
import { Listbox, ListboxEmpty, ListboxItem, ListboxSearch } from "./listbox.js";

export interface TransferListItem {
  /** What your data calls it. No two have the same. */
  value: string;
  /** What people read, and what the search looks in. */
  label: string;
  /** A second line in smaller text. */
  description?: string | undefined;
  /** It stays on its side. Default `false`. */
  disabled?: boolean | undefined;
}

/** `"start"` is the list of what is there, `"end"` the one of what is chosen. */
export type TransferListSide = "start" | "end";

/** What changed the chosen ones, which entries it was, and the event it came from. */
export interface TransferListChangeDetails {
  reason: "add" | "remove" | "sort";
  values: string[];
  event: Event;
}

/** The words that the two lists say. */
export interface TransferListLabels {
  /** The search of a list. Default "Search Available". */
  search: (title: string) => string;
  /** Read once typing rests. Default "12 results". */
  results: (count: number) => string;
  /** The checkbox above a list. Default "Tick all in Available". */
  all: (title: string) => string;
  /** Beside the title. Default "24", or "3 of 24 ticked". */
  count: (ticked: number, total: number) => string;
  /** The buttons between the lists. Default "Move 3 to Chosen". */
  move: (count: number, title: string) => string;
  /** Default "Move 2 up". */
  up: (count: number) => string;
  /** Default "Move 2 down". */
  down: (count: number) => string;
  /** Read after entries have changed sides. Default "3 moved, 7 chosen". */
  moved: (count: number, chosen: number) => string;
  /** Read after a press on up or down. Default "Now at 2 of 7". */
  sorted: (place: number, total: number) => string;
  /** Below the chosen ones, with `max`. `room` is how many more there can be. Default "At most 5 can be chosen.", or "Only 2 more can be chosen." while more are ticked. */
  max: (max: number, room: number, ticked: number) => string;
  /** What a list says without entries. Default "Nothing left to choose" and "Nothing chosen yet". */
  empty: (side: TransferListSide) => string;
  /** When the search finds nothing. Default "No results". */
  noResults: string;
  /** While `loading`, as long as the list is empty. Default "Loading". */
  loading: string;
  /** What screen readers read about a list where one press moves. Default "Press an entry to move it to Chosen." */
  instant: (title: string) => string;
}

export interface TransferListOwnProps<Item extends TransferListItem = TransferListItem> {
  /** Everything there is, on whichever side, in its usual order. */
  items: readonly Item[];
  /** The chosen values, when you keep them yourself. */
  value?: readonly string[] | undefined;
  /** What is chosen at the start, and after a reset of the form. Default `[]`. */
  defaultValue?: readonly string[] | undefined;
  /** Runs when entries come, go or change their place. */
  onValueChange?: ((value: string[], details: TransferListChangeDetails) => void) | undefined;
  /** The names of the two lists. Default `["Available", "Chosen"]`. */
  titles?: readonly [start: string, end: string] | undefined;
  /** `"buttons"` moves what is ticked, `"instant"` moves an entry with one press. Default `"buttons"`. */
  actions?: "buttons" | "instant" | undefined;
  /** Puts a search above each list. Default `false`. */
  searchable?: boolean | undefined;
  /**
   * The order of the chosen ones counts: new ones go to the end, and with `"buttons"` people move them
   * up and down. Without it they stand in the order of `items`. Default `false`.
   */
  sortable?: boolean | undefined;
  /** The most that can be chosen. */
  max?: number | undefined;
  /**
   * Looks for entries on your server, and turns the search on. It runs once people stop typing; put
   * what is found into `items`.
   */
  onSearch?: ((query: string) => void) | undefined;
  /** Shows that `onSearch` is at work. Default `false`. */
  loading?: boolean | undefined;
  /** Draws what stands in a row in place of its label. Text and pictures, and nothing to press. */
  renderItem?: ((item: Item) => ReactNode) | undefined;
  /** How high the lists are, with their search. Default `"16rem"`. */
  height?: number | string | undefined;
  /** The text and the rows, as Listbox's: 32, 36 or 40px high. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The name in the form's data. Each chosen value is sent by itself, in the order of the list. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Whether something has to be chosen. Default `false`. */
  required?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** It can be read and is sent, but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<TransferListLabels> | undefined;
  /** The parts, to put something of yours between them. Default: a panel, the actions and a panel. */
  children?: ReactNode | undefined;
}

export type TransferListProps<Item extends TransferListItem = TransferListItem> = Omit<
  ComponentPropsWithoutRef<"div">,
  keyof TransferListOwnProps
> &
  TransferListOwnProps<Item>;

const defaultLabels: TransferListLabels = {
  search: (title) => `Search ${title}`,
  results: (count) => (count === 1 ? "1 result" : `${count} results`),
  all: (title) => `Tick all in ${title}`,
  count: (ticked, total) => (ticked ? `${ticked} of ${total} ticked` : `${total}`),
  move: (count, title) => (count ? `Move ${count} to ${title}` : `Move to ${title}`),
  up: (count) => (count ? `Move ${count} up` : "Move up"),
  down: (count) => (count ? `Move ${count} down` : "Move down"),
  moved: (count, chosen) => `${count} moved, ${chosen} chosen`,
  sorted: (place, total) => `Now at ${place} of ${total}`,
  max: (max, room, ticked) =>
    room > 0 && ticked > room
      ? `Only ${room} more can be chosen.`
      : `At most ${max} can be chosen.`,
  empty: (side) => (side === "start" ? "Nothing left to choose" : "Nothing chosen yet"),
  noResults: "No results",
  loading: "Loading",
  instant: (title) => `Press an entry to move it to ${title}.`,
};

interface SideState {
  title: string;
  /** All on this side. */
  entries: readonly TransferListItem[];
  /** Those that the search shows. */
  visible: readonly TransferListItem[];
  /** The ticked ones, also those that the search hides. */
  ticked: readonly string[];
  /** The ticked ones that would move: in sight and not disabled. */
  moving: readonly string[];
  query: string;
  titleId: string;
}

interface TransferListState {
  actions: "buttons" | "instant";
  sortable: boolean;
  height: number | string;
  size: "sm" | "md" | "lg";
  start: SideState;
  end: SideState;
  startList: RefObject<HTMLDivElement | null>;
  endList: RefObject<HTMLDivElement | null>;
  words: TransferListLabels;
  max: number | undefined;
  /** Why nothing can be added now, or no more than so many. */
  isBlocked: boolean;
  limit: string | undefined;
  limitId: string;
  searches: boolean;
  onSearch: ((query: string) => void) | undefined;
  loading: boolean;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  describedBy: string | undefined;
  renderItem: ((item: TransferListItem) => ReactNode) | undefined;
  setQuery: (side: TransferListSide, query: string) => void;
  tick: (side: TransferListSide, values: readonly string[]) => void;
  move: (from: TransferListSide, values: readonly string[], event: Event) => void;
  canSort: (steps: 1 | -1) => boolean;
  sort: (steps: 1 | -1, event: Event) => void;
}
const TransferListContext = createContext<TransferListState | null>(null);

function useTransferList(): TransferListState {
  const state = useContext(TransferListContext);
  if (!state) throw new Error("The parts of a TransferList go inside a <TransferList>.");
  return state;
}

const other = (side: TransferListSide) => (side === "start" ? "end" : "start");

const matches = ({ label, description = "" }: TransferListItem, query: string) =>
  query
    .trim()
    .split(/\s+/)
    .every(
      (word) => findText(`${label} ${description}`, word, { terms: "phrase", limit: 1 }).length > 0,
    );

/** Moves the marked ones by one place, together. Those at the edge stay, and the next ones behind them. */
function shift(values: readonly string[], marked: ReadonlySet<string>, steps: 1 | -1): string[] {
  const next = steps < 0 ? [...values] : [...values].reverse();
  next.forEach((value, i) => {
    const before = next[i - 1];
    if (before === undefined || !marked.has(value) || marked.has(before)) return;
    next[i - 1] = value;
    next[i] = before;
  });
  return steps < 0 ? next : next.reverse();
}

const inOrder = (values: readonly string[], places: ReadonlyMap<string, number> | null) => {
  if (!places) return [...values];
  const placeOf = (each: string) => places.get(each) ?? places.size;
  return [...values].sort((a, b) => placeOf(a) - placeOf(b));
};

const isSame = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value, i) => value === b[i]);

const none: readonly string[] = [];

function useVisible(entries: readonly TransferListItem[], query: string) {
  return useMemo(
    () => (query.trim() ? entries.filter((item) => matches(item, query)) : entries),
    [entries, query],
  );
}

function TransferListRoot(
  {
    items,
    value,
    defaultValue = none,
    onValueChange,
    titles = ["Available", "Chosen"],
    actions = "buttons",
    searchable = false,
    sortable = false,
    max,
    onSearch,
    loading = false,
    renderItem,
    height = "16rem",
    size = "md",
    name,
    form,
    required,
    disabled,
    readOnly = false,
    labels,
    children,
    className,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalid,
    ...props
  }: TransferListProps,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const id = useId();
  const words = useMemo(() => ({ ...defaultLabels, ...labels }), [labels]);
  const { key, ref: resetRef } = useFormReset<HTMLDivElement>();
  const [current, setCurrent] = useResetValue(key, value, defaultValue, isSame);
  const [startTicked, setStartTicked] = useResetValue(key, undefined, none);
  const [endTicked, setEndTicked] = useResetValue(key, undefined, none);
  const [startQuery, setStartQuery] = useResetValue(key, undefined, "");
  const [endQuery, setEndQuery] = useResetValue(key, undefined, "");
  /** What was chosen here, by value: the server's next answer may leave it out. */
  const [kept, setKept] = useState<ReadonlyMap<string, TransferListItem>>(() => new Map());
  const { announce, region } = useAnnounce();
  const startList = useRef<HTMLDivElement>(null);
  const endList = useRef<HTMLDivElement>(null);

  const places = useMemo(() => new Map(items.map((item, i) => [item.value, i])), [items]);
  // What a server finds has no order that would last.
  const order = sortable || onSearch ? null : places;
  const chosen = useMemo(() => inOrder([...new Set(current)], order), [current, order]);
  // Each list keeps its rows while only the other one changes.
  const startEntries = useMemo(() => {
    const isChosen = new Set(chosen);
    return items.filter((item) => !isChosen.has(item.value));
  }, [items, chosen]);
  const endEntries = useMemo(
    () =>
      chosen.map(
        (each) => items[places.get(each) ?? -1] ?? kept.get(each) ?? { value: each, label: each },
      ),
    [items, chosen, places, kept],
  );
  // The server has looked already.
  const startVisible = useVisible(startEntries, onSearch ? "" : startQuery);
  const endVisible = useVisible(endEntries, endQuery);

  const sideOf = (side: TransferListSide): SideState => {
    const isStart = side === "start";
    const entries = isStart ? startEntries : endEntries;
    const visible = isStart ? startVisible : endVisible;
    const marked = new Set(isStart ? startTicked : endTicked);
    const isTicked = (item: TransferListItem) => marked.has(item.value) && !item.disabled;
    return {
      title: titles[isStart ? 0 : 1],
      entries,
      visible,
      ticked: entries.filter(isTicked).map((item) => item.value),
      moving: visible.filter(isTicked).map((item) => item.value),
      query: isStart ? startQuery : endQuery,
      titleId: `${id}-${side}`,
    };
  };
  const start = sideOf("start");
  const end = sideOf("end");
  const sides = { start, end };

  const room = max === undefined ? Number.POSITIVE_INFINITY : Math.max(0, max - chosen.length);
  const isBlocked = room === 0 || start.moving.length > room;
  const limit = max === undefined ? undefined : words.max(max, room, start.moving.length);
  // Said when it comes up: a button that is out of use can't be reached to hear why.
  const wasBlocked = useRef(isBlocked);
  useEffect(() => {
    const comesUp = isBlocked && !wasBlocked.current;
    wasBlocked.current = isBlocked;
    // With nothing ticked, the last move is still being read.
    if (comesUp && limit && start.moving.length > 0) announce(limit);
  });

  /** The entry to bring into sight once it is there. */
  const [seen, setSeen] = useState<{ side: TransferListSide; value: string } | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (!seen) return;
    const list = (seen.side === "start" ? startList : endList).current;
    const row = [...(list?.querySelectorAll<HTMLElement>("[data-value]") ?? [])].find(
      (each) => each.dataset.value === seen.value,
    );
    if (!list || !row) return;
    // Only the list scrolls, and never the page.
    const { offsetTop, offsetHeight } = row;
    list.scrollTop = Math.max(
      Math.min(list.scrollTop, offsetTop - 4),
      offsetTop + offsetHeight + 4 - list.clientHeight,
    );
  }, [seen]);

  const change = (
    next: string[],
    values: readonly string[],
    reason: TransferListChangeDetails["reason"],
    event: Event,
  ) => {
    setCurrent(next);
    onValueChange?.(next, { reason, values: [...values], event });
  };

  const move = (from: TransferListSide, values: readonly string[], event: Event) => {
    if (values.length === 0) return;
    const { entries, ticked } = sides[from];
    const isAdding = from === "start";
    if (isAdding && values.length > room) {
      announce(words.max(max as number, room, values.length));
      return;
    }
    const next = isAdding
      ? inOrder([...chosen, ...values], order)
      : chosen.filter((each) => !values.includes(each));
    if (isAdding) {
      const moved = entries.filter((item) => values.includes(item.value));
      setKept(new Map([...kept, ...moved.map((item) => [item.value, item] as const)]));
    }
    (isAdding ? setStartTicked : setEndTicked)(ticked.filter((each) => !values.includes(each)));
    change(next, values, isAdding ? "add" : "remove", event);
    setSeen({ side: other(from), value: values[0] as string });
    announce(words.moved(values.length, next.length));
    // The button has nothing left to move, so it can't keep the focus. The search keeps it.
    const list = (isAdding ? startList : endList).current;
    if (!list?.ownerDocument.activeElement?.matches("[role=combobox]")) {
      list?.focus({ preventScroll: true });
    }
  };

  const visibleEnd = end.visible.map((item) => item.value);
  const shifted = (steps: 1 | -1) => shift(visibleEnd, new Set(end.moving), steps);
  const canSort = (steps: 1 | -1) => !isSame(shifted(steps), visibleEnd);
  const sort = (steps: 1 | -1, event: Event) => {
    const moved = shifted(steps);
    // Those that the search hides keep their places.
    const shown = new Set(visibleEnd);
    let at = 0;
    const next = chosen.map((each) => (shown.has(each) ? (moved[at++] as string) : each));
    change(next, end.moving, "sort", event);
    const lead = (steps < 0 ? end.moving[0] : end.moving[end.moving.length - 1]) as string;
    setSeen({ side: "end", value: lead });
    announce(words.sorted(next.indexOf(lead) + 1, next.length));
    // At the edge the button goes out of use.
    if (isSame(shift(moved, new Set(end.moving), steps), moved)) {
      endList.current?.focus({ preventScroll: true });
    }
  };

  return (
    <div
      ref={ref}
      data-slot="transfer-list"
      data-size={size}
      data-actions={actions}
      className={cn("@container/transfer relative w-full min-w-0", className)}
      {...props}
    >
      <FormValue
        value={chosen}
        name={name}
        form={form}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        focusRef={startList}
      >
        {(field) => (
          <TransferListContext.Provider
            value={{
              start,
              end,
              startList,
              endList,
              words,
              actions,
              sortable,
              height,
              size,
              max,
              isBlocked,
              limit,
              limitId: `${id}-limit`,
              searches: searchable || onSearch !== undefined,
              onSearch,
              loading,
              disabled: field.disabled,
              readOnly,
              invalid: field.invalid || ariaInvalid === true || ariaInvalid === "true",
              describedBy: field["aria-describedby"],
              renderItem,
              setQuery: (side, query) =>
                side === "start" ? setStartQuery(query) : setEndQuery(query),
              tick: (side, values) =>
                side === "start" ? setStartTicked(values) : setEndTicked(values),
              move,
              canSort,
              sort,
            }}
          >
            {/* biome-ignore lint/a11y/useSemanticElements: a fieldset has a look and a least width of its own. */}
            <div
              ref={resetRef}
              role="group"
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledBy ?? (ariaLabel ? undefined : field["aria-labelledby"])}
              aria-describedby={
                [describedBy, field["aria-describedby"]].filter(Boolean).join(" ") || undefined
              }
              data-slot="transfer-list-parts"
              onFocus={field.onFocus}
              onBlur={field.onBlur}
              className="flex @lg/transfer:flex-row flex-col gap-3"
            >
              {children ?? (
                <>
                  <TransferListPanel side="start" />
                  <TransferListActions />
                  <TransferListPanel side="end" />
                </>
              )}
            </div>
          </TransferListContext.Provider>
        )}
      </FormValue>
      {region}
    </div>
  );
}

/** Finds out `Item` from `items`, so that `renderItem` knows its other fields. */
type TransferListComponent = <Item extends TransferListItem>(
  props: TransferListProps<Item> & RefAttributes<HTMLDivElement>,
) => ReactElement;

/**
 * Two lists: what is there, and what is chosen of it. `className`, `ref` and the rest of the props go
 * to the element around them. It needs a name: a FieldLabel, or an `aria-label`.
 */
export const TransferList = forwardRef(TransferListRoot) as unknown as TransferListComponent;

const headerSizes = {
  sm: "min-h-8 text-[0.8125rem]",
  md: "min-h-10 text-sm",
  lg: "min-h-11 text-base",
};

export interface TransferListPanelOwnProps {
  /** Which list it shows: what is there, or what is chosen. */
  side: TransferListSide;
}
export type TransferListPanelProps = Omit<ComponentPropsWithoutRef<"div">, "children"> &
  TransferListPanelOwnProps;

/** One of the two lists, with its title, its count and its search. */
export const TransferListPanel = forwardRef<HTMLDivElement, TransferListPanelProps>(
  function TransferListPanel({ side, className, ...props }, ref) {
    const state = useTransferList();
    const { words, size, disabled, readOnly, limitId, renderItem, move, tick } = state;
    const { title, entries, visible, ticked, query, titleId } = state[side];
    const isStart = side === "start";
    const isInstant = state.actions === "instant";
    const isInvalid = !isStart && state.invalid;
    const isLimited = !isStart && state.limit !== undefined;

    const usable = visible.filter((item) => !item.disabled).map((item) => item.value);
    const marked = new Set(ticked);
    const tickedHere = usable.filter((value) => marked.has(value)).length;

    // 2,000 rows are quick to draw and slow to lay out.
    const isLong = visible.length > 100;
    const rows = useMemo(
      () =>
        visible.map((item) => (
          <ListboxItem
            key={item.value}
            value={item.value}
            label={item.label}
            description={item.description}
            disabled={item.disabled}
            data-value={item.value}
            className={
              isLong ? "[contain-intrinsic-block-size:auto_2.25rem] [content-visibility:auto]" : ""
            }
            {...(isInstant && {
              indicator: (
                <span
                  aria-hidden="true"
                  data-slot="transfer-list-item-icon"
                  className="absolute end-2 flex h-lh items-center text-muted-foreground forced-colors:text-inherit [&>svg]:size-4"
                >
                  {isStart ? <PlusIcon /> : <XIcon />}
                </span>
              ),
            })}
          >
            {renderItem ? renderItem(item) : item.label}
          </ListboxItem>
        )),
      [visible, isLong, isInstant, isStart, renderItem],
    );
    const nothing = query.trim() ? words.noResults : words.empty(side);
    const shared = {
      ref: (isStart ? state.startList : state.endList) as RefObject<HTMLDivElement>,
      "aria-labelledby": titleId,
      "aria-invalid": isInvalid || undefined,
      variant: "plain" as const,
      size,
      disabled,
      readOnly,
      // The search is ours: how many move depends on what it shows.
      filter: null,
      query,
      onQueryChange: (next: string) => state.setQuery(side, next),
      maxHeight: "none",
      style: { flexBasis: state.height },
      search: state.searches && (
        <ListboxSearch
          data-slot="transfer-list-search"
          aria-label={words.search(title)}
          placeholder={words.search(title)}
          resultsLabel={words.results}
          loadingLabel={words.loading}
          {...(isStart &&
            state.onSearch && { onSearch: state.onSearch, delay: 300, loading: state.loading })}
        />
      ),
      empty: <ListboxEmpty>{isStart && state.loading ? words.loading : nothing}</ListboxEmpty>,
      className: cn(
        "min-h-0 shrink-0 grow",
        // The ring is around the panel.
        "has-[[role=listbox]:focus-visible]:ring-0 has-aria-invalid:ring-0",
        "focus-within:-outline-offset-1",
        // The list is as high without entries, and its message stands in the middle of it.
        "[&_[data-slot=listbox-body]]:grid [&_[data-slot=listbox-body]]:grid-cols-[minmax(0,1fr)] [&_[data-slot=listbox-body]]:grid-rows-[auto_minmax(0,1fr)]",
        "[&_[data-slot=listbox-list]]:[grid-area:2/1] [&_[data-slot=listbox-nothing]]:pointer-events-none [&_[data-slot=listbox-nothing]]:self-center [&_[data-slot=listbox-nothing]]:[grid-area:2/1]",
        "[&_[data-slot=listbox-search]]:p-2 [&_[data-slot=listbox-search]]:pb-1",
      ),
      children: rows,
    };

    return (
      <BaseField.Root
        ref={ref}
        // A Field of its own: the one around the lists belongs to all of it.
        disabled={disabled}
        data-slot="transfer-list-panel"
        data-side={side}
        data-invalid={isInvalid ? "" : undefined}
        className={cn(
          "flex min-w-0 flex-1 flex-col rounded-(--glowyx-radius-field,--theme(--radius-lg)) border-(length:--glowyx-line,1px) border-input bg-card text-card-foreground shadow-xs",
          "transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none",
          "data-invalid:border-destructive data-invalid:ring-(length:--glowyx-ring-width,3px) data-invalid:ring-destructive/25 forced-colors:data-invalid:border-dashed",
          "has-[[role=listbox]:focus-visible]:border-ring has-[[role=listbox]:focus-visible]:ring-(length:--glowyx-ring-width,3px) has-[[role=listbox]:focus-visible]:ring-ring",
          "data-invalid:has-[[role=listbox]:focus-visible]:ring-destructive",
          className,
        )}
        {...props}
      >
        <div
          data-slot="transfer-list-header"
          className={cn(
            "flex items-center gap-2 rounded-t-[inherit] border-border border-b bg-muted px-3 py-0.5",
            headerSizes[size],
          )}
        >
          {!isInstant && (
            <BaseField.Root data-slot="transfer-list-all" className="flex">
              <Checkbox
                aria-label={words.all(title)}
                checked={usable.length > 0 && tickedHere === usable.length}
                indeterminate={tickedHere > 0 && tickedHere < usable.length}
                disabled={disabled || readOnly || usable.length === 0}
                onCheckedChange={(checked) => {
                  const rest = ticked.filter((value) => !usable.includes(value));
                  tick(side, checked ? [...rest, ...usable] : rest);
                }}
              />
            </BaseField.Root>
          )}
          <span
            id={titleId}
            data-slot="transfer-list-title"
            className="wrap-anywhere min-w-0 flex-1 font-medium"
          >
            {title}
          </span>
          <span
            data-slot="transfer-list-count"
            className="shrink-0 text-muted-foreground text-xs tabular-nums"
          >
            {words.count(isInstant ? 0 : ticked.length, entries.length)}
          </span>
          {!isStart && state.sortable && !isInstant && (
            <span data-slot="transfer-list-sort" className="-me-1.5 flex shrink-0 gap-0.5">
              {([-1, 1] as const).map((steps) => (
                <Button
                  key={steps}
                  variant="ghost"
                  size="icon-xs"
                  data-slot={steps < 0 ? "transfer-list-up" : "transfer-list-down"}
                  aria-label={(steps < 0 ? words.up : words.down)(state.end.moving.length)}
                  disabled={disabled || readOnly || !state.canSort(steps)}
                  onClick={(event) => state.sort(steps, event.nativeEvent)}
                >
                  {steps < 0 ? (
                    <ArrowUpIcon aria-hidden="true" />
                  ) : (
                    <ArrowDownIcon aria-hidden="true" />
                  )}
                </Button>
              ))}
            </span>
          )}
        </div>
        {isInstant ? (
          <Listbox
            {...shared}
            aria-describedby={cn(`${titleId}-hint`, isLimited && limitId)}
            // Nothing is ever chosen in it: the press takes the entry away.
            value={null}
            onValueChange={(value: string | null, { event }) => value && move(side, [value], event)}
          />
        ) : (
          <Listbox
            {...shared}
            aria-describedby={isLimited ? limitId : undefined}
            multiple
            value={ticked as string[]}
            onValueChange={(values) => tick(side, values)}
            onItemAction={
              readOnly ? undefined : (value: string, { event }) => move(side, [value], event)
            }
          />
        )}
        {isInstant && (
          <span id={`${titleId}-hint`} hidden>
            {words.instant(state[other(side)].title)}
          </span>
        )}
        {isLimited && (
          <p
            id={limitId}
            data-slot="transfer-list-limit"
            className={cn(
              "m-0 border-border border-t px-3 py-1.5 text-xs",
              state.isBlocked ? "font-medium text-foreground" : "text-muted-foreground",
            )}
          >
            {state.limit}
          </p>
        )}
      </BaseField.Root>
    );
  },
);

export type TransferListActionsProps = PartProps<"div">;

/** The two buttons that move what is ticked. Its children stand after them. There are none with `"instant"`. */
export const TransferListActions = forwardRef<HTMLElement, TransferListActionsProps>(
  function TransferListActions({ children, ...props }, ref) {
    const state = useTransferList();
    const { words, size, disabled, readOnly, move } = state;
    const buttons = (["start", "end"] as const).map((from) => {
      const { moving } = state[from];
      const Arrow = from === "start" ? ArrowRightIcon : ArrowLeftIcon;
      const isBlocked = from === "start" && state.isBlocked;
      return (
        <Button
          key={from}
          variant="outline"
          size={size}
          data-slot={from === "start" ? "transfer-list-add" : "transfer-list-remove"}
          aria-label={words.move(moving.length, state[other(from)].title)}
          aria-describedby={isBlocked ? state.limitId : undefined}
          disabled={disabled || readOnly || moving.length === 0 || isBlocked}
          onClick={(event) => move(from, moving, event.nativeEvent)}
          // As wide with two digits as with none, so that the lists stay where they are.
          className={cn("min-w-16 px-2 tabular-nums", from === "start" && "flex-row-reverse")}
        >
          {/* Below each other the lists are down and up. */}
          <Arrow
            aria-hidden="true"
            data-slot="transfer-list-arrow"
            className="@lg/transfer:rotate-0 rotate-90 @lg/transfer:rtl:rotate-180"
          />
          {moving.length > 0 && moving.length}
        </Button>
      );
    });
    const part = usePart(
      "div",
      "transfer-list-actions",
      "flex shrink-0 @lg/transfer:flex-col items-center justify-center gap-2",
      {
        ...props,
        children: (
          <>
            {buttons}
            {children}
          </>
        ),
      },
      ref,
    );
    return state.actions === "instant" ? null : part;
  },
);

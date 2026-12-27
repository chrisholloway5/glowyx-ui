"use client";

import { cn } from "cn";
import { ChevronDownIcon, ListFilterIcon, RotateCwIcon } from "lucide-react";
import {
  type ComponentType,
  cloneElement,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import type { DataTableModel } from "../../hooks/use-data-table.js";
import { useDebouncedCallback } from "../../hooks/use-debounced-callback.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  choiceFilter,
  chosenValues,
  editorFilter,
  type FilterValue,
  filterOf,
  orderedRange,
  type RangeText,
  rangeFilter,
  rangeText,
  withFilter,
} from "../../lib/data-table-filter-values.js";
import { type LateParts, useLateParts } from "../../lib/late-parts.js";
import {
  operatorsFor,
  type QueryEditorProps,
  type QueryField,
  type QueryOption,
  type QueryWords,
  queryToText,
} from "../../lib/query-conditions.js";
import { isFocusable } from "../../lib/tabbable.js";
import { columnField, facetCounts, leafColumns } from "../../lib/table-model.js";
import { Badge } from "./badge.js";
import { Button, type ButtonProps } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { Input } from "./input.js";
import { NativeSelect, NativeSelectOption } from "./native-select.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { Spinner } from "./spinner.js";
import { Tag, TagGroup, type TagGroupLabels } from "./tag.js";

type Size = "sm" | "md" | "lg";

/** The words of the filters. Numbers come as text, written for the reader's language. */
export interface DataTableFiltersLabels {
  /** Stands before a button's text in its name for screen readers. Default "Filter by". */
  filterBy: string;
  /** The button that opens the drawer, and the drawer's title. Default "Filters". */
  filters: string;
  /** Takes one filter away. Default "Clear". */
  clear: string;
  /** Takes all of them away. Default "Clear all". */
  clearAll: string;
  /** Default "Apply". */
  apply: string;
  /** Closes the drawer: "Show 12 rows", or "Show rows" when only the server knows how many. */
  show: (count: string | undefined) => string;
  /** The drawer's cross. Default "Close". */
  close: string;
  /** The field over a long list of options: "Search Status". */
  search: (column: string) => string;
  /** No option has what was typed. Default "Nothing found". */
  noMatch: string;
  /** Not all options are drawn: "200 of 1,240 shown. Search for the others." */
  more: (shown: string, total: string) => string;
  /** The option for rows that have nothing in the column. Default "No value". */
  noValue: string;
  /** The options are on their way. Default "Loading". */
  loading: string;
  /** The options didn't come. Default "Could not load". */
  failed: string;
  /** Default "Try again". */
  retry: string;
  /** The start of a range. Default "From". */
  from: string;
  /** Its end. Default "To". */
  to: string;
  /** Default "Contains". */
  contains: string;
  /** Default "Is exactly". */
  is: string;
  /** The field for a text, and the one before it for how it is compared. */
  text: string;
  comparison: string;
  /** No choice between yes and no. Default "All". */
  all: string;
  yes: string;
  no: string;
  /** A range on a button: "10 to 50", "from 10" or "up to 50". */
  range: (from: string | undefined, to: string | undefined) => string;
  /** Said aloud after a change: "Rows that match: 12". */
  matching: (count: string) => string;
}

const defaultLabels: DataTableFiltersLabels = {
  filterBy: "Filter by",
  filters: "Filters",
  clear: "Clear",
  clearAll: "Clear all",
  apply: "Apply",
  show: (count) => (count === undefined ? "Show rows" : `Show ${count} rows`),
  close: "Close",
  search: (column) => `Search ${column}`,
  noMatch: "Nothing found",
  more: (shown, total) => `${shown} of ${total} shown. Search for the others.`,
  noValue: "No value",
  loading: "Loading",
  failed: "Could not load",
  retry: "Try again",
  from: "From",
  to: "To",
  contains: "Contains",
  is: "Is exactly",
  text: "Text",
  comparison: "Comparison",
  all: "All",
  yes: "Yes",
  no: "No",
  range: (from, to) =>
    from === undefined ? `up to ${to}` : to === undefined ? `from ${from}` : `${from} to ${to}`,
  matching: (count) => `Rows that match: ${count}`,
};

/** What the parts have in common. */
interface SharedProps<Row> {
  /** What `useDataTable` gives. */
  table: DataTableModel<Row>;
  /**
   * `"change"` filters at every tick, and 300 ms after a key. `"button"` waits for Apply. Default
   * `"change"`.
   */
  applyOn?: "change" | "button" | undefined;
  /** The height of the buttons and fields: 32, 40 or 44px. Default `"md"`. */
  size?: Size | undefined;
  /** Puts them out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<DataTableFiltersLabels> | undefined;
  /** For numbers and days. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

/** So many options are drawn at most, and from the second number on they can be searched. */
const MOST = 200;
const SEARCHED_FROM = 8;
/** How long typing has to pause, in milliseconds. */
const PAUSE = 300;

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const fieldsOf = <Row,>({ columns }: Pick<DataTableModel<Row>, "columns">) =>
  leafColumns(columns).flatMap((column) => columnField(column) ?? []) as QueryField[];

/** All that the controls need to know of where they stand. */
interface Look {
  words: DataTableFiltersLabels;
  locale: Intl.LocalesArgument | undefined;
  size: Size;
  disabled: boolean;
}

function useLook({
  labels,
  locale: localeProp,
  size = "md",
  disabled = false,
}: Pick<SharedProps<unknown>, "labels" | "locale" | "size" | "disabled">): Look {
  const locale = useFormatLocale(localeProp);
  return { words: { ...defaultLabels, ...labels }, locale, size, disabled };
}

/** Says how many rows match, once they are there, after a change that was made here. */
function useMatching<Row>(table: DataTableModel<Row>, { words, locale }: Look) {
  const { announce, region } = useAnnounce();
  const noted = useRef<{ rows: readonly Row[]; filters: unknown } | null>(null);
  const { rows, rowCount, mode, state } = table;
  useEffect(() => {
    const before = noted.current;
    if (!before || before.filters === state.filters) return;
    // A server hasn't answered yet: its number is still that of the last question.
    if (mode === "server" && before.rows === rows) return;
    noted.current = null;
    if (rowCount === undefined) return;
    announce(words.matching(new Intl.NumberFormat(locale).format(rowCount)));
  });
  const note = useStableCallback(() => {
    noted.current = { rows, filters: state.filters };
  });
  return { note, region };
}

/** Where the controls read a column's filter from, and write it to. */
interface Source {
  read: (column: string) => FilterValue | undefined;
  write: (column: string, filter: FilterValue | null) => void;
  /** Hands on what waits, with `applyOn="button"`. */
  apply: () => void;
  /** Forgets what waits. */
  forget: () => void;
}

type Drafts = Readonly<Record<string, FilterValue | null>>;

/** Straight from the table, or by way of a draft that a button hands on. */
function useSource<Row>(
  table: DataTableModel<Row>,
  applyOn: "change" | "button",
  note: () => void,
): Source {
  const [drafts, setDrafts] = useState<Drafts>({});
  /** The newest ones at once: Enter in a field writes and applies in one go. */
  const latest = useRef(drafts);
  const put = (next: Drafts) => {
    latest.current = next;
    setDrafts(next);
  };
  const { filters } = table.state;
  return {
    read: (column) =>
      Object.hasOwn(drafts, column) ? (drafts[column] ?? undefined) : filterOf(filters, column),
    write(column, filter) {
      if (applyOn === "button") return put({ ...latest.current, [column]: filter });
      note();
      table.setFilter(column, filter);
    },
    apply() {
      const next = Object.entries(latest.current).reduce(
        (filters, [column, filter]) => withFilter(filters, column, filter),
        filters,
      );
      note();
      table.setFilters(next);
      put({});
    },
    forget: () => put({}),
  };
}

// ---- The options of a choice.

type LoadOptions = () => Promise<readonly QueryOption[]>;

interface Loaded {
  status: "idle" | "loading" | "failed" | "ready";
  options: readonly QueryOption[] | undefined;
  start: () => void;
}

/** Loads the options when they are first looked at, and keeps them. */
function useLoaded(load: LoadOptions | undefined): Loaded {
  const [state, setState] = useState<Pick<Loaded, "status" | "options">>({
    status: load ? "idle" : "ready",
    options: undefined,
  });
  const isRunning = useRef(false);
  const start = useStableCallback(() => {
    if (!load || isRunning.current || state.status === "ready") return;
    isRunning.current = true;
    setState({ status: "loading", options: undefined });
    // In a promise, so that a loader that throws at once has failed too.
    Promise.resolve()
      .then(load)
      .then(
        (options) => setState({ status: "ready", options }),
        () => setState({ status: "failed", options: undefined }),
      )
      .finally(() => {
        isRunning.current = false;
      });
  });
  return { ...state, start };
}

/**
 * The loaders by column, each of which runs once until it fails: a drawer draws its controls anew each time
 * it opens, and a row of buttons may have asked before it.
 */
function useKeptLoaders(loaders: Readonly<Record<string, LoadOptions>> | undefined) {
  const kept = useRef(new Map<string, ReturnType<LoadOptions>>());
  return (id: string): LoadOptions | undefined => {
    const load = loaders && Object.hasOwn(loaders, id) ? loaders[id] : undefined;
    if (!load) return undefined;
    return () => {
      const before = kept.current.get(id);
      if (before) return before;
      const answer = Promise.resolve().then(load);
      kept.current.set(id, answer);
      answer.catch(() => kept.current.delete(id));
      return answer;
    };
  };
}

type Counts = "matching" | "none" | Readonly<Record<string, number>>;

interface Held {
  filter: FilterValue | undefined;
  onFilter: (filter: FilterValue | null) => void;
}

interface FieldProps<Row> extends Look {
  table: DataTableModel<Row>;
  field: QueryField;
  /** Enter in a field, after its value has been handed on. */
  onEnter: () => void;
  counts: Counts;
  /** Closes what the control stands in. */
  close: () => void;
}

interface ControlProps<Row> extends FieldProps<Row>, Held {
  loaded: Loaded;
}

/** One thing to tick: the whole line can be pressed. */
function Line({
  control,
  icon,
  children,
  count,
  disabled,
}: {
  control: ReactNode;
  icon?: ReactNode | undefined;
  children: ReactNode;
  count?: string | undefined;
  disabled: boolean;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is one of ours, and stands in it
    <label
      data-slot="data-table-filters-option"
      className={cn(
        "relative flex min-h-9 items-center gap-2.5 rounded-sm px-2 py-1 text-sm",
        disabled
          ? "cursor-(--glowyx-cursor-disabled,not-allowed) opacity-50"
          : "cursor-(--glowyx-cursor-action,pointer) hover:bg-muted",
      )}
    >
      {control}
      {icon != null && (
        <span
          aria-hidden="true"
          data-slot="data-table-filters-icon"
          className="flex shrink-0 text-muted-foreground [&_svg:not([class*='size-'])]:size-4"
        >
          {icon}
        </span>
      )}
      <span data-slot="data-table-filters-name" className="wrap-anywhere min-w-0 flex-1">
        {children}
      </span>
      {count !== undefined && (
        <span
          data-slot="data-table-filters-count"
          className="text-muted-foreground text-xs tabular-nums"
          suppressHydrationWarning
        >
          {count}
        </span>
      )}
    </label>
  );
}

function ChoiceControl<Row>({
  table,
  field,
  filter,
  onFilter,
  counts,
  loaded,
  words,
  locale,
  size,
  disabled,
}: ControlProps<Row>) {
  const [search, setSearch] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const { start, status } = loaded;
  useEffect(() => start(), [start]);

  const { mode, rows, columns, state } = table;
  const { filters, search: searched } = state;
  // A server's page knows nothing of the other pages, and a number from it alone would be wrong.
  const facets = useMemo(
    () =>
      mode === "client"
        ? facetCounts(rows, columns, { filters, search: searched }, field.id)
        : undefined,
    [mode, rows, columns, filters, searched, field.id],
  );
  const given = typeof counts === "object" ? counts : undefined;
  const numbers = new Intl.NumberFormat(locale);
  const countOf = (value: string) => {
    const count = given
      ? Object.hasOwn(given, value)
        ? given[value]
        : undefined
      : counts === "matching"
        ? facets?.get(value)
        : undefined;
    return count === undefined ? undefined : numbers.format(count);
  };

  const chosen = chosenValues(filter);
  const known = loaded.options ?? field.options ?? [];
  const names = new Set(known.map(({ value }) => value));
  // What the rows hold and no option names, and what is ticked and nobody knows any more.
  const others = [...(facets?.keys() ?? Object.keys(given ?? {})), ...chosen].filter(
    (value) => value !== "" && !names.has(value),
  );
  const options: readonly QueryOption[] = [
    ...known,
    ...[...new Set(others)].map((value) => ({ value, label: value })),
  ];
  const hasEmpty =
    chosen.includes("") || (facets?.has("") ?? (given !== undefined && Object.hasOwn(given, "")));

  if (status === "loading" || status === "idle") {
    return (
      <p
        role="status"
        data-slot="data-table-filters-loading"
        className="flex min-h-9 items-center gap-2 px-2 text-muted-foreground text-sm"
      >
        <Spinner aria-hidden="true" className="size-4" />
        {words.loading}
      </p>
    );
  }
  if (status === "failed") {
    return (
      <div data-slot="data-table-filters-failed" className="flex items-center gap-2 ps-2 text-sm">
        <p role="alert" className="min-w-0 flex-1">
          {words.failed}
        </p>
        <Button variant="outline" size="sm" onClick={start}>
          <RotateCwIcon aria-hidden="true" />
          {words.retry}
        </Button>
      </div>
    );
  }

  const asked = fold(search.trim());
  const found = options.filter(({ label }) => fold(label).includes(asked));
  const shown = found.slice(0, MOST);
  const tick = (value: string, isTicked: boolean) => {
    const rest = chosen.filter((each) => each !== value && each !== "");
    onFilter(choiceFilter(isTicked ? (value === "" ? [""] : [...rest, value]) : rest, field));
  };
  const line = (value: string, label: string, icon?: ReactNode) => (
    <Line
      key={value}
      icon={icon}
      count={countOf(value)}
      disabled={disabled}
      control={
        <Checkbox
          checked={chosen.includes(value)}
          disabled={disabled}
          onCheckedChange={(checked) => tick(value, checked)}
        />
      }
    >
      {label}
    </Line>
  );
  /** Up and down go from box to box, so that a long list takes no hundred presses of Tab. */
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.nativeEvent.isComposing) return;
    // In the search it would send a form around the table.
    if (event.key === "Enter" && (event.target as Element).matches("input")) event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    const boxes = [...(list.current?.querySelectorAll<HTMLElement>("[data-slot=checkbox]") ?? [])];
    event.preventDefault();
    boxes[boxes.indexOf(event.target as HTMLElement) + step]?.focus();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only hears the keys of what is in it
    <div
      data-slot="data-table-filters-choice"
      className="flex min-h-0 flex-col gap-2"
      onKeyDown={onKeyDown}
    >
      {options.length >= SEARCHED_FROM && (
        <Input
          type="search"
          size={size}
          disabled={disabled}
          aria-label={words.search(field.label)}
          placeholder={words.search(field.label)}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      )}
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset can't scroll in every browser */}
      <div
        ref={list}
        role="group"
        aria-label={field.label}
        data-slot="data-table-filters-list"
        className="relative -mx-1 max-h-(--glowyx-data-table-filters-list-height,--spacing(72)) scroll-py-1 overflow-y-auto overscroll-contain px-1 py-0.5 [scrollbar-color:var(--input)_transparent]"
      >
        {shown.map(({ value, label, icon }) => line(value, label, icon))}
        {hasEmpty && fold(words.noValue).includes(asked) && line("", words.noValue)}
        {shown.length === 0 && !(hasEmpty && fold(words.noValue).includes(asked)) && (
          <p
            role="status"
            data-slot="data-table-filters-none"
            className="px-2 py-1.5 text-muted-foreground text-sm"
          >
            {words.noMatch}
          </p>
        )}
      </div>
      {found.length > shown.length && (
        <p data-slot="data-table-filters-more" className="px-2 text-muted-foreground text-xs">
          {words.more(numbers.format(shown.length), numbers.format(found.length))}
        </p>
      )}
    </div>
  );
}

// ---- What is typed.

/**
 * What stands in the fields while somebody types. It is handed on after a pause, and changes with the
 * table only when the table has changed by itself, or the last key would be lost. `tidy` puts it right once
 * somebody is done with it.
 */
function useTyped<Text>(
  { filter, onFilter, onEnter }: Held & { onEnter: () => void },
  read: (filter: FilterValue | undefined) => Text,
  write: (text: Text) => FilterValue | null,
  tidy: (text: Text) => Text = (text) => text,
) {
  const keyOf = (one: FilterValue | null | undefined) =>
    one ? JSON.stringify([one.operator, one.value]) : "";
  const key = keyOf(filter);
  const [text, setText] = useState(() => read(filter));
  const [seen, setSeen] = useState(key);
  const [sent, setSent] = useState(key);
  if (key !== seen) {
    setSeen(key);
    if (key !== sent) {
      setSent(key);
      setText(read(filter));
    }
  }
  const send = useDebouncedCallback(
    (next: Text) => {
      const wanted = write(next);
      if (keyOf(wanted) === sent) return;
      // A condition that these fields can't show, such as "is more than", isn't emptied by empty fields.
      if (!wanted && !write(read(filter))) return;
      setSent(keyOf(wanted));
      onFilter(wanted);
    },
    PAUSE,
    { onUnmount: "flush" },
  );
  const type = (next: Text) => {
    setText(next);
    send(next);
  };
  /** Hands on at once what waits. Who only looks into a field changes nothing. */
  const settle = (next: Text = tidy(text)) => {
    if (JSON.stringify(next) !== JSON.stringify(text)) type(next);
    send.flush();
  };
  return {
    text,
    type,
    settle,
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
      // The form around a table isn't what Enter is meant for here.
      event.preventDefault();
      settle();
      onEnter();
    },
  };
}

function RangeControl<Row>(props: ControlProps<Row>) {
  const { field, words, size, disabled } = props;
  const { kind } = field;
  const id = useId();
  const tidy = (range: RangeText) => orderedRange(kind, range);
  const { text, type, settle, onKeyDown } = useTyped(
    props,
    rangeText,
    // Never the wrong way round, also while it stands so in the fields.
    (range) => rangeFilter(kind, tidy(range)),
    tidy,
  );
  const [from, to] = text;
  const input = (name: "from" | "to") => (
    <div data-slot="data-table-filters-end" className="grid min-w-0 flex-1 gap-1">
      <label
        htmlFor={`${id}-${name}`}
        data-slot="data-table-filters-end-label"
        className="px-1 text-muted-foreground text-xs"
      >
        {words[name]}
      </label>
      <Input
        id={`${id}-${name}`}
        type={kind === "date" ? "date" : "number"}
        step={kind === "date" ? undefined : "any"}
        inputMode={kind === "date" ? undefined : "decimal"}
        size={size}
        disabled={disabled}
        className={cn("w-full tabular-nums", kind === "number" && "px-3")}
        value={name === "from" ? from : to}
        onChange={({ target }) => type(name === "from" ? [target.value, to] : [from, target.value])}
        onKeyDown={onKeyDown}
      />
    </div>
  );
  return (
    // biome-ignore lint/a11y/useSemanticElements: the legend stands somewhere else, or is the popover's title
    <div
      role="group"
      aria-label={field.label}
      data-slot="data-table-filters-range"
      // Two days don't fit side by side into a popover.
      className={cn("flex gap-2", kind === "date" && "flex-col")}
      // Not on the way from one end to the other: whoever turns 10 to 50 into 60 to 100 has 60 to 50 there.
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) settle();
      }}
    >
      {input("from")}
      {input("to")}
    </div>
  );
}

function TextControl<Row>(props: ControlProps<Row>) {
  const { field, words, size, disabled } = props;
  const offered = operatorsFor(field).map(({ value }) => value);
  const both = ["contains", "is"].filter((operator) => offered.includes(operator));
  const usual = both[0] ?? offered[0] ?? "contains";
  const { text, type, settle, onKeyDown } = useTyped(
    props,
    (filter) => {
      const isOurs = filter && [...both, usual].includes(filter.operator);
      return {
        operator: isOurs ? filter.operator : usual,
        value: isOurs ? String(filter.value ?? "") : "",
      };
    },
    ({ operator, value }) => (value.trim() ? { operator, value: value.trim() } : null),
  );
  return (
    <div data-slot="data-table-filters-text" className="grid gap-2">
      {both.length > 1 && (
        <NativeSelect
          size={size}
          disabled={disabled}
          aria-label={`${field.label}: ${words.comparison}`}
          value={text.operator}
          onValueChange={(operator) => settle({ ...text, operator })}
        >
          <NativeSelectOption value="contains">{words.contains}</NativeSelectOption>
          <NativeSelectOption value="is">{words.is}</NativeSelectOption>
        </NativeSelect>
      )}
      <Input
        size={size}
        disabled={disabled}
        aria-label={`${field.label}: ${words.text}`}
        value={text.value}
        onChange={({ target }) => type({ ...text, value: target.value })}
        onBlur={() => settle()}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}

function BooleanControl<Row>({ field, filter, onFilter, words, disabled }: ControlProps<Row>) {
  const value = filter?.operator === "is" ? String(filter.value) : "";
  return (
    <RadioGroup
      aria-label={field.label}
      value={value}
      disabled={disabled}
      className="gap-0"
      onValueChange={(next) =>
        onFilter(next === "" ? null : { operator: "is", value: next === "true" })
      }
    >
      {[
        ["", words.all],
        ["true", words.yes],
        ["false", words.no],
      ].map(([option, label]) => (
        <Line key={option} disabled={disabled} control={<RadioGroupItem value={option} />}>
          {label}
        </Line>
      ))}
    </RadioGroup>
  );
}

const controls = {
  choice: ChoiceControl,
  number: RangeControl,
  date: RangeControl,
  text: TextControl,
  boolean: BooleanControl,
};

/** The control that a column's kind asks for, or the one that its field brings along. */
function Control<Row>(props: ControlProps<Row>) {
  const { field, filter, onFilter, close } = props;
  if (field.editor) {
    const Editor: ComponentType<QueryEditorProps> = field.editor;
    return (
      <Editor
        field={field}
        value={filter?.value}
        onValueChange={(value) => onFilter(editorFilter(field, value))}
        close={close}
      />
    );
  }
  const Own = controls[field.kind];
  return <Own {...props} />;
}

// ---- One button.

/** What is on, as short as a button needs it: "Paid, Late", "3", "10 to 50". */
function shortText(
  field: QueryField,
  options: readonly QueryOption[] | undefined,
  filter: FilterValue,
  { words, locale }: Look,
): string {
  const { operator, value } = filter;
  const values = Array.isArray(value) ? value : [value];
  const named = { ...field, options: options ?? field.options };
  const plain: QueryField = { ...named, describe: () => undefined };
  /** One value as a sentence writes it, without the rest of the sentence. */
  const write = (one: unknown) =>
    queryToText({ id: "", field: field.id, operator: "is", value: one }, [plain], {
      locale,
      words: { yes: words.yes, no: words.no, sentence: ({ value }) => value },
    });
  if (operator === "empty") return words.noValue;
  if (field.kind === "choice" && chosenValues(filter).length > 0) {
    return values.length > 2
      ? new Intl.NumberFormat(locale).format(values.length)
      : values.map(write).join(", ");
  }
  const [from, to] = field.kind === "number" || field.kind === "date" ? rangeText(filter) : [];
  if (from || to) {
    return from === to
      ? write(from)
      : words.range(from ? write(from) : undefined, to ? write(to) : undefined);
  }
  if (operator === "is" || operator === "contains") return write(value);
  // From another control, such as a saved view: the whole of what follows the name.
  return queryToText({ id: "", field: field.id, ...filter }, [named], {
    locale,
    words: { sentence: ({ operator, value }) => `${operator} ${value}`.trim() },
  });
}

export interface ColumnFilterButtonOwnProps<Row> extends SharedProps<Row> {
  /** The id of a column with a `filter`. */
  column: string;
  /**
   * The numbers beside the options of a choice. `"matching"` counts the rows that match all other
   * filters, `"none"` leaves them out, and an object gives them by value, such as those of a server,
   * whose rows aren't counted here. Default `"matching"`.
   */
  counts?: Counts | undefined;
  /**
   * Loads the options of a choice, for a column that doesn't name them: when it is first opened, or at
   * once while it has a filter, whose names the button says.
   */
  loadOptions?: LoadOptions | undefined;
  /** Shows only an icon, for a table's header. Default `false`. */
  iconOnly?: boolean | undefined;
}

export type ColumnFilterButtonProps<Row> = ColumnFilterButtonOwnProps<Row> &
  Omit<ButtonProps, keyof ColumnFilterButtonOwnProps<Row> | "children" | "loading">;

const iconSizes = { sm: "icon-xs", md: "icon-sm", lg: "icon" } as const;

const isOnClasses =
  "border-primary/40 bg-primary/10 hover:bg-primary/15 forced-colors:border-[Highlight]";

const FilterButton = forwardRef(function ColumnFilterButton<Row>(
  {
    table,
    column,
    counts = "matching",
    loadOptions,
    applyOn = "change",
    size = "md",
    disabled = false,
    iconOnly = false,
    labels,
    locale,
    variant = iconOnly ? "ghost" : "outline",
    className,
    ...props
  }: ColumnFilterButtonProps<Row>,
  ref: ForwardedRef<HTMLElement>,
) {
  const look = useLook({ labels, locale, size, disabled });
  const { words } = look;
  const [open, setOpen] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const { note, region } = useMatching(table, look);
  const source = useSource(table, applyOn, note);
  const loaded = useLoaded(loadOptions);
  const { start } = loaded;
  const applied = filterOf(table.state.filters, column);
  const isOn = applied !== undefined;
  useEffect(() => {
    if (isOn) start();
  }, [isOn, start]);
  const field = fieldsOf(table).find(({ id }) => id === column);
  if (!field) return null;

  const text = applied && shortText(field, loaded.options, applied, look);
  const filter = source.read(column);
  const apply = () => {
    if (applyOn !== "button") return;
    source.apply();
    setOpen(false);
  };
  return (
    <span
      data-slot="column-filter"
      className={cn("relative inline-flex min-w-0 max-w-full", iconOnly && "shrink-0")}
    >
      <Popover
        open={open}
        onOpenChange={(next) => {
          // What wasn't applied is given up with the popover.
          source.forget();
          setOpen(next);
        }}
      >
        <PopoverTrigger
          render={
            <Button
              ref={ref}
              data-slot="column-filter-button"
              // It has all that can be seen, so that it can be called by that too.
              aria-label={`${words.filterBy} ${text ? `${field.label}: ${text}` : field.label}`}
              data-active={applied ? "" : undefined}
              variant={variant}
              size={iconOnly ? iconSizes[size] : size}
              disabled={disabled}
              className={cn(
                iconOnly ? "text-muted-foreground" : "min-w-0 max-w-64 font-normal",
                applied && isOnClasses,
                applied && iconOnly && "text-primary forced-colors:border",
                className,
              )}
              suppressHydrationWarning
              {...props}
            />
          }
        >
          {iconOnly ? (
            <ListFilterIcon aria-hidden="true" />
          ) : (
            <>
              <span data-slot="column-filter-text" className="truncate">
                {field.label}
                {text !== undefined && (
                  <>
                    {": "}
                    <span
                      data-slot="column-filter-value"
                      className="font-medium"
                      suppressHydrationWarning
                    >
                      {text}
                    </span>
                  </>
                )}
              </span>
              <ChevronDownIcon
                aria-hidden="true"
                data-slot="column-filter-arrow"
                className="-me-1 text-muted-foreground"
              />
            </>
          )}
        </PopoverTrigger>
        <PopoverContent
          ref={content}
          align="start"
          className="w-(--glowyx-data-table-filters-width,--spacing(60)) gap-2 p-3"
          // To the field, and not to the choice before it of how it is compared. Under a finger the
          // keyboard would cover half of the screen unasked.
          initialFocus={(type) =>
            (type !== "touch" &&
              content.current?.querySelector<HTMLElement>("input[data-slot=input]")) ||
            true
          }
        >
          <PopoverTitle className="px-1">{field.label}</PopoverTitle>
          <Control
            {...look}
            table={table}
            field={field}
            filter={filter}
            onFilter={(next) => source.write(column, next)}
            onEnter={apply}
            counts={counts}
            loaded={loaded}
            close={() => setOpen(false)}
          />
          <div data-slot="column-filter-footer" className="flex justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              // Its text stands below the boxes.
              className="-ms-1.5"
              disabled={!filter}
              focusableWhenDisabled
              onClick={() => source.write(column, null)}
            >
              {words.clear}
            </Button>
            {applyOn === "button" && (
              <Button size="sm" onClick={apply}>
                {words.apply}
              </Button>
            )}
          </div>
        </PopoverContent>
      </Popover>
      {region}
    </span>
  );
});

/**
 * Filters one column of a `useDataTable`: a button that says what is on, and a popover with ticks, a
 * range or a field, by the column's `filter`. It can stand in a toolbar or in the column's header.
 */
export const ColumnFilterButton = FilterButton as unknown as <Row>(
  // The button's own ref beside this one would leave room for a ref for a button only.
  props: Omit<ColumnFilterButtonProps<Row>, "ref"> & RefAttributes<HTMLElement>,
) => ReactElement;

// ---- All of them.

export interface DataTableFiltersOwnProps<Row> extends SharedProps<Row> {
  /** The ids of the columns to filter by, in this order. Default: all that have a `filter`. */
  columns?: readonly string[] | undefined;
  /** A button for each column in a row, or all controls open below each other. Default `"buttons"`. */
  layout?: "buttons" | "panel" | undefined;
  /**
   * Whether there is one "Filters" button with a drawer instead. `"auto"`: where the row of buttons is
   * narrower than 30rem, or, for a panel, where the window is narrower than 48rem. Default `"auto"`.
   */
  collapse?: "auto" | "always" | "never" | undefined;
  /**
   * The numbers beside the options. `"matching"` counts the rows that match all other filters, `"none"`
   * leaves them out, and an object gives them by column and value. Default `"matching"`.
   */
  counts?:
    | "matching"
    | "none"
    | Readonly<Record<string, Readonly<Record<string, number>>>>
    | undefined;
  /**
   * Loads the options of the choices named here, by column: when they are first looked at, or at once
   * while there is a filter on them.
   */
  loadOptions?: Readonly<Record<string, LoadOptions>> | undefined;
  /** Names the group for screen readers. Default: the word for "Filters". */
  label?: string | undefined;
}

export type DataTableFiltersProps<Row> = DataTableFiltersOwnProps<Row> &
  Omit<PartProps<"div">, keyof DataTableFiltersOwnProps<Row> | "children">;

/** One column in a panel, with its name above it. */
function PanelGroup<Row>({
  source,
  loadOptions,
  ...props
}: FieldProps<Row> & {
  source: Source;
  loadOptions: LoadOptions | undefined;
}) {
  const { field, words, disabled } = props;
  const filter = source.read(field.id);
  const loaded = useLoaded(loadOptions);
  /** Clear stays while it has the focus, or its own press would lose it. */
  const [isHeld, setIsHeld] = useState(false);
  return (
    <div data-slot="data-table-filters-group" className="flex flex-col gap-1.5">
      <div data-slot="data-table-filters-heading" className="flex min-h-6 items-center gap-2">
        <span data-slot="data-table-filters-label" className="min-w-0 flex-1 font-medium text-sm">
          {field.label}
        </span>
        {(filter || isHeld) && (
          <Button
            variant="link"
            size="sm"
            className="h-6 px-1"
            disabled={!filter || disabled}
            focusableWhenDisabled
            aria-label={`${words.clear}: ${field.label}`}
            onFocus={() => setIsHeld(true)}
            onBlur={() => setIsHeld(false)}
            onClick={() => source.write(field.id, null)}
          >
            {words.clear}
          </Button>
        )}
      </div>
      <Control
        {...props}
        filter={filter}
        onFilter={(next) => source.write(field.id, next)}
        loaded={loaded}
      />
    </div>
  );
}

const shownWhen = {
  buttons: {
    all: "@max-[30rem]/data-table-filters:hidden",
    one: "@min-[30rem]/data-table-filters:hidden",
  },
  panel: { all: "max-md:hidden", one: "md:hidden" },
};

type DrawerParts = typeof import("./drawer.js");
const drawer: LateParts<DrawerParts> = { load: () => import("./drawer.js") };

interface FiltersDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  closeLabel: string;
  trigger: ReactElement<ButtonProps & RefAttributes<HTMLButtonElement>>;
  groups: () => ReactNode;
  actions: (DrawerClose: DrawerParts["DrawerClose"]) => ReactNode;
}

/** The button for all filters. Its drawer weighs more than they do, and comes after a page that shows the button. */
function FiltersDrawer({
  open,
  onOpenChange,
  title,
  closeLabel,
  trigger,
  groups,
  actions,
}: FiltersDrawerProps) {
  const { parts, ref, standIn } = useLateParts(drawer);
  if (!parts) return cloneElement(trigger, { ...standIn, "aria-haspopup": "dialog" });
  const { Drawer, DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } = parts;
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <parts.DrawerTrigger ref={ref} render={trigger} />
      <DrawerContent closeLabel={closeLabel}>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
        </DrawerHeader>
        <div data-slot="data-table-filters-panel" className="flex flex-col gap-5">
          {groups()}
        </div>
        <DrawerFooter>{actions(DrawerClose)}</DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

const Filters = forwardRef(function DataTableFilters<Row>(
  {
    table,
    columns,
    layout = "buttons",
    collapse = "auto",
    counts = "matching",
    loadOptions,
    applyOn = "change",
    size = "md",
    disabled = false,
    label,
    labels,
    locale,
    ...props
  }: DataTableFiltersProps<Row>,
  ref: ForwardedRef<HTMLElement>,
) {
  const look = useLook({ labels, locale, size, disabled });
  const { words } = look;
  const { note, region } = useMatching(table, look);
  const source = useSource(table, applyOn, note);
  const loaderOf = useKeptLoaders(loadOptions);
  const [open, setOpen] = useState(false);

  const known = fieldsOf(table);
  const fields = columns
    ? columns.flatMap((id) => known.find((field) => field.id === id) ?? [])
    : known;
  const { filters } = table.state;
  const isOn = ({ id }: QueryField) => filters.some((filter) => filter.field === id);
  const active = fields.filter(isOn).length;
  const canClear = fields.some(({ id }) => source.read(id));
  const clearAll = () => {
    if (applyOn === "button") {
      for (const { id } of fields) source.write(id, null);
      return;
    }
    note();
    table.setFilters(filters.filter(({ field }) => !fields.some(({ id }) => id === field)));
  };
  const countsOf = (id: string): Counts =>
    typeof counts === "string" ? counts : (Object.hasOwn(counts, id) && counts[id]) || "none";
  const write = (value: number) => new Intl.NumberFormat(look.locale).format(value);

  const groups = (close: () => void) =>
    fields.map((field) => (
      <PanelGroup
        key={field.id}
        {...look}
        table={table}
        field={field}
        source={source}
        counts={countsOf(field.id)}
        loadOptions={loaderOf(field.id)}
        close={close}
        onEnter={() => {
          if (applyOn === "button") source.apply();
        }}
      />
    ));
  const clear = (
    <Button
      variant="ghost"
      size={size}
      disabled={!canClear || disabled}
      focusableWhenDisabled={!disabled}
      onClick={clearAll}
    >
      {words.clearAll}
    </Button>
  );

  const when = shownWhen[layout];
  const all = collapse !== "always" && (
    <div
      data-slot={`data-table-filters-${layout}`}
      className={cn(
        layout === "panel" ? "flex flex-col gap-5" : "flex flex-wrap items-center gap-2",
        collapse === "auto" && when.all,
      )}
    >
      {layout === "panel" ? (
        <>
          {groups(() => {})}
          <div data-slot="data-table-filters-footer" className="flex flex-wrap gap-2">
            {applyOn === "button" && (
              <Button size={size} disabled={disabled} onClick={source.apply}>
                {words.apply}
              </Button>
            )}
            {clear}
          </div>
        </>
      ) : (
        fields.map(({ id }) => (
          <ColumnFilterButton
            key={id}
            table={table}
            column={id}
            counts={countsOf(id)}
            loadOptions={loaderOf(id)}
            applyOn={applyOn}
            size={size}
            disabled={disabled}
            labels={labels}
            locale={locale}
          />
        ))
      )}
    </div>
  );

  const one = collapse !== "never" && (
    <FiltersDrawer
      open={open}
      onOpenChange={(next) => {
        source.forget();
        setOpen(next);
      }}
      title={words.filters}
      closeLabel={words.close}
      trigger={
        <Button
          variant="outline"
          size={size}
          disabled={disabled}
          data-slot="data-table-filters-open"
          className={cn(
            "self-start font-normal",
            active > 0 && isOnClasses,
            collapse === "auto" && when.one,
          )}
        >
          <ListFilterIcon aria-hidden="true" />
          {words.filters}
          {active > 0 && (
            <Badge className="-me-1.5 tabular-nums" suppressHydrationWarning>
              {write(active)}
            </Badge>
          )}
        </Button>
      }
      groups={() => groups(() => setOpen(false))}
      actions={(DrawerClose) => (
        <>
          {clear}
          {applyOn === "button" ? (
            <Button
              size={size}
              onClick={() => {
                source.apply();
                setOpen(false);
              }}
            >
              {words.apply}
            </Button>
          ) : (
            <DrawerClose render={<Button size={size} />}>
              {words.show(table.rowCount === undefined ? undefined : write(table.rowCount))}
            </DrawerClose>
          )}
        </>
      )}
    />
  );

  return usePart(
    "div",
    "data-table-filters",
    cn(
      "relative flex w-full min-w-0 flex-col",
      layout === "buttons" && "@container/data-table-filters",
    ),
    {
      ...props,
      children: (
        <>
          {all}
          {one}
          {region}
        </>
      ),
    },
    ref,
    {
      role: "group",
      "aria-label": label ?? words.filters,
      "data-layout": layout,
      "data-size": size,
    },
  );
});

/**
 * Filters for the columns of a `useDataTable`: a row of buttons, or a panel beside the rows. Where there
 * is little room it is one button with a drawer.
 */
export const DataTableFilters = Filters as unknown as <Row>(
  props: DataTableFiltersProps<Row> & RefAttributes<HTMLElement>,
) => ReactElement;

// ---- What is on.

export interface ActiveFiltersLabels extends Pick<TagGroupLabels, "remove" | "removed"> {
  /** Takes all filters away. Default "Clear all". */
  clearAll: string;
  /** Said aloud after a change: "Rows that match: 12". */
  matching: (count: string) => string;
}

export interface ActiveFiltersOwnProps<Row> {
  /** What `useDataTable` gives. */
  table: DataTableModel<Row>;
  /** The height of the chips: 20, 24 or 28px. Default `"md"`. */
  size?: Size | undefined;
  /** Names the list for screen readers. Default "Active filters". */
  label?: string | undefined;
  /** The words of the buttons, for another language. */
  labels?: Partial<ActiveFiltersLabels> | undefined;
  /** The words of the sentences, such as "is" and "is between". */
  words?: QueryWords | undefined;
  /** For numbers and days. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

export type ActiveFiltersProps<Row> = ActiveFiltersOwnProps<Row> &
  Omit<PartProps<"div">, keyof ActiveFiltersOwnProps<Row> | "children">;

/** The first button that opens a filter, in the smallest box around both. */
function filterButtonNear(element: Element): HTMLElement | undefined {
  const selector = "[data-slot=column-filter-button],[data-slot=data-table-filters-open]";
  for (let box = element.parentElement; box; box = box.parentElement) {
    const found = [...box.querySelectorAll<HTMLElement>(selector)].find(isFocusable);
    if (found) return found;
  }
}

const Active = forwardRef(function ActiveFilters<Row>(
  {
    table,
    size = "md",
    label = "Active filters",
    labels,
    words,
    locale: localeProp,
    ...props
  }: ActiveFiltersProps<Row>,
  ref: ForwardedRef<HTMLElement>,
) {
  const { clearAll, matching, ...own } = {
    clearAll: defaultLabels.clearAll,
    matching: defaultLabels.matching,
    ...labels,
  };
  const look = useLook({ labels: { matching }, locale: localeProp });
  const { note, region } = useMatching(table, look);
  const root = useRef<HTMLElement>(null);
  const { filters } = table.state;
  const fields = fieldsOf(table);

  /** Whether the last chip went by a press here. */
  const isEmptied = useRef(false);
  useEffect(() => {
    if (!isEmptied.current || filters.length > 0) return;
    isEmptied.current = false;
    if (root.current) filterButtonNear(root.current)?.focus();
  }, [filters]);
  const keep = (next: typeof filters) => {
    note();
    isEmptied.current = next.length === 0;
    table.setFilters(next);
  };

  return usePart(
    "div",
    "active-filters",
    cn(
      "relative flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5",
      filters.length === 0 && "sr-only",
    ),
    {
      ...props,
      children: (
        <>
          {filters.length > 0 && (
            <>
              <TagGroup label={label} size={size} labels={own}>
                {filters.map((filter, at) => (
                  <Tag
                    // Two may have the same id when they come from an address.
                    key={`${filter.id} ${filters.slice(0, at).filter(({ id }) => id === filter.id).length}`}
                    onRemove={() => keep(filters.filter((_, other) => other !== at))}
                    suppressHydrationWarning
                  >
                    {queryToText(filter, fields, { locale: look.locale, words })}
                  </Tag>
                ))}
              </TagGroup>
              {filters.length > 1 && (
                <Button
                  variant="link"
                  size="sm"
                  className="h-6 px-1"
                  data-slot="active-filters-clear"
                  onClick={() => keep([])}
                >
                  {clearAll}
                </Button>
              )}
            </>
          )}
          {region}
        </>
      ),
    },
    useMergedRefs(root, ref),
    { "data-size": size },
  );
});

/**
 * Every filter of a `useDataTable` as a chip that can be taken away, also one on a hidden column. While
 * there is none, it takes no room.
 */
export const ActiveFilters = Active as unknown as <Row>(
  props: ActiveFiltersProps<Row> & RefAttributes<HTMLElement>,
) => ReactElement;

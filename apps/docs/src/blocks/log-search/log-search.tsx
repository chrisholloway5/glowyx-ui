"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  addressField,
  Button,
  Checkbox,
  CopyButton,
  Input,
  Label,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
  type TimeWindow,
  Toggle,
  useAddressState,
  useAnnounce,
  useStableCallback,
} from "glowyx-ui";
import {
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  answerOf,
  countsOf,
  entriesIn,
  LateError,
  type LogCount,
  type LogSearchRequest,
  type LogSearchResult,
  resultOf,
} from "./log-search-answer";
import {
  fields as ourFields,
  labels as ourLabels,
  locale as ourLocale,
  saved as ourSaved,
  text,
} from "./log-search-data";
import { Bars, type Labels, Rows } from "./log-search-parts";
import {
  fitsLogQuery,
  type LogSearchEntry,
  parseLogQuery,
  valuesOf,
  withoutTerm,
  withTerm,
} from "./log-search-query";
import { countSample, searchSample } from "./log-search-sample";
import type TimeControl from "./log-search-window";

export interface LogSearchField {
  id: string;
  label: string;
  /** The common ones, and how many entries have each, where you know it. */
  values?: readonly { value: string; count?: number | undefined }[] | undefined;
}

export interface LogSearchProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** Asks your server. Default: sample entries. */
  search?: ((request: LogSearchRequest) => Promise<LogSearchResult>) | undefined;
  /** How many entries, and errors among them, each stretch of the time has. Without it there are no bars. */
  counts?:
    | ((request: Omit<LogSearchRequest, "cursor">) => Promise<readonly LogCount[]>)
    | undefined;
  /** What entries can be narrowed by. */
  fields?: readonly LogSearchField[] | undefined;
  /** New entries as they come. Returns how to stop. Without it there is no Live. */
  subscribe?: ((onEntry: (entry: LogSearchEntry) => void) => () => void) | undefined;
  saved?: readonly { label: string; query: string }[] | undefined;
  /** Stands before the names `q`, `last`, `from` and `to` in the address. Default `"log-"`. */
  prefix?: string | undefined;
  /** The query of the page's address as your server has it: the page's `searchParams`. */
  address?: AddressSearch | undefined;
  /** Writes the address in place of `window.history`, for a router that keeps a state of its own. */
  navigate?: ((search: string, history: "replace" | "push") => void) | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  now?: Date | number | undefined;
  locale?: string | undefined;
  timeZone?: string | undefined;
}

const none: readonly LogSearchField[] = [];
const HOUR = 3600;
const DAY = 86_400_000;
/** A hundred years, in seconds. */
const LONGEST = 3_155_760_000;
/** The last moment that a date can have. */
const LAST = 8.64e15;
const address = {
  q: addressField.text(),
  last: addressField.integer(HOUR, { min: 1, max: LONGEST }),
  from: addressField.integer(0, { min: 0, max: LAST }),
  to: addressField.integer(0, { min: 0, max: LAST }),
};
/** The most lines that live entries fill. */
const MOST = 200;
/** Live entries that come together are drawn together. */
const DRAW_EVERY = 250;
/** A screen reader hears the number of new entries at most this often. */
const SAY_EVERY = 10_000;
/** While it is live, the bars are counted again so long after the last time. */
const COUNT_EVERY = 30_000;

/** The moments of a window, at the time it is asked. */
const momentsOf = (window: TimeWindow) =>
  "last" in window ? { from: Date.now() - window.last * 1000, to: Date.now() } : window;

/** A search that was asked for, and what has come of it. */
interface Ran {
  /** Which words and which time. The same ones asked again keep what they found until there is news. */
  of: string;
  query: string;
  window: { from: number; to: number };
  status: "searching" | "done" | "failed" | "late";
  entries: readonly LogSearchEntry[];
  total?: number | undefined;
  cursor?: string | undefined;
  more: boolean;
  loading: boolean;
  moreFailed?: "failed" | "late" | undefined;
}

/** What came live since the search. */
interface Stream {
  shown: readonly LogSearchEntry[];
  /** New ones, while somebody reads, and how many: only the newest are kept. */
  waiting: readonly LogSearchEntry[];
  held: number;
  /** So many came that what was found before them would be cut off from them. */
  isCut: boolean;
}

const quiet: Stream = { shown: [], waiting: [], held: 0, isCut: false };

/** Puts new ones on top: `count` of them, of which only the newest may be left. */
const onTop = (stream: Stream, fresh: readonly LogSearchEntry[], count = fresh.length): Stream => {
  const shown = [...fresh, ...stream.shown];
  const isCut = stream.isCut || shown.length > MOST || count > fresh.length;
  return { ...stream, shown: shown.slice(0, MOST), isCut };
};

/** Without those that were there when a search was asked: what it finds has them, in their order. */
const since = (before: Stream, now: Stream): Stream => {
  const had = new Set([...before.shown, ...before.waiting].map(({ id }) => id));
  const waiting = now.waiting.filter(({ id }) => !had.has(id));
  return {
    shown: now.shown.filter(({ id }) => !had.has(id)),
    waiting,
    held: waiting.length === 0 ? 0 : Math.max(waiting.length, now.held - before.held),
    isCut: false,
  };
};

const failureOf = (error: unknown) => (error instanceof LateError ? "late" : "failed");

/** Searches entries by time and words: bars over time, what to narrow by, and each entry in full. */
export function LogSearch({
  title = text.title,
  description = text.description,
  search: ownSearch,
  counts: ownCounts,
  fields: ownFields,
  subscribe,
  saved: ownSaved,
  prefix = "log-",
  address: givenAddress,
  navigate,
  labels: given,
  now,
  locale = ourLocale,
  timeZone,
  headingLevel,
  ...props
}: LogSearchProps) {
  // A page with a search of its own gets no sample beside it: neither its bars nor its values.
  const search = ownSearch ?? searchSample;
  const counts = ownCounts ?? (ownSearch ? undefined : countSample);
  const fields: readonly LogSearchField[] = ownFields ?? (ownSearch ? none : ourFields);
  const saved = ownSaved ?? (ownSearch ? [] : ourSaved);
  const labels = useMemo<Labels>(() => ({ ...ourLabels, ...given }), [given]);
  const [{ q, last, from, to }, setAddress] = useAddressState(address, {
    prefix,
    history: "push",
    initial: givenAddress,
    navigate,
  });
  const window: TimeWindow = from > 0 && to > from ? { from, to } : { last };
  const [line, setLine] = useState(q);
  // Back, and a link, change what was searched for: the line says that again.
  const [seen, setSeen] = useState(q);
  if (seen !== q) {
    setSeen(q);
    setLine(q);
  }
  const [again, setAgain] = useState(0);
  const [ran, setRan] = useState<Ran>();
  const [open, setOpen] = useState<readonly string[]>([]);
  const [wantsLive, setLive] = useState(false);
  const [isLiveBroken, setLiveBroken] = useState(false);
  const [keys, setKeys] = useState(false);
  const ids = { line: useId(), hint: useId() };
  const status = useRef<HTMLParagraphElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const rowsBox = useRef<HTMLDivElement>(null);
  const timeBox = useRef<HTMLDivElement>(null);
  const asked = useRef<AbortController>(null);
  const toRow = useRef<number>(null);

  // A time that stands still is not live, however it came there: by a bar, by Back or by what was typed.
  const isLive = wantsLive && subscribe !== undefined && "last" in window;
  if (wantsLive && !("last" in window)) setLive(false);

  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const moment = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "medium", timeZone }),
    [locale, timeZone],
  );
  // From a day on, a time by itself could be any day's.
  const isLong = ran !== undefined && ran.window.to - ran.window.from >= DAY;
  const clock = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        ...(isLong && { month: "short", day: "numeric" }),
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        timeZone,
      }),
    [locale, timeZone, isLong],
  );
  const nameOf = useCallback(
    (id: string) =>
      fields.find((field) => field.id === id)?.label ??
      (id === "level" ? labels.level : id === "source" ? labels.source : id),
    [fields, labels],
  );

  // ---- Live. While somebody reads, new entries wait above.

  const [stream, setStream] = useState(quiet);
  const [isReading, setReading] = useState(false);
  const found = ran?.entries;
  const [entries, lives] = useMemo(() => {
    const isKnown = new Set(found?.map(({ id }) => id));
    const lives = stream.shown.filter(({ id }) => !isKnown.has(id));
    return [stream.isCut ? stream.shown : [...lives, ...(found ?? [])], lives.length] as const;
  }, [found, stream]);
  const opened = open.filter((id) => entries.some((entry) => entry.id === id));
  const holds = useRef(false);
  const query = useMemo(() => parseLogQuery(q), [q]);
  const { announce, region } = useAnnounce();
  const listen = useStableCallback((onEntry: (entry: LogSearchEntry) => void) =>
    subscribe?.(onEntry),
  );
  const sayCame = useStableCallback((count: number) =>
    announce(labels.came(count, number.format(count))),
  );
  /** Draws what has come, and tells how many of them were asked for. */
  const take = useStableCallback((list: readonly LogSearchEntry[]) => {
    const fresh = entriesIn([...list].reverse(), [...stream.waiting, ...entries]).filter((entry) =>
      fitsLogQuery(query, entry.text, valuesOf(entry)),
    );
    if (fresh.length === 0) return 0;
    setStream((old) =>
      holds.current
        ? {
            ...old,
            waiting: [...fresh, ...old.waiting].slice(0, MOST),
            held: old.held + fresh.length,
          }
        : onTop(old, fresh),
    );
    return fresh.length;
  });
  useEffect(() => {
    holds.current = isReading || opened.length > 0;
  });
  // Before the search, so that nothing falls between the two.
  useEffect(() => {
    if (!isLive) return;
    let isLeft = false;
    let came = 0;
    let pending: LogSearchEntry[] = [];
    let drawing: ReturnType<typeof setTimeout> | undefined;
    let saying: ReturnType<typeof setTimeout> | undefined;
    const say = () => {
      saying = undefined;
      if (came === 0) return;
      sayCame(came);
      came = 0;
      saying = setTimeout(say, SAY_EVERY);
    };
    const draw = () => {
      drawing = undefined;
      came += take(pending);
      pending = [];
      if (came > 0 && saying === undefined) say();
    };
    let stop: unknown;
    try {
      stop = listen((entry) => {
        if (isLeft) return;
        pending.push(entry);
        drawing ??= setTimeout(draw, DRAW_EVERY);
      });
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- only the stream itself can say so
      setLive(false);
      setLiveBroken(true);
    }
    return () => {
      if (drawing !== undefined) draw();
      isLeft = true;
      clearTimeout(drawing);
      clearTimeout(saying);
      if (typeof stop === "function") stop();
    };
  }, [isLive, listen, sayCame, take]);

  // ---- The search and the bars. A newer question ends the one before.

  const find = useStableCallback((request: LogSearchRequest) => search(request));
  const tally = useStableCallback((request: LogSearchRequest) => counts?.(request));
  const of = JSON.stringify([q, window]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `of` says when the words or the time change.
  useEffect(() => {
    const controller = new AbortController();
    asked.current = controller;
    const { signal } = controller;
    const moments = momentsOf(window);
    const begun: Ran = {
      of,
      query: q,
      window: moments,
      status: "searching",
      entries: [],
      more: false,
      loading: false,
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new search begins here
    setRan((old) =>
      old?.of === of
        ? { ...old, status: "searching", loading: false, moreFailed: undefined }
        : begun,
    );
    if (ran?.of !== of) {
      setOpen([]);
      setStream(quiet);
    }
    answerOf((signal) => find({ query: q, window: moments, signal }), resultOf, signal).then(
      (result) => {
        if (signal.aborted) return;
        setRan({ ...begun, ...result, status: "done" });
        setStream((old) => since(stream, old));
      },
      (error: unknown) => {
        if (!signal.aborted) setRan({ ...begun, status: failureOf(error) });
      },
    );
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `of` says when the words or the time change
  }, [of, again]);

  const [bars, setBars] = useState<{
    of: string;
    to: number;
    list: readonly LogCount[] | "failed";
  }>();
  const [beat, setBeat] = useState(0);
  const isCounted = counts !== undefined;
  // biome-ignore lint/correctness/useExhaustiveDependencies: `of` says when the words or the time change.
  useEffect(() => {
    if (!isCounted) return;
    const controller = new AbortController();
    const { signal } = controller;
    const moments = momentsOf(window);
    const done = (list: readonly LogCount[] | "failed") => {
      if (!signal.aborted) setBars({ of, to: moments.to, list });
    };
    answerOf((signal) => tally({ query: q, window: moments, signal }), countsOf, signal).then(
      done,
      () => done("failed"),
    );
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `of` says when the words or the time change
  }, [of, again, beat, isCounted]);
  useEffect(() => {
    if (!isLive || !bars) return;
    const timer = setTimeout(() => setBeat((old) => old + 1), COUNT_EVERY);
    return () => clearTimeout(timer);
  }, [isLive, bars]);
  const counted = bars?.of === of ? bars : undefined;

  const loadMore = () => {
    const controller = asked.current;
    if (!ran || !controller || ran.loading || ran.status !== "done") return;
    const { signal } = controller;
    const { query, window, cursor } = ran;
    setRan({ ...ran, loading: true, moreFailed: undefined });
    answerOf((signal) => find({ query, window, cursor, signal }), resultOf, signal).then(
      (result) => {
        if (signal.aborted) return;
        const fresh = entriesIn(result.entries, [...stream.shown, ...ran.entries]);
        // The button goes with the last part: the first new entry takes its focus.
        if (!result.more && fresh.length > 0) toRow.current = lives + ran.entries.length;
        setRan(
          (old) =>
            old && {
              ...old,
              ...result,
              total: result.total ?? old.total,
              entries: [...old.entries, ...fresh],
              loading: false,
            },
        );
      },
      (error: unknown) => {
        if (signal.aborted) return;
        setRan((old) => old && { ...old, loading: false, moreFailed: failureOf(error) });
      },
    );
  };

  const showWaiting = () => {
    setStream((old) => ({ ...onTop(old, old.waiting, old.held), waiting: [], held: 0 }));
    toRow.current = 0;
  };

  // ---- The focus.

  const rowButtons = () => [
    ...(results.current?.querySelectorAll<HTMLElement>("[data-slot=log-search-entry]") ?? []),
  ];
  useEffect(() => {
    if (toRow.current === null) return;
    (rowButtons()[toRow.current] ?? status.current)?.focus();
    toRow.current = null;
  });
  /** Where the focus was last: rows, bars and buttons go with a new search. */
  const place = useRef<"time" | "page">(null);
  useLayoutEffect(() => {
    const { activeElement, body } = document;
    if (!place.current || toRow.current !== null) return;
    if (activeElement && activeElement !== body) return;
    const button =
      place.current === "time" ? timeBox.current?.querySelector<HTMLElement>("button") : undefined;
    (button ?? status.current)?.focus();
  });

  // ---- Changes.

  const searchFor = (query: string) => {
    setLine(query);
    if (query === q) setAgain((count) => count + 1);
    else setAddress({ q: query });
  };
  const show = (next: TimeWindow) => {
    if ("last" in next) {
      setAddress({ last: Math.min(Math.round(next.last), LONGEST), from: 0, to: 0 });
      return;
    }
    const from = Math.min(Math.max(1, Math.round(next.from)), LAST - 1);
    setAddress({ from, to: Math.min(Math.max(from + 1, Math.round(next.to)), LAST), last: HOUR });
  };
  const narrow = useStableCallback((field: string, value: string, not: boolean) =>
    searchFor(withTerm(line, field, value, not)),
  );
  const toggle = useStableCallback((id: string) =>
    setOpen((old) => (old.includes(id) ? old.filter((one) => one !== id) : [...old, id])),
  );
  const wider = () => {
    status.current?.focus();
    if ("last" in window) show({ last: window.last * 4 });
    else show({ from: window.from - 3 * (window.to - window.from), to: window.to });
  };
  const retry = () => {
    status.current?.focus();
    setAgain((count) => count + 1);
  };
  /** The page's address with the moments that were searched, and whatever else stands in it. */
  const link = () => {
    const url = new URL(location.href);
    const { from, to } = isLive || !ran ? momentsOf(window) : ran.window;
    for (const name of Object.keys(address)) url.searchParams.delete(prefix + name);
    if (q) url.searchParams.set(`${prefix}q`, q);
    url.searchParams.set(`${prefix}from`, String(Math.round(from)));
    url.searchParams.set(`${prefix}to`, String(Math.round(to)));
    return url.href;
  };

  const move = (event: KeyboardEvent) => {
    if (!keys || event.ctrlKey || event.metaKey || event.altKey) return;
    const by = event.code === "KeyJ" ? 1 : event.code === "KeyK" ? -1 : 0;
    const rows = rowButtons();
    const at = rows.indexOf(event.target as HTMLElement);
    if (by === 0 || at < 0) return;
    event.preventDefault();
    rows[at + by]?.focus();
  };

  const asks = useMemo(() => parseLogQuery(line), [line]);
  const has = (field: string, value: string) =>
    asks.fields.some((one) => one.field === field && one.value === value && !one.not);
  const [Control, isBroken, reload] = useLater(() => import("./log-search-window"));

  const written = number.format(entries.length);
  const total = Math.max(entries.length, (ran?.total ?? 0) + lives);
  const outcome =
    !ran || ran.status === "searching"
      ? labels.searching
      : ran.status !== "done"
        ? labels[ran.status]
        : entries.length === 0
          ? labels.nothing
          : stream.isCut
            ? labels.newest(written)
            : !ran.more
              ? labels.found(total, number.format(total))
              : ran.total === undefined || total === entries.length
                ? labels.andMore(written)
                : labels.tooMany(written, number.format(total));

  return (
    <Section headingLevel={headingLevel} {...props}>
      <SectionHeader className="mb-6">
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notes where the focus is. */}
      <div
        className="flex min-w-0 flex-col gap-4"
        onFocus={(event: FocusEvent<HTMLElement>) => {
          place.current = timeBox.current?.contains(event.target) ? "time" : "page";
          setReading(rowsBox.current?.contains(event.target) ?? false);
        }}
        onBlur={(event: FocusEvent<HTMLElement>) => {
          // The window was left, and not what is in it.
          if (document.activeElement === event.target) return;
          if (event.currentTarget.contains(event.relatedTarget)) return;
          place.current = null;
          setReading(false);
        }}
      >
        {/* biome-ignore lint/a11y/useSemanticElements: React 18 does not know the search element. */}
        <form
          role="search"
          aria-label={labels.search}
          className="flex min-w-0 flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            searchFor(line.trim());
          }}
        >
          <div className="flex min-w-0 flex-[1_1_14rem] flex-col gap-1">
            <Label htmlFor={ids.line}>{labels.search}</Label>
            <Input
              id={ids.line}
              type="search"
              value={line}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              aria-describedby={ids.hint}
              onChange={(event) => setLine(event.target.value)}
            />
          </div>
          <Button type="submit">{labels.run}</Button>
          <p id={ids.hint} className="w-full text-muted-foreground text-xs">
            {labels.hint}
          </p>
        </form>
        <div className="flex min-w-0 flex-wrap items-center gap-2" data-slot="log-search-tools">
          <div
            ref={timeBox}
            data-slot="log-search-time"
            // The time window calls every time that ends now live. Here only Live is.
            className={cn(
              "min-w-0 max-w-full",
              !isLive && "[&_[data-slot=live-time-window-dot]]:hidden",
            )}
          >
            {Control ? (
              <Control
                value={window}
                onValueChange={show}
                max={LONGEST}
                size="sm"
                locale={locale}
                timeZone={timeZone}
                now={now}
                labels={{
                  ...labels.window,
                  live: isLive ? labels.window.live : (shown: string) => shown,
                }}
              />
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled={!isBroken}
                focusableWhenDisabled
                onClick={reload}
              >
                {isBroken ? labels.periodFailed : labels.period}
              </Button>
            )}
          </div>
          {subscribe && (
            <Toggle
              variant="outline"
              size="sm"
              pressed={isLive}
              onPressedChange={(on) => {
                setLive(on);
                setLiveBroken(false);
                if (!on) return;
                // What came between the last search and now is asked for too.
                if ("last" in window) setAgain((count) => count + 1);
                else show({ last: HOUR });
              }}
            >
              {labels.live}
            </Toggle>
          )}
          <CopyButton
            variant="outline"
            size="sm"
            value={link}
            label={labels.copy}
            copiedLabel={labels.copied}
            errorLabel={labels.copyFailed}
            showLabel
          />
          {saved.length > 0 && (
            <ul aria-label={labels.saved} className="flex min-w-0 flex-wrap gap-2">
              {saved.map(({ label, query }) => (
                <li key={label} className="min-w-0 max-w-full">
                  <Button variant="ghost" size="sm" onClick={() => searchFor(query)}>
                    {label}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {isLiveBroken && (
            <p role="alert" className="text-destructive text-sm">
              {labels.liveFailed}
            </p>
          )}
        </div>

        {/* It keeps its height, so that the entries stay where they are. */}
        <div data-slot="log-search-bars" className={cn("min-w-0", isCounted && "min-h-31")}>
          {counted?.list === "failed" ? (
            <p className="flex flex-wrap items-center gap-2 text-sm">
              {labels.countsFailed}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  status.current?.focus();
                  setBars(undefined);
                  setBeat((old) => old + 1);
                }}
              >
                {labels.retry}
              </Button>
            </p>
          ) : (
            counted && (
              <Bars
                bars={counted.list}
                to={counted.to}
                labels={labels}
                number={number}
                clock={clock}
                onChoose={show}
              />
            )
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4 @3xl:flex-row">
          <div className="flex min-w-0 flex-col gap-3 @3xl:w-44 @3xl:shrink-0">
            {fields.map((field) => (
              <fieldset key={field.id} className="min-w-0">
                <legend className="mb-1 font-medium text-sm">{field.label}</legend>
                <div className="flex min-w-0 flex-wrap gap-1 @3xl:flex-col @3xl:items-start">
                  {field.values?.map(({ value, count }) => (
                    <Toggle
                      key={value}
                      size="sm"
                      className="h-auto min-h-8 max-w-full whitespace-normal wrap-anywhere"
                      pressed={has(field.id, value)}
                      onPressedChange={(on) =>
                        searchFor(
                          on
                            ? withTerm(line, field.id, value, false)
                            : withoutTerm(line, field.id, value),
                        )
                      }
                    >
                      <bdi>{value}</bdi>
                      {count !== undefined && (
                        <span
                          className="text-muted-foreground tabular-nums"
                          suppressHydrationWarning
                        >
                          {number.format(count)}
                        </span>
                      )}
                    </Toggle>
                  ))}
                </div>
              </fieldset>
            ))}
            <label className="flex min-h-6 items-center gap-2 text-sm">
              <Checkbox checked={keys} onCheckedChange={(on) => setKeys(on === true)} />
              {labels.keys}
            </label>
          </div>

          {/* biome-ignore lint/a11y/noStaticElementInteractions: J and K move between the buttons inside. */}
          <div
            ref={results}
            data-slot="log-search-results"
            className="flex min-w-0 flex-1 flex-col gap-2"
            onKeyDown={move}
          >
            <p
              ref={status}
              data-slot="log-search-status"
              role="status"
              // Live it changes with every entry, and the number of new ones is said now and then instead.
              aria-live={isLive && ran?.status === "done" ? "off" : "polite"}
              tabIndex={-1}
              className="text-muted-foreground text-sm"
            >
              <bdi>{outcome}</bdi>
            </p>
            {region}
            {(ran?.status === "failed" || ran?.status === "late") && (
              <Button variant="outline" size="sm" className="self-start" onClick={retry}>
                {labels.retry}
              </Button>
            )}
            {ran?.status === "done" && entries.length === 0 && (
              <Button variant="outline" size="sm" className="self-start" onClick={wider}>
                {labels.wider}
              </Button>
            )}
            {stream.held > 0 && (
              <Button variant="outline" size="sm" className="self-start" onClick={showWaiting}>
                {labels.held(stream.held, number.format(stream.held))}
              </Button>
            )}
            <div ref={rowsBox} className="min-w-0 empty:hidden">
              {entries.length > 0 && (
                <Rows
                  entries={entries}
                  open={open}
                  labels={labels}
                  clock={clock}
                  moment={moment}
                  nameOf={nameOf}
                  onToggle={toggle}
                  narrow={narrow}
                />
              )}
            </div>
            {stream.isCut ? (
              <Button variant="outline" size="sm" className="self-start" onClick={retry}>
                {labels.again}
              </Button>
            ) : (
              ran?.more && (
                <Button
                  variant="outline"
                  size="sm"
                  className="self-start"
                  loading={ran.loading}
                  onClick={loadMore}
                >
                  {labels.more}
                </Button>
              )
            )}
            {ran?.moreFailed && (
              <p role="alert" className="text-destructive text-sm">
                {labels[ran.moreFailed]}
              </p>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}

type Part = typeof TimeControl;

/** What `load` brings, once the page is up; until then nothing. Then whether it failed, and once more. */
function useLater(load: () => Promise<{ default: Part }>) {
  const [part, setPart] = useState<{ Control: Part } | "broken">();
  const bring = useRef(load);
  const fetchPart = useCallback(() => {
    bring.current().then(
      (module) => setPart({ Control: module.default }),
      () => setPart("broken"),
    );
  }, []);
  useEffect(() => {
    const timer = setTimeout(fetchPart);
    return () => clearTimeout(timer);
  }, [fetchPart]);
  const again = () => {
    setPart(undefined);
    fetchPart();
  };
  return part === "broken"
    ? ([undefined, true, again] as const)
    : ([part?.Control, false, again] as const);
}

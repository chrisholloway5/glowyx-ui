"use client";

import { cn } from "cn";
import {
  addressField,
  Button,
  Checkbox,
  CopyButton,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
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
} from "glowyx-ui";
import {
  Fragment,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  fields as ourFields,
  labels as ourLabels,
  locale as ourLocale,
  saved as ourSaved,
  text,
} from "./log-search-data";
import { fitsLogQuery, parseLogQuery, withTerm } from "./log-search-query";
import {
  countSample,
  type LogCount,
  type LogSearchEntry,
  type LogSearchRequest,
  type LogSearchResult,
  searchSample,
} from "./log-search-sample";
import type TimeControl from "./log-search-window";

export interface LogSearchField {
  id: string;
  label: string;
  values?: readonly { value: string; count: number }[] | undefined;
}

export interface LogSearchProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** Asks your server. Default: sample entries. */
  search?: ((request: LogSearchRequest) => Promise<LogSearchResult>) | undefined;
  /** How many entries, and errors among them, each stretch of the time has. */
  counts?: ((request: Omit<LogSearchRequest, "cursor">) => Promise<LogCount[]>) | undefined;
  /** What entries can be narrowed by. */
  fields?: readonly LogSearchField[] | undefined;
  /** New entries as they come. Returns how to stop. Without it there is no Live. */
  subscribe?: ((onEntry: (entry: LogSearchEntry) => void) => () => void) | undefined;
  saved?: readonly { label: string; query: string }[] | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  now?: Date | number | undefined;
  locale?: string | undefined;
  timeZone?: string | undefined;
}

const HOUR = 3600;
const address = {
  q: addressField.text(),
  last: addressField.integer(HOUR),
  from: addressField.integer(0, { min: 0 }),
  to: addressField.integer(0, { min: 0 }),
};
/** The most lines that live entries fill. */
const MOST = 200;
/** A screen reader hears the number of new entries at most this often. */
const SAY_EVERY = 10_000;

/** The moments of a window, at the time it is asked. */
const momentsOf = (window: TimeWindow) =>
  "last" in window ? { from: Date.now() - window.last * 1000, to: Date.now() } : window;

/** The page's address with these parameters of the search, and whatever else stands in it. */
function linkTo(query: string, { from, to }: { from: number; to: number }) {
  const url = new URL(location.href);
  for (const name of ["log-q", "log-last", "log-from", "log-to"]) url.searchParams.delete(name);
  if (query) url.searchParams.set("log-q", query);
  url.searchParams.set("log-from", String(Math.round(from)));
  url.searchParams.set("log-to", String(Math.round(to)));
  return url.href;
}

interface Ran {
  query: string;
  window: { from: number; to: number };
  status: "searching" | "done" | "failed";
  entries: readonly LogSearchEntry[];
  total?: number | undefined;
  cursor?: string | undefined;
  more: boolean;
  loading: boolean;
  moreFailed: boolean;
}

/** Searches entries by time and words: bars over time, what to narrow by, and each entry in full. */
export function LogSearch({
  title = text.title,
  description = text.description,
  search = searchSample,
  counts = countSample,
  fields = ourFields,
  subscribe,
  saved = ourSaved,
  labels: given,
  now,
  locale = ourLocale,
  timeZone,
  headingLevel,
  ...props
}: LogSearchProps) {
  const labels = { ...ourLabels, ...given };
  const [{ q, last, from, to }, setAddress] = useAddressState(address, {
    prefix: "log-",
    history: "push",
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
  const [bars, setBars] = useState<readonly LogCount[] | "failed">();
  const [open, setOpen] = useState<readonly string[]>([]);
  const [focused, setFocused] = useState(false);
  const [live, setLive] = useState(false);
  const [waiting, setWaiting] = useState<readonly LogSearchEntry[]>([]);
  const [keys, setKeys] = useState(false);
  const ids = { line: useId(), hint: useId() };
  const status = useRef<HTMLParagraphElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const asked = useRef<AbortController>(null);
  const toRow = useRef<number>(null);
  const { announce, region } = useAnnounce();

  const number = new Intl.NumberFormat(locale);
  const clock = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone,
  });
  const moment = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone,
  });
  const nameOf = (id: string) => fields.find((field) => field.id === id)?.label ?? id;

  // ---- The search and the bars. A newer question ends the one before.
  const request = useRef({ search, counts });
  useEffect(() => {
    request.current = { search, counts };
  });
  const windowKey = JSON.stringify(window);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key says when the window changes.
  useEffect(() => {
    const controller = new AbortController();
    asked.current = controller;
    const { signal } = controller;
    const moments = momentsOf(window);
    const begun: Ran = {
      query: q,
      window: moments,
      status: "searching",
      entries: [],
      more: false,
      loading: false,
      moreFailed: false,
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new search begins here
    setRan(begun);
    setBars(undefined);
    setOpen([]);
    setWaiting([]);
    request.current.search({ query: q, window: moments, signal }).then(
      (result) => {
        if (!signal.aborted) setRan({ ...begun, ...result, status: "done" });
      },
      () => {
        if (!signal.aborted) setRan({ ...begun, status: "failed" });
      },
    );
    request.current.counts({ query: q, window: moments, signal }).then(
      (result) => {
        if (!signal.aborted) setBars(result);
      },
      () => {
        if (!signal.aborted) setBars("failed");
      },
    );
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- windowKey says when the window changes
  }, [q, windowKey, again]);

  const loadMore = () => {
    const controller = asked.current;
    if (!ran || !controller || ran.loading) return;
    const { signal } = controller;
    const shown = ran.entries.length;
    setRan({ ...ran, loading: true, moreFailed: false });
    search({ query: ran.query, window: ran.window, cursor: ran.cursor, signal }).then(
      (result) => {
        if (signal.aborted) return;
        // The button goes with the last part: the first new entry takes its focus.
        if (!result.more) toRow.current = shown;
        setRan(
          (old) =>
            old && {
              ...old,
              ...result,
              entries: [...old.entries, ...result.entries],
              loading: false,
            },
        );
      },
      () => {
        if (!signal.aborted) setRan((old) => old && { ...old, loading: false, moreFailed: true });
      },
    );
  };

  const rowButtons = () => [
    ...(results.current?.querySelectorAll<HTMLElement>("[data-slot=log-search-entry]") ?? []),
  ];
  useEffect(() => {
    if (toRow.current === null) return;
    rowButtons()[toRow.current]?.focus();
    toRow.current = null;
  });

  // ---- Live. While somebody reads, new entries wait above.
  const held = focused || open.length > 0;
  const holds = useRef(held);
  const came = useRef(0);
  const words = useRef(labels.came);
  useEffect(() => {
    holds.current = held;
    words.current = labels.came;
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: the number format and announce don't change what is listened to.
  useEffect(() => {
    if (!live || !subscribe) return;
    const query = parseLogQuery(q);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const say = () => {
      timer = undefined;
      if (came.current === 0) return;
      announce(words.current(number.format(came.current)));
      came.current = 0;
      timer = setTimeout(say, SAY_EVERY);
    };
    const stop = subscribe((entry) => {
      if (!fitsLogQuery(query, entry.text, entry.values ?? {})) return;
      came.current += 1;
      if (timer === undefined) timer = setTimeout(say, 0);
      if (holds.current) setWaiting((old) => [entry, ...old].slice(0, MOST));
      else setRan((old) => old && { ...old, entries: [entry, ...old.entries].slice(0, MOST) });
    });
    return () => {
      stop();
      clearTimeout(timer);
      came.current = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the number format and announce do not change it
  }, [live, q, subscribe]);

  const showWaiting = () => {
    setRan((old) => old && { ...old, entries: [...waiting, ...old.entries].slice(0, MOST) });
    setWaiting([]);
    toRow.current = 0;
  };

  // ---- Changes.
  const searchFor = (query: string) => {
    setLine(query);
    if (query === q) setAgain((count) => count + 1);
    else setAddress({ q: query });
  };
  const show = (next: TimeWindow) =>
    setAddress(
      "last" in next
        ? { last: next.last, from: 0, to: 0 }
        : { from: Math.round(next.from), to: Math.round(next.to), last: HOUR },
    );
  const narrow = (field: string, value: string, not: boolean) =>
    searchFor(withTerm(line, field, value, not));
  const wider = () => {
    status.current?.focus();
    if ("last" in window) show({ last: window.last * 4 });
    else show({ from: window.from - 3 * (window.to - window.from), to: window.to });
  };
  const retry = () => {
    status.current?.focus();
    setAgain((count) => count + 1);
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
  const Control = useLater(() => import("./log-search-window"));
  const entries = ran?.entries ?? [];
  const count = ran?.total ?? entries.length;

  return (
    <Section headingLevel={headingLevel} {...props}>
      <SectionHeader className="mb-6">
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <div className="flex min-w-0 flex-col gap-4">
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
          <div data-slot="log-search-time" className="min-w-0 max-w-full">
            {Control ? (
              // eslint-disable-next-line react-hooks/static-components -- loaded once, then the same
              <Control
                value={window}
                onValueChange={show}
                size="sm"
                locale={locale}
                timeZone={timeZone}
                now={now}
                labels={labels.window}
              />
            ) : (
              <Button variant="outline" size="sm" disabled focusableWhenDisabled>
                {labels.period}
              </Button>
            )}
          </div>
          {subscribe && (
            <Toggle
              variant="outline"
              size="sm"
              pressed={live}
              onPressedChange={(on) => {
                setLive(on);
                setWaiting([]);
                if (on && !("last" in window)) show({ last: HOUR });
              }}
            >
              {labels.live}
            </Toggle>
          )}
          {ran && (
            <CopyButton
              variant="outline"
              size="sm"
              value={() => linkTo(ran.query, ran.window)}
              label={labels.copy}
              copiedLabel={labels.copied}
              errorLabel={labels.copyFailed}
              showLabel
            />
          )}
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
        </div>

        <div data-slot="log-search-bars" className="min-w-0 empty:hidden">
          {bars === "failed" ? (
            <p className="flex flex-wrap items-center gap-2 text-sm">
              {labels.countsFailed}
              <Button variant="outline" size="sm" onClick={retry}>
                {labels.retry}
              </Button>
            </p>
          ) : (
            bars && (
              <Bars
                bars={bars}
                labels={labels}
                number={number}
                clock={clock}
                onChoose={(at, i) =>
                  show({ from: at, to: bars[i + 1]?.at ?? ran?.window.to ?? at + 1000 })
                }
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
                      <span className="text-muted-foreground tabular-nums" suppressHydrationWarning>
                        {number.format(count)}
                      </span>
                    </Toggle>
                  ))}
                </div>
              </fieldset>
            ))}
            <label className="flex min-h-6 items-center gap-2 text-sm">
              <Checkbox checked={keys} onCheckedChange={setKeys} />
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
              tabIndex={-1}
              className="text-muted-foreground text-sm"
            >
              {!ran || ran.status === "searching"
                ? labels.searching
                : ran.status === "failed"
                  ? labels.failed
                  : entries.length === 0
                    ? labels.nothing
                    : ran.more
                      ? labels.tooMany(number.format(entries.length), number.format(count))
                      : count === 1
                        ? labels.one
                        : labels.found(number.format(count))}
            </p>
            {region}
            {ran?.status === "failed" && (
              <Button variant="outline" size="sm" className="self-start" onClick={retry}>
                {labels.retry}
              </Button>
            )}
            {ran?.status === "done" && entries.length === 0 && (
              <Button variant="outline" size="sm" className="self-start" onClick={wider}>
                {labels.wider}
              </Button>
            )}
            {waiting.length > 0 && (
              <Button variant="outline" size="sm" className="self-start" onClick={showWaiting}>
                {labels.held(number.format(waiting.length))}
              </Button>
            )}
            {entries.length > 0 && (
              <table
                aria-label={labels.entries}
                className="w-full table-fixed border-collapse text-sm"
                onFocus={() => setFocused(true)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
                }}
              >
                <thead>
                  <tr className="border-border border-b text-start">
                    <th scope="col" className="w-24 py-1 pe-2 text-start font-medium">
                      {labels.time}
                    </th>
                    <th scope="col" className="py-1 text-start font-medium">
                      {labels.message}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => {
                    const isOpen = open.includes(entry.id);
                    const time = entry.time === undefined ? undefined : new Date(entry.time);
                    return (
                      <Fragment key={entry.id}>
                        <tr className="border-border border-b align-top">
                          <td className="py-1 pe-2 tabular-nums wrap-anywhere">
                            <bdi>{time && clock.format(time)}</bdi>
                            {entry.level && (
                              <span
                                className={cn(
                                  "block text-xs",
                                  entry.level === "error"
                                    ? "font-semibold text-destructive"
                                    : "text-muted-foreground",
                                )}
                              >
                                <bdi>{entry.level}</bdi>
                              </span>
                            )}
                          </td>
                          <td className="min-w-0 py-1">
                            <button
                              type="button"
                              data-slot="log-search-entry"
                              aria-expanded={isOpen}
                              className="block min-h-6 w-full rounded-sm text-start wrap-anywhere focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
                              onClick={() =>
                                setOpen((old) =>
                                  isOpen ? old.filter((id) => id !== entry.id) : [...old, entry.id],
                                )
                              }
                            >
                              {entry.source && (
                                <bdi className="me-2 text-muted-foreground">{entry.source}</bdi>
                              )}
                              <bdi dir="ltr">{entry.text}</bdi>
                            </button>
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="border-border border-b">
                            <td colSpan={2} className="min-w-0 py-2">
                              <Values
                                entry={entry}
                                time={time && moment.format(time)}
                                labels={labels}
                                nameOf={nameOf}
                                narrow={narrow}
                              />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            )}
            {ran?.more && (
              <Button
                variant="outline"
                size="sm"
                className="self-start"
                loading={ran.loading}
                onClick={loadMore}
              >
                {labels.more}
              </Button>
            )}
            {ran?.moreFailed && (
              <p role="alert" className="text-destructive text-sm">
                {labels.failed}
              </p>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}

/** The search line without what it asks of one value of a field. */
function withoutTerm(query: string, field: string, value: string) {
  const without = withTerm(query, field, value, false);
  return without.slice(0, without.lastIndexOf(`${field}:`)).trim();
}

/** What `load` brings, once the page is up; until then nothing. */
function useLater(load: () => Promise<{ default: typeof TimeControl }>) {
  const [part, setPart] = useState<{ Control: typeof TimeControl }>();
  const bring = useRef(load);
  useEffect(() => {
    const timer = setTimeout(() => {
      void bring.current().then((module) => setPart({ Control: module.default }));
    });
    return () => clearTimeout(timer);
  }, []);
  return part?.Control;
}

/** One entry with all it says, and a way to search for each value or without it. */
function Values({
  entry,
  time,
  labels,
  nameOf,
  narrow,
}: {
  entry: LogSearchEntry;
  time: string | undefined;
  labels: typeof ourLabels;
  nameOf: (id: string) => string;
  narrow: (field: string, value: string, not: boolean) => void;
}) {
  const values = Object.entries({
    ...(entry.level && { level: entry.level }),
    ...entry.values,
  });
  return (
    // biome-ignore lint/a11y/useSemanticElements: no form fields, so no fieldset.
    <div className="flex min-w-0 flex-col gap-2" role="group" aria-label={labels.values}>
      <DescriptionList layout="stacked">
        {time && (
          <DescriptionItem>
            <DescriptionTerm>{labels.time}</DescriptionTerm>
            <DescriptionValue>
              <bdi>{time}</bdi>
            </DescriptionValue>
          </DescriptionItem>
        )}
        {values.map(([field, value]) => (
          <DescriptionItem key={field}>
            <DescriptionTerm>{nameOf(field)}</DescriptionTerm>
            <DescriptionValue>
              <bdi className="wrap-anywhere">{value}</bdi>
              <span className="ms-2 inline-flex flex-wrap gap-1 align-middle">
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={labels.onlyOf(nameOf(field), value)}
                  onClick={() => narrow(field, value, false)}
                >
                  {labels.only}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={labels.withoutOf(nameOf(field), value)}
                  onClick={() => narrow(field, value, true)}
                >
                  {labels.without}
                </Button>
              </span>
            </DescriptionValue>
          </DescriptionItem>
        ))}
        <DescriptionItem>
          <DescriptionTerm>{labels.message}</DescriptionTerm>
          <DescriptionValue>
            <bdi dir="ltr" className="wrap-anywhere whitespace-pre-wrap">
              {entry.text}
            </bdi>
          </DescriptionValue>
        </DescriptionItem>
      </DescriptionList>
      <CopyButton
        variant="outline"
        size="sm"
        className="self-start"
        value={() => JSON.stringify(entry, null, 2)}
        label={labels.copyEntry}
        copiedLabel={labels.copied}
        errorLabel={labels.copyFailed}
        showLabel
      />
    </div>
  );
}

/** The entries over time. One stop of Tab; the arrows move, and a press narrows to that stretch. */
function Bars({
  bars,
  labels,
  number,
  clock,
  onChoose,
}: {
  bars: readonly LogCount[];
  labels: typeof ourLabels;
  number: Intl.NumberFormat;
  clock: Intl.DateTimeFormat;
  onChoose: (at: number, index: number) => void;
}) {
  const [at, setAt] = useState(0);
  const root = useRef<HTMLOListElement>(null);
  const most = Math.max(1, ...bars.map(({ count }) => count));
  const sum = (key: "count" | "errors") => bars.reduce((all, bar) => all + bar[key], 0);
  const current = Math.min(at, bars.length - 1);
  const say = ({ at, count, errors }: LogCount) =>
    labels.bar(clock.format(at), number.format(count), number.format(errors));
  const onKeyDown = (event: KeyboardEvent) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const by = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[event.key];
    const to =
      by !== undefined
        ? current + by
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? bars.length - 1
            : undefined;
    if (to === undefined) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(bars.length - 1, to));
    setAt(next);
    root.current?.querySelectorAll("button")[next]?.focus();
  };
  return (
    <figure className="flex min-w-0 flex-col gap-1">
      <figcaption className="text-muted-foreground text-sm">
        {labels.barsSummary(number.format(sum("count")), number.format(sum("errors")))}
      </figcaption>
      <ol
        ref={root}
        aria-label={labels.bars}
        className="flex h-16 min-w-0 items-end"
        onKeyDown={onKeyDown}
      >
        {bars.map((bar, i) => (
          <li key={bar.at} className="flex h-full min-w-0 flex-1 items-end">
            <button
              type="button"
              tabIndex={i === current ? 0 : -1}
              aria-label={say(bar)}
              className="flex h-full w-full min-w-0 flex-col justify-end px-px hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
              onFocus={() => setAt(i)}
              onClick={() => onChoose(bar.at, i)}
            >
              <span
                aria-hidden="true"
                className="block w-full bg-destructive forced-colors:bg-[Highlight]"
                style={{ height: `${(100 * bar.errors) / most}%` }}
              />
              <span
                aria-hidden="true"
                className="block w-full bg-primary/60 forced-colors:bg-[CanvasText]"
                style={{ height: `${(100 * (bar.count - bar.errors)) / most}%` }}
              />
            </button>
          </li>
        ))}
      </ol>
      <table className="sr-only">
        <caption>{labels.bars}</caption>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.at}>
              <td>{say(bar)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

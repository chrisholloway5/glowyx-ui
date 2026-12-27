"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  addDays,
  addressField,
  Button,
  type CalendarProps,
  ChoiceChip,
  ChoiceChips,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateTitle,
  epochOf,
  InlineMessage,
  type InstantLike,
  NativeSelect,
  type PlainDate,
  SegmentedControl,
  SegmentedControlItem,
  Skeleton,
  useAddressState,
  useInView,
  useNow,
  useSteadyPending,
  weekendOf,
} from "glowyx-ui";
import { SlidersHorizontalIcon } from "lucide-react";
import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  access as ourAccess,
  at as ourAt,
  currency as ourCurrency,
  events as ourEvents,
  kinds as ourKinds,
  labels as ourLabels,
  locale as ourLocale,
  timeZone as ourZone,
} from "./events-page-data";
import {
  byEvent,
  datesOf,
  daysOf,
  type EventChoice,
  type EventDate,
  type EventEntry,
  fits,
  pastDays,
  todayIn,
  weekendFrom,
} from "./events-page-dates";
import type { featured as ourFeatured } from "./events-page-featured";
import { EventPiece, EventsDay, type EventWords, sayDay } from "./events-page-list";
import { EventsPageNext } from "./events-page-next";
import type { EventsPageSheet, EventsPageSheetProps } from "./events-page-sheet";

const fields = {
  when: addressField.choice(["today", "weekend"], null),
  day: addressField.day(),
  free: addressField.flag(),
  kind: addressField.list([]),
  place: addressField.text(),
  need: addressField.list([]),
  by: addressField.choice(["event"], null),
  past: addressField.flag(),
};

export interface EventsPageFinderProps {
  headingLevel: number;
  events?: readonly EventEntry[] | undefined;
  featured?: typeof ourFeatured | undefined;
  kinds?: typeof ourKinds | undefined;
  access?: typeof ourAccess | undefined;
  /** `loading` has grey lines in place of the list, and `failed` says so, with a button if there is an `onRetry`. */
  state?: "ready" | "loading" | "failed" | undefined;
  onRetry?: (() => void) | undefined;
  /** How many days the list has at first, and how many the button adds. Days without an event don't count. */
  days?: number | undefined;
  /** How far ahead the calendar goes, and how far back the past, in days. */
  ahead?: number | undefined;
  back?: number | undefined;
  timeZone?: string | undefined;
  locale?: string | undefined;
  currency?: string | undefined;
  /** A moment that stands still, for a sample. */
  at?: InstantLike | null | undefined;
  /** The time on your server, so that its page has the list already. */
  now?: InstantLike | undefined;
  /** The query of the address as your server has it. */
  search?: AddressSearch | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
}

/** What is on, from today on, and the ways to jump and to narrow it down. */
export function EventsPageFinder({
  headingLevel,
  events = ourEvents,
  featured = null,
  kinds = ourKinds,
  access = ourAccess,
  state = "ready",
  onRetry,
  days: first = 7,
  ahead = 183,
  back = 92,
  timeZone: zone = ourZone,
  locale = ourLocale,
  currency = ourCurrency,
  at = ourAt,
  now: made,
  search = "",
  labels: ownLabels,
}: EventsPageFinderProps) {
  const labels = useMemo(() => ({ ...ourLabels, ...ownLabels }), [ownLabels]);
  const [{ when, day, free, kind, place, need, by, past }, setAddress] = useAddressState(fields, {
    initial: search,
  });
  const clock = useNow({ now: made ?? null });
  const now = at === null ? clock : epochOf(at);
  const [more, setMore] = useState(0);
  const [jumps, setJumps] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const Heading = `h${Math.min(headingLevel, 6)}` as "h2";
  const today = now === null ? null : todayIn(zone, now);
  const choice: EventChoice = useMemo(
    () => ({ kinds: kind, place, free, access: need }),
    [kind, place, free, need],
  );

  const all = useMemo(
    () =>
      today === null
        ? []
        : datesOf(events, {
            first: past ? addDays(today, -back) : today,
            last: past ? today : addDays(today, ahead),
            zone,
          }),
    [events, today, past, back, ahead, zone],
  );
  const found = useMemo(() => all.filter(({ event }) => fits(event, choice)), [all, choice]);

  // The list grows by some days, and the focus goes to the first new one.
  const grown = useRef(0);
  useEffect(() => {
    if (more > grown.current) {
      list.current?.querySelectorAll<HTMLElement>("[data-day]")[first * more]?.focus();
    }
    grown.current = more;
  }, [more, first]);

  // Beside a long list the calendar stays where it is, so the list comes back to its top. Only once the new
  // one is there: what goes from above it moves the page in a browser that doesn't make up for it.
  useEffect(() => {
    if (jumps > 0) list.current?.scrollIntoView({ block: "start" });
  }, [jumps]);

  if (now === null || today === null || state !== "ready") {
    return state === "failed" ? (
      <EmptyState variant="card" live>
        <EmptyStateTitle render={<Heading />}>{labels.failed}</EmptyStateTitle>
        <EmptyStateDescription>{labels.failedHint}</EmptyStateDescription>
        {onRetry && (
          <EmptyStateActions>
            <Button onClick={onRetry}>{labels.retry}</Button>
          </EmptyStateActions>
        )}
      </EmptyState>
    ) : (
      <Waiting label={labels.loading} />
    );
  }

  const words: EventWords = { labels, kinds, access, locale, currency, zone, today, now };
  const last = addDays(today, ahead);
  const span =
    when === "today"
      ? { first: today, last: today }
      : when === "weekend"
        ? weekendFrom(today, weekendOf(locale))
        : { first: day && day > today && day <= last ? day : today, last };
  const everyDay = past ? pastDays(found, now) : daysOf(found, { ...span, today, now });
  const isByEvent = by === "event" && !past;
  const pieces = isByEvent
    ? byEvent(everyDay.flatMap(({ events }) => events)).sort(
        ([one], [other]) => (one?.from ?? 0) - (other?.from ?? 0),
      )
    : [];
  const shown = when ? everyDay : everyDay.slice(0, first * (more + 1));
  const isOn = ({ event }: EventDate) => !event.cancelled;
  const counted = isByEvent
    ? pieces.filter((dates) => dates.some(isOn)).length
    : shown.flatMap(({ events }) => events).filter(isOn).length;
  const lastShown = shown[shown.length - 1]?.day;
  const isNarrow = kind.length > 0 || place !== "" || free || need.length > 0;
  const isAsked = isNarrow || when !== null || span.first > today;
  /** Somebody asked for one day, and nothing is on then. */
  const missed = when === "today" ? today : span.first > today && when === null ? span.first : null;
  const isMissed = missed !== null && shown.length > 0 && shown[0]?.day !== missed;

  const change = (next: Parameters<typeof setAddress>[0]) => {
    setAddress(next);
    setMore(0);
  };
  const goTo = (value: PlainDate | null) => {
    change({ day: value === today ? null : value, when: null });
    if ((list.current?.getBoundingClientRect().top ?? 0) < 0) setJumps(jumps + 1);
  };
  const clear = () => change({ when: null, day: null, free: false, kind: [], place: "", need: [] });

  const perDay = new Map(
    daysOf(found, { first: today, last, today, now }).map(({ day, events, still }) => [
      day,
      events.filter(({ event }) => !event.cancelled).length + still.length,
    ]),
  );
  const marks = (on: PlainDate) => {
    const count = perDay.get(on);
    return count ? { tone: "brand" as const, label: labels.events, count } : null;
  };

  const quick = [when, free ? "free" : null].filter((each) => each !== null);
  const places = [...new Set(all.map(({ event }) => event.place))].sort((one, other) =>
    one.localeCompare(other, locale),
  );
  const filters = (
    <Filters
      {...{ words, places, kind, place, need }}
      known={{
        kinds: kinds.filter(({ id }) => events.some((event) => event.kind === id)),
        access: access.filter(({ id }) => events.some((event) => event.access?.includes(id))),
      }}
      onChange={change}
    />
  );

  const calendar: DayPickerProps = {
    ...{ value: when ? null : day, onValueChange: goTo },
    ...{ min: today, max: last, today, locale, marks },
    ...{ labels: labels.days, "aria-label": labels.calendar },
  };
  const isEmpty = isByEvent ? pieces.length === 0 : shown.length === 0;
  return (
    <>
      {!past && !isAsked && (
        <EventsPageNext {...{ featured, words }} dates={all} level={headingLevel} />
      )}
      <div
        className={cn(
          "grid min-w-0 grid-cols-1 gap-x-12 gap-y-6",
          !past && "@5xl/section:grid-cols-[18rem_minmax(0,1fr)] @5xl/section:noscript:grid-cols-1",
        )}
      >
        {!past && <Beside calendar={calendar}>{filters}</Beside>}
        <div className="min-w-0">
          {past ? (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <Heading className="m-0 font-semibold text-2xl tracking-tight">
                {labels.pastTitle}
              </Heading>
              <Button variant="outline" onClick={() => change({ past: false })}>
                {labels.coming}
              </Button>
            </div>
          ) : (
            <div className="mb-6 grid min-w-0 grid-cols-1 gap-4 noscript:hidden print:hidden">
              <ChoiceChips
                multiple
                aria-label={labels.quick}
                value={quick}
                onValueChange={(next) => {
                  // Of today and the weekend, the one that was pressed last.
                  const asked = next.filter((each) => each !== "free");
                  const newest = asked.find((each) => each !== when) ?? asked[0];
                  change({
                    when: newest === "today" || newest === "weekend" ? newest : null,
                    free: next.includes("free"),
                    day: null,
                  });
                }}
              >
                <ChoiceChip value="today">{labels.today}</ChoiceChip>
                <ChoiceChip value="weekend">{labels.weekend}</ChoiceChip>
                <ChoiceChip value="free">{labels.free}</ChoiceChip>
              </ChoiceChips>
              <Days {...calendar} />
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <p
                  role="status"
                  className="m-0 text-muted-foreground text-sm"
                  suppressHydrationWarning
                >
                  {counted > 0 &&
                    (isByEvent || !lastShown
                      ? labels.countOn(counted)
                      : labels.count(counted, sayDay(lastShown, locale, today)))}
                </p>
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 @max-lg/section:grow">
                  <SegmentedControl
                    aria-label={labels.order}
                    size="sm"
                    value={by ?? "day"}
                    onValueChange={(value) => change({ by: value === "event" ? "event" : null })}
                  >
                    <SegmentedControlItem value="day">{labels.byDay}</SegmentedControlItem>
                    <SegmentedControlItem value="event">{labels.byEvent}</SegmentedControlItem>
                  </SegmentedControl>
                  <FiltersButton
                    set={kind.length + need.length + (place ? 1 : 0)}
                    count={counted}
                    onClear={isNarrow ? clear : null}
                    labels={labels}
                  >
                    {filters}
                  </FiltersButton>
                </div>
              </div>
            </div>
          )}
          {isMissed && !isByEvent && (
            <p role="status" className="m-0 mb-6 text-pretty" suppressHydrationWarning>
              {labels.nothingOn(sayDay(missed, locale, today), sayDay(shown[0]?.day ?? "", locale))}
            </p>
          )}
          <div
            ref={list}
            className="scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)]"
          >
            {isEmpty ? (
              <EmptyState variant="dashed" live={isAsked}>
                <EmptyStateTitle render={<Heading />}>
                  {past ? labels.noPast : isAsked ? labels.none : labels.noneYet}
                </EmptyStateTitle>
                {!past && (
                  <EmptyStateDescription>
                    {isAsked ? labels.noneHint : labels.noneYetHint}
                  </EmptyStateDescription>
                )}
                {isAsked && !past && (
                  <EmptyStateActions>
                    <Button variant="outline" onClick={clear}>
                      {labels.clear}
                    </Button>
                  </EmptyStateActions>
                )}
              </EmptyState>
            ) : isByEvent ? (
              <ul className="m-0 list-none p-0">
                {pieces.map((dates) => (
                  <EventPiece key={dates[0]?.event.id} dates={dates} words={words} />
                ))}
              </ul>
            ) : (
              shown.map((each) => (
                <EventsDay key={each.day} day={each} words={words} headingLevel={headingLevel} />
              ))
            )}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3 noscript:hidden print:hidden">
            {!isByEvent && shown.length < everyDay.length && (
              <Button variant="outline" onClick={() => setMore(more + 1)}>
                {labels.more}
              </Button>
            )}
            {!past && (
              <Button variant="ghost" onClick={() => change({ past: true, when: null, day: null })}>
                {labels.past}
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

/** What the calendar and the row of days are both told. */
type DayPickerProps = Pick<CalendarProps, "min" | "max" | "today" | "locale" | "marks"> & {
  value: PlainDate | null;
  onValueChange: (value: PlainDate | null) => void;
  labels: typeof ourLabels.days;
  "aria-label": string;
};

const fetchCalendar = () => import("./events-page-calendar");
const fetchDays = () => import("./events-page-days");

/** Fetches a part once its place is almost in sight, and never where the page has no room for it. */
function useWhenSeen<Part>(fetchPart: () => Promise<Part>) {
  const box = useRef<HTMLDivElement>(null);
  const isNear = useInView(box, { rootMargin: "100% 0px", once: true });
  const [part, setPart] = useState<Part | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!isNear || part) return;
    let isGone = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    fetchPart().then(
      (loaded) => {
        if (!isGone) setPart(loaded);
      },
      () => {
        // As without a network. The list is there all the same.
        if (!isGone) timer = setTimeout(() => setTries(tries + 1), 3000);
      },
    );
    return () => {
      isGone = true;
      clearTimeout(timer);
    };
  }, [isNear, part, tries, fetchPart]);
  return { box, isNear, part };
}

/** The row of days above the list, where there is no room for the calendar. */
function Days(props: DayPickerProps) {
  const { box, part } = useWhenSeen(fetchDays);
  return (
    <div ref={box} className="min-w-0 @5xl/section:hidden">
      {part ? (
        <part.DateStrip aligned={false} size="sm" {...props} />
      ) : (
        <Skeleton className="h-28" />
      )}
    </div>
  );
}

/** The calendar and the filters beside the list. Where they are hidden, nothing of them is made. */
function Beside({ calendar, children }: { calendar: DayPickerProps; children: ReactNode }) {
  const { box, isNear, part } = useWhenSeen(fetchCalendar);
  return (
    <div
      ref={box}
      className="hidden min-w-0 @5xl/section:block @5xl/section:noscript:hidden print:hidden!"
    >
      <div className="sticky top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1rem)] grid grid-cols-1 gap-6">
        {part ? <part.Calendar {...calendar} /> : <Skeleton className="h-77" />}
        {isNear && children}
      </div>
    </div>
  );
}

/** Opens the filters where there is no room beside the list. Their sheet comes with the first press. */
function FiltersButton({
  set,
  children,
  ...sheet
}: Omit<EventsPageSheetProps, "open" | "onOpenChange"> & {
  /** How many are set. */
  set: number;
}) {
  const { labels } = sheet;
  const button = useRef<HTMLButtonElement>(null);
  const [Sheet, setSheet] = useState<typeof EventsPageSheet | null>(null);
  const [isOpen, setOpen] = useState(false);
  const [isFetching, setFetching] = useState(false);
  const [isLost, setLost] = useState(false);
  const isSlow = useSteadyPending(isFetching);

  async function open() {
    if (isFetching) return;
    // Safari doesn't focus what is pressed, and the sheet gives the focus back to what had it.
    button.current?.focus();
    setLost(false);
    if (!Sheet) {
      setFetching(true);
      try {
        const loaded = await import("./events-page-sheet");
        // It is there closed for a moment, so that it slides in the first time as well.
        flushSync(() => setSheet(() => loaded.EventsPageSheet));
      } catch {
        setLost(true);
        return;
      } finally {
        setFetching(false);
      }
      // Nobody who has gone on to something else is called back.
      if (document.activeElement !== button.current) return;
    }
    setOpen(true);
  }

  return (
    <div className="flex min-w-0 flex-col items-end gap-1.5 @5xl/section:hidden">
      <Button
        ref={button}
        variant="outline"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        loading={isSlow}
        onClick={open}
      >
        <SlidersHorizontalIcon />
        {labels.filtersSet(set)}
      </Button>
      <InlineMessage tone="error" live="polite">
        {isLost && labels.filtersLost}
      </InlineMessage>
      {Sheet && (
        <Sheet {...sheet} open={isOpen} onOpenChange={setOpen}>
          {children}
        </Sheet>
      )}
    </div>
  );
}

/** Kind, place, and what somebody needs. Beside the list on a wide page, and else in a sheet. */
function Filters({
  words: { labels },
  places,
  known,
  kind,
  place,
  need,
  onChange,
}: {
  words: EventWords;
  places: readonly string[];
  known: { kinds: typeof ourKinds; access: typeof ourAccess };
  kind: readonly string[];
  place: string;
  need: readonly string[];
  onChange: (change: { kind?: string[]; place?: string; need?: string[] }) => void;
}) {
  const id = useId();
  const group = "grid min-w-0 grid-cols-1 gap-2";
  const title = "m-0 font-medium text-sm";
  const chips = (
    name: "kind" | "need",
    label: string,
    options: readonly { id: string; label: string }[],
    value: readonly string[],
  ) =>
    options.length > 0 && (
      <div className={group}>
        <p id={`${id}-${name}`} className={title}>
          {label}
        </p>
        <ChoiceChips
          multiple
          size="sm"
          aria-labelledby={`${id}-${name}`}
          value={value}
          onValueChange={(next) => onChange({ [name]: next })}
        >
          {options.map((each) => (
            <ChoiceChip key={each.id} value={each.id}>
              {each.label}
            </ChoiceChip>
          ))}
        </ChoiceChips>
      </div>
    );
  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      {known.kinds.length > 1 && chips("kind", labels.kind, known.kinds, kind)}
      {(places.length > 1 || place) && (
        <div className={group}>
          <label htmlFor={`${id}-place`} className={title}>
            {labels.place}
          </label>
          <NativeSelect
            id={`${id}-place`}
            value={place}
            onValueChange={(value) => onChange({ place: value })}
          >
            <option value="">{labels.anyPlace}</option>
            {/* One that a link asks for, and that has nothing now, can still be taken back. */}
            {(place && !places.includes(place) ? [place, ...places] : places).map((each) => (
              <option key={each}>{each}</option>
            ))}
          </NativeSelect>
        </div>
      )}
      {chips("need", labels.access, known.access, need)}
    </div>
  );
}

const lines = ["a", "b", "c", "d"];

/** As high as some days of the list, so that nothing jumps when they come. */
function Waiting({ label }: { label: string }) {
  return (
    <div role="status" className="grid grid-cols-1 gap-8">
      <span className="sr-only">{label}</span>
      {lines.map((each) => (
        <div key={each} aria-hidden="true" className="flex gap-8 border-border border-t pt-5">
          <Skeleton className="size-16 shrink-0" />
          <div className="grid grow content-start gap-3">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

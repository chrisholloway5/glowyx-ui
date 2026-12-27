"use client";

import { cn } from "cn";
import {
  addDays,
  Button,
  ChoiceChip,
  ChoiceChips,
  DateStrip,
  epochOf,
  Field,
  FieldLabel,
  formatDate,
  formatMoney,
  formatTimeOfDay,
  fromMinor,
  InlineMessage,
  localTimeZone,
  NativeSelect,
  type PlainDate,
  QuantityStepper,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  TimeSlots,
  timeZoneOffset,
  toMinor,
  toWallTime,
  useHydrated,
  useMediaQuery,
  useNow,
  type WeeklyHours,
} from "glowyx-ui";
import { useEffect, useId, useRef, useState } from "react";
import {
  at as ourAt,
  currency as ourCurrency,
  deposit as ourDeposit,
  hours as ourHours,
  labels as ourLabels,
  locale as ourLocale,
  phone as ourPhone,
  times as ourTimes,
} from "./table-booking-data";
import { nobody, RingLine, TableBookingDetails } from "./table-booking-details";
import {
  type Booking,
  type BookingKind,
  type BookingWish,
  TableBookingKept,
} from "./table-booking-kept";
import { useOpenRequests } from "./table-booking-open";
import {
  type BookingTime,
  dayOf,
  type FindTimes,
  firstDay,
  hoursOn,
  startsOn,
  timesNear,
  timesOn,
  useBookingTimes,
} from "./table-booking-times";

/**
 * What your server says to a request. Nothing, or `"asked"`, keeps it a request; only `"confirmed"` calls the table
 * booked. `"gone"` is a table that somebody else has by now, and a sentence says why it doesn't work.
 */
export type BookingAnswer =
  | string
  | undefined
  | { state: "gone" }
  | ({ state: "asked" | "confirmed" } & Pick<Booking, "code" | "until" | "payHref">);

/** The request as it is sent. */
export interface BookingRequest extends BookingWish {
  /**
   * The same for each try of one request, also after a reload: answer the second one as you did the first. In
   * another tab it is a new one.
   */
  id: string;
}

export interface TableBookingDeskProps {
  /** The tables you know of. Your server can give them with the page. */
  times?: readonly BookingTime[] | undefined;
  /** Asks your book anew for each day and number of people, in place of `times`. */
  findTimes?: FindTimes | undefined;
  /** Sends the request, and with `before` the change of one. When it throws, the guest reads that nobody knows. */
  onBook?:
    | ((wish: BookingRequest, before: Booking | null) => BookingAnswer | Promise<BookingAnswer>)
    | undefined;
  /**
   * The start of the name under which the `id` of a request without an answer is kept until the tab is closed.
   * Nothing of who asks is kept. `null` keeps nothing: after a reload the same request has a new `id` then.
   */
  keepAs?: string | null | undefined;
  /** Gives a table back. A sentence says why it doesn't work. Without it there is no button beside your own `onBook`. */
  onCancel?: ((booking: Booking) => string | undefined | Promise<string | undefined>) | undefined;
  /** A booking that is there already, such as that of the link in your message. */
  booking?: Booking | null | undefined;
  /** How many people it starts with. Default 2. */
  people?: number | undefined;
  /** The most people who choose a time themselves. Default 8. */
  most?: number | undefined;
  /** The most people who can ask here. No more than `most` leaves them to the telephone. Default 40. */
  largest?: number | undefined;
  /** How many days ahead a table can be booked. Default 14. */
  ahead?: number | undefined;
  /** The same for a large table, which is planned earlier. Default 365. */
  groupAhead?: number | undefined;
  /** How many minutes a table is theirs, unless a time has an `until` of its own. Default 120. */
  stay?: number | undefined;
  /** Up to how many hours before it can be changed and cancelled here. Default 3. */
  changeHours?: number | undefined;
  /** Whether people can wait for a table on a full day. Default `true`. */
  withWaitingList?: boolean | undefined;
  deposit?: typeof ourDeposit | undefined;
  hours?: WeeklyHours | undefined;
  /** Stands still at this moment. `null` goes by the clock. */
  at?: string | null | undefined;
  phone?: typeof ourPhone | undefined;
  /** The name in the calendar of the guest. */
  house?: string | undefined;
  currency?: string | undefined;
  locale?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  headingLevel?: 1 | 2 | 3 | 4 | undefined;
}

const signOf = ({ code, state, day, start, people }: Booking) =>
  [code, state, day, start, people].join(" ");

const question = "m-0 font-medium text-sm outline-none";
/** The number of people needs no tick: the fill says it, and there is no room for one. */
const chip = "[--glowyx-choice-chips-shift:0rem]! *:data-[slot=choice-chip-tick]:hidden";

/** People, day and time at once, then who it is for, and what became of it. */
export function TableBookingDesk({
  times = ourTimes,
  findTimes,
  onBook,
  keepAs = "table-booking",
  onCancel,
  booking = null,
  people: firstPeople = 2,
  most = 8,
  largest = 40,
  ahead = 14,
  groupAhead = 365,
  stay = 120,
  changeHours = 3,
  withWaitingList = true,
  deposit = ourDeposit,
  hours = ourHours,
  at = ourAt,
  phone = ourPhone,
  house = "",
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 2,
}: TableBookingDeskProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const zone = hours.timeZone;
  const Heading = `h${headingLevel + 1}` as "h3";

  const [people, setPeople] = useState(booking?.people ?? firstPeople);
  const [chosenDay, setChosenDay] = useState<PlainDate | null>(null);
  const [pick, setPick] = useState<BookingTime | null>(null);
  /** What a large table or somebody who waits would like: a moment, or `""` for any time. */
  const [wished, setWished] = useState<string | null>(null);
  const [isWaiting, setWaiting] = useState(false);
  const [isOpen, setOpen] = useState(false);
  const [guest, setGuest] = useState(booking ?? nobody);
  const [kept, setKept] = useState(booking);
  const [before, setBefore] = useState<Booking | null>(null);
  /** The confirmed booking that holds until the change of it is confirmed. */
  const [held, setHeld] = useState<Booking | null>(null);
  // Your page may learn meanwhile what became of it.
  const sign = booking && signOf(booking);
  const [given, setGiven] = useState(sign);
  if (sign !== given) {
    setGiven(sign);
    setKept(booking);
    setBefore(null);
    if (booking?.code !== kept?.code || (booking?.state ?? "asked") !== "asked") setHeld(null);
  }
  /** The times that somebody else took while this page was open. */
  const [gone, setGone] = useState<readonly string[]>([]);
  const [message, setMessage] = useState<string>();
  const [quicker, setQuicker] = useState<string>();
  const [isSending, setSending] = useState(false);
  // The same day and time in another house is another table.
  const open = useOpenRequests(keepAs && [keepAs, house].filter(Boolean).join("-"));

  // The new view begins where its title is, also for somebody who doesn't see that it is new.
  const wantsFocus = useRef(false);
  const head = () => root.current?.querySelector<HTMLElement>("[data-head]");
  // biome-ignore lint/correctness/useExhaustiveDependencies: only another view moves the focus
  useEffect(() => {
    if (wantsFocus.current) head()?.focus();
    wantsFocus.current = false;
  }, [kept, before]);

  // On a phone the details come as a sheet, and beside a mouse below the times.
  const isWide = useMediaQuery("(min-width: 40rem)");
  /** The arrow keys go from time to time, and a sheet over them would end that. */
  const byArrow = useRef(false);

  const now = useNow({ now: at, paused: at !== null });
  const isHydrated = useHydrated();
  const today = now === null ? null : dayOf(now, zone);
  const isAbroad =
    isHydrated &&
    now !== null &&
    timeZoneOffset(now, zone) !== timeZoneOffset(now, localTimeZone());

  const isGroup = people > most;
  let kind: BookingKind = "table";
  if (isGroup) kind = "group";
  else if (isWaiting) kind = "waiting";
  const lastDay = today && addDays(today, isGroup ? groupAhead : ahead);
  const isInRange = (day: PlainDate) => !today || !lastDay || (day >= today && day <= lastDay);
  let day =
    now === null
      ? null
      : firstDay(hours, findTimes ? null : times, { people: firstPeople, now, days: ahead, stay });
  if (chosenDay && isInRange(chosenDay)) day = chosenDay;

  const found = useBookingTimes(times, findTimes, { people, day: isGroup ? null : day });
  const known = found.times?.map((time) =>
    gone.includes(time.start) ? { ...time, full: true } : time,
  );
  const on = (each: PlainDate) =>
    known && now !== null ? timesOn(known, { people, day: each, zone, now }) : null;
  const onDay = day && !isGroup ? on(day) : null;
  const chosen =
    pick && day && dayOf(pick.start, zone) === day
      ? onDay
        ? onDay.free.find(({ start }) => start === pick.start)
        : pick
      : undefined;
  const near =
    known && day && now !== null && onDay?.free.length === 0
      ? timesNear(known, { people, day, zone, now, clock: clockOf(pick) })
      : [];
  const starts = isGroup && day && now !== null ? startsOn(hours, day, stay, now) : [];
  // An evening is what most large tables want.
  const evening = starts.find((start) => toWallTime(start, zone).slice(11, 16) >= "19:00");
  const groupStart = starts.find((start) => start === wished) ?? evening ?? starts[0];
  const waitStart = onDay?.full.find((start) => start === wished) ?? null;

  function clockOf(time: BookingTime | null) {
    return time ? toWallTime(time.start, zone).slice(11, 16) : undefined;
  }
  const sayDay = (each: PlainDate) =>
    formatDate(each, {
      locale,
      parts: {
        weekday: "long",
        day: "numeric",
        month: "long",
        ...(today && each.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }),
      },
    });
  const sayTime = (moment: string) =>
    formatTimeOfDay(toWallTime(moment, zone).slice(11, 16), { locale });
  const tell = (one: Booking) =>
    [sayDay(one.day), one.start && sayTime(one.start), labels.person(one.people)]
      .filter(Boolean)
      .join(", ");
  const list = (texts: readonly string[]) =>
    new Intl.ListFormat(locale, { type: "conjunction" }).format(texts);
  const depositOf = (count: number, of: BookingKind) => {
    if (!deposit || count < deposit.from || of === "waiting") return null;
    const sum = fromMinor(toMinor(deposit.each, currency) * count, currency);
    const money = (amount: string) => formatMoney(amount, { currency, locale });
    return `${labels.deposit(money(sum), money(deposit.each))} ${deposit.terms}`;
  };

  /** What stands under a day, and what its name says: closed, and why, or full. */
  const stateOf = (each: PlainDate) => {
    const { spans, label } = hoursOn(hours, each);
    if (spans.length === 0) return { word: labels.closedDay, why: label };
    if (isGroup || findTimes || !isInRange(each)) return null;
    return on(each)?.free.length === 0 ? { word: labels.fullDay, why: undefined } : null;
  };
  const closedDays = [
    ...([1, 2, 3, 4, 5, 6, 0] as const)
      .filter((weekday) => !hours.week[weekday]?.length)
      // The fourth of January 1970 was a Sunday.
      .map((weekday) =>
        formatDate(`1970-01-${String(4 + weekday).padStart(2, "0")}`, {
          locale,
          parts: { weekday: "long" },
        }),
      ),
    ...(hours.overrides ?? [])
      .filter(({ date, spans }) => spans.length === 0 && today && isInRange(date))
      .map(({ date, label }) => {
        const text = formatDate(date, { locale, parts: { day: "numeric", month: "long" } });
        return label ? `${text} (${label})` : text;
      }),
  ];
  const special = day ? hoursOn(hours, day) : null;
  const time = (clock: string) => formatTimeOfDay(clock, { locale });

  const start = kind === "table" ? chosen?.start : kind === "group" ? groupStart : waitStart;
  const until =
    chosen?.until ?? (chosen && new Date(epochOf(chosen.start) + stay * 60_000).toISOString());
  const summary =
    day &&
    [`${sayDay(day)}${start ? `, ${sayTime(start)}` : ""}`, labels.person(people)].join(" · ");

  /** Another question, so what was said about the last answer is over. */
  const ask = () => {
    setOpen(false);
    setWaiting(false);
    setMessage(undefined);
    setQuicker(undefined);
  };
  const goTo = (view: { kept: Booking | null; before: Booking | null }) => {
    wantsFocus.current = true;
    setKept(view.kept);
    setBefore(view.before);
    ask();
    setPick(null);
  };

  const send = async () => {
    if (!day || (kind === "table" && !chosen)) return;
    const wish: BookingWish = {
      kind,
      people,
      day,
      start: start ?? null,
      name: guest.name.trim(),
      phone: guest.phone.trim(),
      wishes: guest.wishes.trim(),
    };
    const what = JSON.stringify([kind, people, day, start, before && signOf(before)]);
    const request = { ...wish, id: open.begin(what) };
    setSending(true);
    setMessage(undefined);
    const slow = setTimeout(() => setMessage(labels.slow), 10_000);
    try {
      const answer = await onBook?.(request, before);
      open.end(what);
      if (typeof answer === "string") setMessage(answer);
      else if (answer?.state === "gone") {
        if (start) setGone([...gone, start]);
        ask();
        setQuicker(labels.quicker(start ? sayTime(start) : ""));
        found.again();
      } else {
        const holding = before?.state === "confirmed" ? before : held;
        setHeld(before && answer?.state !== "confirmed" ? holding : null);
        goTo({
          kept: {
            ...wish,
            ...(kind === "table" && until && { until }),
            ...(before?.code && { code: before.code }),
            ...answer,
          },
          before: null,
        });
      }
    } catch {
      setMessage(labels.unknown);
    }
    clearTimeout(slow);
    setSending(false);
  };

  if (kept) {
    return (
      <div ref={root}>
        <TableBookingKept
          booking={kept}
          held={held && tell(held)}
          deposit={depositOf(kept.people, kept.kind)}
          house={house}
          timeZone={zone}
          isSample={!onBook && !booking}
          onChange={() => {
            setPeople(kept.people);
            setChosenDay(kept.day);
            setWished(kept.start);
            setGuest(kept);
            goTo({ kept: null, before: kept });
          }}
          onCancel={
            onCancel || !onBook
              ? async () => {
                  try {
                    const problem = await onCancel?.(kept);
                    if (problem) return problem;
                    wantsFocus.current = true;
                    setKept({ ...kept, state: "cancelled" });
                    setHeld(null);
                  } catch {
                    return labels.notCancelled;
                  }
                }
              : undefined
          }
          onAgain={() => {
            setGuest({ ...guest, wishes: "" });
            goTo({ kept: null, before: null });
          }}
          {...{ now, changeHours, stay, phone, labels, sayDay, sayTime, Heading }}
        />
      </div>
    );
  }

  const isAsking = isOpen || (isWide && kind === "table" && chosen !== undefined);
  let sendLabel = labels.send;
  if (before) sendLabel = labels.sendChange;
  else if (kind === "group") sendLabel = labels.sendGroup;
  else if (kind === "waiting") sendLabel = labels.sendWaiting;
  const terms = depositOf(people, kind);
  const details = (inSheet: boolean) => (
    <TableBookingDetails
      guest={guest}
      onGuestChange={setGuest}
      onSend={send}
      send={sendLabel}
      isSample={!onBook}
      {...{ isSending, message, phone, labels, inSheet }}
    >
      {kind === "waiting" && onDay && (
        <Field name="time">
          <FieldLabel>{labels.wishedTime}</FieldLabel>
          <NativeSelect value={waitStart ?? ""} onValueChange={setWished}>
            <option value="">{labels.anyTime}</option>
            {onDay.full.map((each) => (
              <option key={each} value={each} suppressHydrationWarning>
                {sayTime(each)}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      {(until || terms) && (
        <p className="m-0 text-pretty text-sm">
          {[kind === "table" && until && labels.stay(sayTime(until)), terms]
            .filter(Boolean)
            .join(" ")}
        </p>
      )}
    </TableBookingDetails>
  );
  const goOn = (
    <Button size="lg" className="justify-self-start" onClick={() => setOpen(true)}>
      {labels.goOn}
    </Button>
  );

  return (
    <div ref={root} className="grid min-w-0 grid-cols-1 gap-4">
      {phone && (
        <div className="hidden noscript:block">
          <RingLine text={labels.noScript} phone={phone} />
        </div>
      )}
      <div className="grid min-w-0 grid-cols-1 gap-3 noscript:hidden @2xl/section:gap-4">
        <RingLine text={labels.ring} phone={phone} />
        {before && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-muted px-3 py-2 text-sm">
            <p data-head tabIndex={-1} className="wrap-anywhere m-0 min-w-0 flex-1 outline-none">
              {labels.changing(tell(before))}
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => goTo({ kept: before, before: null })}
            >
              {labels.keep}
            </Button>
          </div>
        )}

        <div className="grid min-w-0 grid-cols-1 gap-1.5">
          <p
            id={`${id}-people`}
            data-head={before ? undefined : ""}
            tabIndex={-1}
            className={question}
          >
            {labels.people}
          </p>
          <ChoiceChips
            aria-labelledby={`${id}-people`}
            value={isGroup ? "more" : String(people)}
            onValueChange={(value) => {
              ask();
              setPeople(value === "more" ? most + 1 : Number(value));
            }}
            size="lg"
            shape="rounded"
            variant="solid"
            className="[--glowyx-choice-chips-gap:--spacing(1)]"
          >
            {Array.from({ length: most }, (_, index) => String(index + 1)).map((count) => (
              <ChoiceChip
                key={count}
                value={count}
                className={cn(chip, "min-w-7 flex-1 justify-center px-0")}
              >
                {count}
              </ChoiceChip>
            ))}
            {largest > most && (
              <ChoiceChip value="more" className={cn(chip, "justify-center px-2")}>
                {labels.more}
              </ChoiceChip>
            )}
          </ChoiceChips>
          {isGroup && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-2">
              <QuantityStepper
                value={people}
                onValueChange={(count) => {
                  ask();
                  setPeople(count);
                }}
                min={most + 1}
                max={largest}
                size="lg"
                locale={locale}
                labels={{
                  quantity: () => labels.howMany,
                  increase: () => labels.onePerson,
                  decrease: () => labels.onePersonLess,
                  max: labels.mostPeople,
                  min: labels.leastPeople,
                  changed: (count) => labels.person(Number(count)),
                }}
              />
              <p className="m-0 min-w-48 flex-1 text-pretty text-muted-foreground text-sm">
                {labels.group}
              </p>
            </div>
          )}
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-1.5">
          {/* On a phone the month above the days says it, and the times come into the first screen. */}
          <p id={`${id}-day`} className={cn(question, "@max-2xl/section:sr-only")}>
            {labels.day}
          </p>
          <DateStrip
            aria-labelledby={`${id}-day`}
            value={day}
            onValueChange={(value) => {
              ask();
              setChosenDay(value);
            }}
            today={today ?? undefined}
            min={today ?? undefined}
            max={lastDay ?? undefined}
            days="auto"
            aligned={false}
            withCalendar={isGroup || ahead > 21}
            isDateDisabled={(each) => hoursOn(hours, each).spans.length === 0}
            getDayDescription={(each) => {
              const state = stateOf(each);
              return state ? [state.word, state.why].filter(Boolean).join(", ") : undefined;
            }}
            renderDay={(each) => stateOf(each)?.word}
            locale={locale}
            weekStartsOn={1}
            labels={labels.days}
          />
          {special?.label && special.spans.length > 0 && (
            <p suppressHydrationWarning className="m-0 text-pretty text-sm">
              {labels.otherHours(
                special.label,
                list(special.spans.map(({ start, end }) => labels.span(time(start), time(end)))),
              )}
            </p>
          )}
          {closedDays.length > 0 && (
            <p suppressHydrationWarning className="m-0 text-pretty text-muted-foreground text-xs/5">
              {labels.closedDays(closedDays.join(", "))}
            </p>
          )}
        </div>

        {isGroup ? (
          <div className="grid min-w-0 grid-cols-1 gap-4">
            {starts.length > 0 ? (
              <Field name="time">
                <FieldLabel>{labels.wishedTime}</FieldLabel>
                <NativeSelect value={groupStart ?? ""} onValueChange={setWished}>
                  {starts.map((each) => (
                    <option key={each} value={each} suppressHydrationWarning>
                      {sayTime(each)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            ) : (
              <p className="m-0 text-sm">{labels.noHours}</p>
            )}
            {starts.length > 0 && !isAsking && goOn}
          </div>
        ) : (
          <div
            className="grid min-w-0 grid-cols-1 gap-2"
            onKeyDownCapture={({ key }) => {
              byArrow.current = key.startsWith("Arrow");
            }}
            onPointerDownCapture={() => {
              byArrow.current = false;
            }}
          >
            <div>
              <p id={`${id}-time`} className={question}>
                {labels.time}
              </p>
              <InlineMessage tone="warning" toneLabel={null} live="polite">
                {quicker}
              </InlineMessage>
            </div>
            {day && (
              <TimeSlots
                aria-labelledby={`${id}-time`}
                date={day}
                slots={
                  onDay?.free.map(({ start, note, until }) => ({
                    start,
                    note:
                      [note, until && labels.until(sayTime(until))].filter(Boolean).join(", ") ||
                      undefined,
                  })) ?? null
                }
                group={(_, wall) => (wall.slice(11, 13) < "16" ? labels.lunch : labels.dinner)}
                timeZone={zone}
                locale={locale}
                size="lg"
                value={chosen?.start ?? null}
                onValueChange={(value) => {
                  const next = onDay?.free.find(({ start }) => start === value);
                  setPick(next ?? null);
                  setWaiting(false);
                  setMessage(undefined);
                  if (!next) return setOpen(false);
                  setQuicker(undefined);
                  setOpen(!byArrow.current);
                }}
                empty={labels.empty(sayDay(day), labels.person(people))}
                loadError={found.hasFailed ? labels.failed : undefined}
                onRetry={found.again}
                labels={{
                  times: labels.times,
                  count: labels.count,
                  gone: labels.gone,
                  loading: labels.loading,
                  retry: labels.retry,
                }}
              />
            )}
            {near.length > 0 && (
              // biome-ignore lint/a11y/useSemanticElements: a fieldset would take part in a form
              <div role="group" aria-labelledby={`${id}-near`} className="grid min-w-0 gap-2">
                <p id={`${id}-near`} className="m-0 text-muted-foreground text-sm">
                  {labels.near}
                </p>
                <div className="flex flex-wrap gap-2">
                  {near.map((each) => (
                    <Button
                      key={each.start}
                      variant="outline"
                      className="h-auto min-h-10 max-w-full whitespace-normal"
                      onClick={() => {
                        ask();
                        setChosenDay(dayOf(each.start, zone));
                        setPick(each);
                        setOpen(true);
                      }}
                    >
                      <span suppressHydrationWarning>
                        {sayDay(dayOf(each.start, zone))}, {sayTime(each.start)}
                      </span>
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {onDay && onDay.full.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {onDay.free.length > 0 && (
                  <p
                    suppressHydrationWarning
                    className="m-0 min-w-0 text-pretty text-muted-foreground text-sm"
                  >
                    {labels.full(list(onDay.full.map(sayTime)))}
                  </p>
                )}
                {withWaitingList && (
                  <Button
                    size="sm"
                    variant="outline"
                    aria-expanded={isWaiting && isOpen}
                    onClick={() => {
                      setPick(null);
                      setMessage(undefined);
                      setWaiting(true);
                      setOpen(true);
                    }}
                  >
                    {labels.waitingList}
                  </Button>
                )}
              </div>
            )}
            {isAbroad && (
              <p data-abroad className="m-0 text-muted-foreground text-xs/5">
                {labels.abroad}
              </p>
            )}
            {chosen && !isAsking && goOn}
          </div>
        )}

        {/* The sheet may have been closed before the answer came. */}
        <InlineMessage tone={isSending ? "warning" : "error"} toneLabel={null} live="polite">
          {isAsking ? undefined : message}
        </InlineMessage>

        {isWide && isAsking && (
          <section
            aria-labelledby={`${id}-details`}
            className="grid min-w-0 grid-cols-1 gap-4 border-border border-t pt-5"
          >
            <div className="grid gap-0.5">
              <Heading id={`${id}-details`} className="m-0 font-semibold text-base">
                {labels.details}
              </Heading>
              <p className="wrap-anywhere m-0">{summary}</p>
            </div>
            {details(false)}
          </section>
        )}
      </div>
      <ResponsiveDialog open={!isWide && isOpen} onOpenChange={(open) => !open && setOpen(false)}>
        <ResponsiveDialogContent closeLabel={labels.close}>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{labels.details}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>{summary}</ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          {details(true)}
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}

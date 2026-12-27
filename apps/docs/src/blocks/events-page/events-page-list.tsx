import { cn } from "cn";
import {
  addDays,
  Badge,
  buttonVariants,
  type DateParts,
  formatDate,
  formatMoney,
  formatTimeOfDay,
  Link,
  type PlainDate,
  timeZoneLabel,
} from "glowyx-ui";
import { CircleSlashIcon, MoveRightIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type {
  access as ourAccess,
  kinds as ourKinds,
  labels as ourLabels,
} from "./events-page-data";
import type { EventDate, EventDay } from "./events-page-dates";

/** What every line of the list has to know. */
export interface EventWords {
  labels: typeof ourLabels;
  kinds: typeof ourKinds;
  access: typeof ourAccess;
  locale: string;
  currency: string;
  zone: string;
  today: PlainDate;
  now: number;
}

/** "Friday 12 March", with its year where that isn't this one. */
export const sayDay = (day: PlainDate, locale: string, today = day) =>
  formatDate(day, {
    locale,
    parts: {
      weekday: "long",
      day: "numeric",
      month: "long",
      ...(today.slice(0, 4) !== day.slice(0, 4) && { year: "numeric" }),
    },
  });

/** "19:30 to 21:45", "All day", or until when something goes on that has begun. */
export function sayTime(date: EventDate, { labels, locale, zone, now }: EventWords): string {
  const { start, end, day, lastDay, from, to, event } = date;
  const isWhole = !start.includes("T");
  const isLong = lastDay > day;
  const clock = (value: string) => formatTimeOfDay(value.slice(11, 16), { locale });
  let ends: string | null = null;
  if (isLong) ends = sayDay(lastDay, locale);
  else if (end?.includes("T")) ends = clock(end);
  const isRunning = from <= now && now < to && !event.cancelled;
  let text: string;
  if (isRunning) text = labels.running(ends);
  else if (isWhole) text = ends ? labels.until(ends) : labels.allDay;
  else if (isLong && ends) text = `${clock(start)}, ${labels.until(ends)}`;
  else text = ends ? labels.time(clock(start), ends) : clock(start);
  return event.online ? `${text}, ${timeZoneLabel(from, zone, locale, "generic")}` : text;
}

/** The day and the time by the calendar, for where no heading has the day: half past midnight is the next day's. */
export function sayWhen(date: EventDate, words: EventWords): string {
  const { labels, locale, today, now } = words;
  const { start, day, lastDay, from, to, event } = date;
  const time = sayTime(date, words);
  if (from <= now && now < to && !event.cancelled) return time;
  if (!start.includes("T") && lastDay > day) {
    return labels.time(sayDay(day, locale, today), sayDay(lastDay, locale, today));
  }
  return `${sayDay(start.slice(0, 10), locale, today)}, ${time}`;
}

export function sayPrice(
  { price, priceFrom }: EventDate["event"],
  { labels, locale, currency }: EventWords,
): string | null {
  const money = (amount: number) => formatMoney(amount, { currency, locale, trimZeros: true });
  if (price === 0) return labels.freePrice;
  if (price !== undefined) return money(price);
  return priceFrom === undefined ? null : labels.priceFrom(money(priceFrom));
}

/** Its place, its kind and what somebody can count on. The word stands beside each colour. */
export function EventFacts({ date: { event }, words }: { date: EventDate; words: EventWords }) {
  const kind = words.kinds.find(({ id }) => id === event.kind);
  return (
    <>
      <span className="wrap-anywhere min-w-0">{event.place}</span>
      {kind && (
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full forced-colors:bg-[CanvasText]!"
            style={{ backgroundColor: `var(--chart-${kind.tone})` }}
          />
          {kind.label}
        </span>
      )}
      {words.access.map(
        ({ id, label }) => event.access?.includes(id) && <span key={id}>{label}</span>,
      )}
    </>
  );
}

/** How it stands with the places, in words. */
function State({ date, words }: { date: EventDate; words: EventWords }) {
  const { labels, locale, today, now } = words;
  const { cancelled, moved, full, left, onSale, note } = date.event;
  const canCome = !cancelled && date.to > now;
  return (
    <>
      {cancelled && (
        <Badge variant="error">
          <CircleSlashIcon />
          {labels.cancelled}
        </Badge>
      )}
      {moved && !cancelled && (
        <span className="inline-flex min-w-0 items-start gap-1.5 font-medium">
          <MoveRightIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 rtl:-scale-x-100" />
          <span className="wrap-anywhere min-w-0">{moved}</span>
        </span>
      )}
      {canCome && full && <Badge variant="secondary">{labels.full}</Badge>}
      {canCome && !full && left !== undefined && (
        <Badge variant="warning">{labels.left(left)}</Badge>
      )}
      {canCome && !full && onSale && onSale > today && (
        <span suppressHydrationWarning>{labels.onSale(sayDay(onSale, locale))}</span>
      )}
      {note && <span className="wrap-anywhere min-w-0 text-muted-foreground">{note}</span>}
    </>
  );
}

/** Where somebody gets a place, or gets in line for one. */
export function BookLink({
  date,
  words,
  large = false,
}: {
  date: EventDate;
  words: EventWords;
  large?: boolean;
}) {
  const { labels, today, now } = words;
  const { title, book, waitlist, full, cancelled, onSale, online } = date.event;
  const href = full ? waitlist : book;
  if (!href || cancelled || date.to <= now || (onSale && onSale > today)) return null;
  const action = full ? labels.waitlist : online ? labels.join : labels.book;
  return (
    <a
      href={href}
      aria-label={labels.linkFor(action, title, sayWhen(date, words))}
      suppressHydrationWarning
      className={buttonVariants({
        variant: large ? "default" : "outline",
        size: large ? "lg" : "sm",
        className: "shrink-0 @max-2xl/section:min-h-11",
      })}
    >
      {action}
    </a>
  );
}

const titleClasses = "wrap-anywhere font-semibold text-base/6";

/** Its title, which leads to its page. Of the same title on nine evenings each link says which one it is. */
function EventTitle({ event, when }: { event: EventDate["event"]; when?: string }) {
  if (!event.href) return <span className={titleClasses}>{event.title}</span>;
  return (
    <Link href={event.href} variant="quiet" tone="default" className={titleClasses}>
      {event.title}
      {when && (
        <span className="sr-only" suppressHydrationWarning>
          , {when}
        </span>
      )}
    </Link>
  );
}

/** One event on one date. */
function EventRow({ date, words }: { date: EventDate; words: EventWords }) {
  const { labels, locale } = words;
  const { event, start, day } = date;
  const price = !event.cancelled && sayPrice(event, words);
  const isNight = start.includes("T") && start.slice(0, 10) > day;
  return (
    <li
      data-event={event.id}
      className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-1 border-border border-t py-4 first:border-t-0 @2xl/section:grid-cols-[8.5rem_minmax(0,1fr)_auto]"
    >
      {/* A browser writes a date or a price with words of its own, which may be newer than those of your server. */}
      <p className="m-0 font-medium text-sm/6 tabular-nums" suppressHydrationWarning>
        {sayTime(date, words)}
        {isNight && (
          <span
            className="block font-normal text-muted-foreground text-xs/5"
            suppressHydrationWarning
          >
            {labels.night(formatDate(start.slice(0, 10), { locale, parts: { weekday: "long" } }))}
          </span>
        )}
      </p>
      <div className="grid min-w-0 content-start gap-1">
        <p className="m-0">
          <EventTitle event={event} when={sayWhen(date, words)} />
        </p>
        <p className="m-0 flex flex-wrap gap-x-4 gap-y-0.5 text-muted-foreground text-sm/5">
          <EventFacts date={date} words={words} />
        </p>
        <p className="not-empty:mt-1 m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm/5 empty:hidden">
          <State date={date} words={words} />
        </p>
      </div>
      <div className="flex min-w-0 items-center justify-between gap-4 empty:hidden @2xl/section:has-[a]:-mt-1 @2xl/section:justify-end @2xl/section:self-start">
        {(price || (event.priceNote && !event.cancelled)) && (
          <p className="wrap-anywhere m-0 min-w-0 text-sm/6 @2xl/section:max-w-40 @2xl/section:text-end">
            {price && (
              <span className="font-medium tabular-nums" suppressHydrationWarning>
                {price}
              </span>
            )}
            {event.priceNote && (
              <span className="block text-muted-foreground text-xs/5">{event.priceNote}</span>
            )}
          </p>
        )}
        <BookLink date={date} words={words} />
      </div>
    </li>
  );
}

/** A day with all that is on. Its heading stays in sight as long as the day does. */
export function EventsDay({
  day: { day, events, still },
  words,
  headingLevel,
}: {
  day: EventDay;
  words: EventWords;
  headingLevel: number;
}) {
  const id = useId();
  const { labels, locale, today } = words;
  const Heading = `h${Math.min(headingLevel, 6)}` as "h2";
  const near = day === today ? labels.today : day === addDays(today, 1) ? labels.tomorrow : null;
  const part = (parts: DateParts) => formatDate(day, { locale, parts });
  const isThisYear = day.slice(0, 4) === today.slice(0, 4);
  return (
    <section
      aria-labelledby={id}
      className="grid min-w-0 grid-cols-1 gap-x-8 border-border border-t @2xl/section:grid-cols-[6.5rem_minmax(0,1fr)]"
    >
      <Heading
        id={id}
        tabIndex={-1}
        data-day={day}
        className="sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-1 m-0 flex items-center gap-3 self-start bg-(--glowyx-section-ground,var(--background)) py-2 font-normal text-sm/5 outline-none focus-visible:underline @2xl/section:block @2xl/section:py-3"
      >
        <span className="sr-only" suppressHydrationWarning>
          {[near, sayDay(day, locale, today)].filter(Boolean).join(", ")}
        </span>
        <span
          aria-hidden="true"
          className="min-w-11 font-light text-4xl tabular-nums tracking-tight @2xl/section:block @2xl/section:text-6xl"
          suppressHydrationWarning
        >
          {part({ day: "numeric" })}
        </span>
        <span aria-hidden="true" className="block @2xl/section:mt-1">
          <span className="block font-semibold" suppressHydrationWarning>
            {near ?? part({ weekday: "long" })}
          </span>
          <span className="block text-muted-foreground" suppressHydrationWarning>
            {part(
              near
                ? { weekday: "long" }
                : { month: "long", ...(!isThisYear && { year: "numeric" }) },
            )}
          </span>
        </span>
      </Heading>
      <div className="min-w-0 pb-4 @2xl/section:pt-1">
        {events.length > 0 && (
          <ul className="m-0 list-none p-0">
            {events.map((date) => (
              <EventRow key={date.key} date={date} words={words} />
            ))}
          </ul>
        )}
        {still.length > 0 && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 border-border border-t py-3 text-sm/6 first:border-t-0">
            <p className="m-0 text-muted-foreground">{labels.still}</p>
            <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-1 p-0">
              {still.map(({ key, event, lastDay }) => (
                <li key={key} data-still={event.id} className="min-w-0">
                  {event.href ? (
                    <Link href={event.href} variant="quiet" tone="default">
                      {event.title}
                    </Link>
                  ) : (
                    event.title
                  )}
                  {lastDay > day && (
                    <span
                      className="block text-muted-foreground text-xs/5"
                      suppressHydrationWarning
                    >
                      {labels.until(sayDay(lastDay, locale))}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/** How many dates of an event are named before the button. */
const NAMED = 4;

/** An event with all its dates: for somebody who knows what they want to see, and not when. */
export function EventPiece({ dates, words }: { dates: readonly EventDate[]; words: EventWords }) {
  const [isOpen, setOpen] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const { labels } = words;
  const [first] = dates;
  useEffect(() => {
    // The button is gone, and the focus goes to the first date that it has brought.
    if (isOpen) (list.current?.children[NAMED] as HTMLElement | undefined)?.focus();
  }, [isOpen]);
  if (!first) return null;
  const { event } = first;
  const price = sayPrice(event, words);
  const count = dates.filter(({ event }) => !event.cancelled).length;
  return (
    <li
      data-event={event.id}
      className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-3 border-border border-t py-5 @2xl/section:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]"
    >
      <div className="grid min-w-0 content-start gap-1">
        <p className="m-0">
          <EventTitle event={event} />
        </p>
        <p className="m-0 flex flex-wrap gap-x-4 gap-y-0.5 text-muted-foreground text-sm/5">
          <EventFacts date={first} words={words} />
          {price && (
            <span className="tabular-nums" suppressHydrationWarning>
              {price}
            </span>
          )}
          {count > 1 && <span>{labels.dates(count)}</span>}
        </p>
      </div>
      <div className="min-w-0">
        <ul ref={list} className="m-0 grid list-none gap-1 p-0">
          {(isOpen ? dates : dates.slice(0, NAMED)).map((date) => (
            <li
              key={date.key}
              tabIndex={-1}
              className="flex min-h-9 min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm/5 outline-none focus-visible:underline"
            >
              <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                <span className="tabular-nums" suppressHydrationWarning>
                  {sayWhen(date, words)}
                </span>
                <State date={date} words={words} />
              </span>
              <BookLink date={date} words={words} />
            </li>
          ))}
        </ul>
        {dates.length > NAMED && !isOpen && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={cn(
              "-ms-1 mt-1 min-h-11 cursor-(--glowyx-cursor-action,pointer) rounded-sm border-0 bg-transparent px-1 text-foreground text-sm noscript:hidden",
              "underline decoration-current/40 underline-offset-4 hover:decoration-current focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
            )}
          >
            {labels.moreDates(dates.length - NAMED)}
            <span className="sr-only">: {event.title}</span>
          </button>
        )}
      </div>
    </li>
  );
}

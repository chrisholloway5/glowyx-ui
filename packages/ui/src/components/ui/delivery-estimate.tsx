"use client";

import { cn } from "cn";
import { ChevronDownIcon, CircleOffIcon, MapPinIcon, TruckIcon } from "lucide-react";
import {
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type MoneySettings, type UseMoneyReturn, useMoney } from "../../hooks/use-money.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { cardClasses } from "../../lib/card-classes.js";
import { formatDate, formatDateRange } from "../../lib/date-format.js";
import { daysBetween, type PlainDate } from "../../lib/date-utils.js";
import {
  clockOffset,
  type DeliveryDay,
  deliveryDays,
  deliveryMoment,
} from "../../lib/delivery-estimate-time.js";
import { formatDuration } from "../../lib/duration-format.js";
import type { MoneyAmount } from "../../lib/money.js";
import { dayLabel } from "../../lib/relative-format.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form, type FormProps } from "./form.js";
import { Input } from "./input.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";
import { Price } from "./price.js";
import { Skeleton } from "./skeleton.js";

export type { DeliveryDay } from "../../lib/delivery-estimate-time.js";

/** One way to get it. */
export interface DeliveryWay {
  /** What it is called, such as "Express". One way alone needs no name. */
  title?: ReactNode | undefined;
  /** Default: a van. `null` leaves it out. */
  icon?: ReactNode | undefined;
  /** The day it arrives, or the first and the last of several. A moment is read in `timeZone`. */
  arrives?: DeliveryDay | readonly [from: DeliveryDay, to: DeliveryDay] | undefined;
  /** Words of your own in its place, such as "Ready to collect in two hours". */
  arrivesText?: string | undefined;
  /** Until when to order for that day: a Date, milliseconds or an ISO text with its zone. */
  orderBy?: InstantLike | null | undefined;
  /** What it costs. 0 is written as free. */
  price?: MoneyAmount | null | undefined;
  /** What a cart has to be worth for free delivery. */
  freeFrom?: MoneyAmount | null | undefined;
}

export interface DeliveryEstimateLabels {
  /** Default "Arrives Tuesday, 5 January". */
  arrives: (day: string) => string;
  /** A day that is today or tomorrow. Both are written already. Default "tomorrow, 5 January". */
  near: (day: string, date: string) => string;
  /**
   * What a screen reader reads for several days. Default "Tuesday, 5 January to Friday, 8 January", or
   * what DateSettingsProvider says.
   */
  range: (from: string, to: string) => string;
  /** The time that is left. Default "Order within 3 hr 12 min". */
  within: (time: string) => string;
  /** The end of it, with more than a day to go. Default "Order by Monday 14:00". */
  by: (moment: string) => string;
  /** Default "Delivery €4.90". */
  price: (price: string) => string;
  /** The same for a price of 0. Default "Free delivery". */
  free: string;
  /** Default "Free delivery from €50.00". */
  freeFrom: (amount: string) => string;
  /** Default "Deliver to 1010 Vienna". */
  place: (place: string) => string;
  /** The name of the button with the place. Begin it with the same words. Default "Deliver to 1010 Vienna, change". */
  changePlace: (place: string) => string;
  /** The button of a place that isn't known. Default "Enter your postcode to see the day". */
  ask: string;
  /** The name of what it opens. Default "Where to deliver". */
  form: string;
  /** For a day that nobody can say here. Default "The day is shown at the checkout". */
  later: string;
  /** Default "We don't deliver to 1010 Vienna". */
  notDelivered: (place: string | undefined) => string;
  /** Default "The day couldn't be worked out". */
  failed: string;
  /** Default "Try again". */
  retry: string;
  /** Default "Working out the day". */
  loading: string;
}

const defaultLabels: Omit<DeliveryEstimateLabels, "range"> = {
  arrives: (day) => `Arrives ${day}`,
  near: (day, date) => `${day}, ${date}`,
  within: (time) => `Order within ${time}`,
  by: (moment) => `Order by ${moment}`,
  price: (price) => `Delivery ${price}`,
  free: "Free delivery",
  freeFrom: (amount) => `Free delivery from ${amount}`,
  place: (place) => `Deliver to ${place}`,
  changePlace: (place) => `Deliver to ${place}, change`,
  ask: "Enter your postcode to see the day",
  form: "Where to deliver",
  later: "The day is shown at the checkout",
  notDelivered: (place) => `We don't deliver ${place === undefined ? "there" : `to ${place}`}`,
  failed: "The day couldn't be worked out",
  retry: "Try again",
  loading: "Working out the day",
};

/** What `onPlaceChange` answers: nothing when the place is taken, or why it isn't. */
// biome-ignore lint/suspicious/noConfusingVoidType: a handler that returns nothing takes the place.
export type DeliveryPlaceAnswer = void | undefined | { error?: string | undefined };

export type DeliveryPlaceHandler = (
  text: string,
  signal: AbortSignal,
) => DeliveryPlaceAnswer | Promise<DeliveryPlaceAnswer>;

export interface DeliveryEstimateOwnProps
  extends DeliveryWay,
    Pick<MoneySettings, "currency" | "locale"> {
  /** Several ways, each with its own day, in place of the props of one. Two are enough. */
  ways?: readonly DeliveryWay[] | undefined;
  /**
   * `"loading"` while your server works out the day, `"unknown"` when it needs the place for that,
   * `"not-delivered"` when there is no way to it, and `"error"`. Default `"ready"`.
   */
  status?: "ready" | "loading" | "unknown" | "not-delivered" | "error" | undefined;
  /** Adds a button to an estimate that failed. */
  onRetry?: (() => void) | undefined;
  /** Where it goes, such as "1010 Vienna". */
  place?: string | undefined;
  /**
   * Makes the place a button that asks for another. Called with what was typed. Return a promise, and
   * the form waits for it: it resolves with nothing, or with `{ error: "We don't know this postcode" }`.
   */
  onPlaceChange?: DeliveryPlaceHandler | undefined;
  /** What the button opens. Default: a DeliveryEstimateForm. */
  form?: ReactNode | undefined;
  /**
   * Called once when the time to order has passed, or the day itself has, with the number of the way in
   * `ways`. Bring new dates then: until they are here no day is claimed.
   */
  onExpire?: ((way: number) => void) | undefined;
  /**
   * The time on your server, for visitors whose clock is wrong. Only what passes from then on is measured
   * here, also when it is drawn a second time with the same one. Pass one that is new, and not that of a
   * page from a cache.
   */
  now?: InstantLike | undefined;
  /** Where the days are counted. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** A line of text, or a card with the place on top. Default `"line"`. */
  variant?: "line" | "card" | undefined;
  /** Text of 13 or 14px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<DeliveryEstimateLabels> | undefined;
  /** What stands below it, such as a Free Shipping Meter. */
  children?: ReactNode | undefined;
}

export type DeliveryEstimateProps = DeliveryEstimateOwnProps &
  Omit<PartProps<"div">, keyof DeliveryEstimateOwnProps>;

interface Shared {
  words: DeliveryEstimateLabels;
  locale: Intl.LocalesArgument;
  zone: TimeZoneId;
  money: UseMoneyReturn;
  settings: Pick<MoneySettings, "currency" | "locale">;
  isCard: boolean;
  size: "sm" | "md";
  isLoading: boolean;
  /** How far the true time is ahead of the visitor's clock. Null until that can be read. */
  offset: number | null;
  /** The time on the server, for its HTML. */
  serverNow: number | null;
  onExpire: ((way: number) => void) | undefined;
}

const SharedContext = createContext<Shared | null>(null);

interface Asking {
  submit: DeliveryPlaceHandler | undefined;
  /** What was typed the last time. */
  typed: string;
  /** The place was taken. */
  done: (text: string) => void;
}

const AskingContext = createContext<Asking | null>(null);

const isThere = (node: ReactNode) => node != null && typeof node !== "boolean" && node !== "";

const iconClasses = "flex h-lh shrink-0 items-center [&_svg]:size-(--glowyx-delivery-icon)";

interface SentenceProps {
  slot: string;
  words: (part: string) => string;
  /** The part of the sentence that matters. */
  part: string;
  /** The same for a screen reader, where it differs. */
  read?: string | undefined;
  /** The part in machine form. */
  time?: string | undefined;
  partClassName?: string | undefined;
}

/** A sentence with the part that matters set off, wherever a language puts it. */
function Sentence({ slot, words, part, read = part, time, partClassName }: SentenceProps) {
  const text = words(part);
  const at = text.indexOf(part);
  const said =
    read === part ? (
      part
    ) : (
      <>
        <span aria-hidden="true" suppressHydrationWarning>
          {part}
        </span>
        <span data-slot="delivery-estimate-read" className="sr-only" suppressHydrationWarning>
          {read}
        </span>
      </>
    );
  return (
    // `auto`: on a page from right to left "Arrives 5 January" would begin with its end.
    <span data-slot={slot} dir="auto" className="relative">
      {at < 0 ? (
        text
      ) : (
        <>
          {text.slice(0, at)}
          {time === undefined ? (
            <span
              data-slot="delivery-estimate-part"
              className={partClassName}
              suppressHydrationWarning
            >
              {said}
            </span>
          ) : (
            <time
              data-slot="delivery-estimate-part"
              dateTime={time}
              className={partClassName}
              suppressHydrationWarning
            >
              {said}
            </time>
          )}
          {text.slice(at + part.length)}
        </>
      )}
    </span>
  );
}

/** Statements in one flow, with a point between them. Not its children: React 18 asks those for a key. */
function Flow({ of }: { of: ReactNode[] }) {
  const facts = of.filter(isThere);
  return facts.map((child, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: they have no other name, and keep their order.
    <Fragment key={index}>
      {child}
      {index < facts.length - 1 && <span aria-hidden="true">{"\u00a0·"}</span>}{" "}
    </Fragment>
  ));
}

const full = { weekday: "long", day: "numeric", month: "long" } as const;
/** A long day, for the room of one that isn't known. */
const SOME_DAY = "2027-09-22";

function useWay(way: DeliveryWay, index: number, shared: Shared) {
  const { offset, serverNow, zone, locale, words, isLoading, onExpire } = shared;
  const { arrives, orderBy } = way;
  const days = arrives === undefined ? null : deliveryDays(arrives, zone);
  const last = days?.[1];
  const until = orderBy == null ? null : epochOf(orderBy);

  const clock = useNow({
    every: (now) =>
      offset === null
        ? Number.POSITIVE_INFINITY
        : deliveryMoment({ at: now + offset, orderBy: until, last, zone }).next,
  });
  const at = clock === null || offset === null ? null : clock + offset;
  /** Before the visitor's clock can be read, what the server knew. */
  const known = at ?? serverNow;
  const moment = known === null ? null : deliveryMoment({ at: known, orderBy: until, last, zone });
  const isOver = moment?.isOver ?? false;

  // Once for each day and each end, and not again when the page goes on without new ones.
  const told = useRef("");
  const promise = `${until} ${last}`;
  const expire = useStableCallback(() => onExpire?.(index));
  const isPast = isOver && at !== null && !isLoading;
  useEffect(() => {
    if (!isPast || told.current === promise) return;
    told.current = promise;
    expire();
  }, [isPast, promise, expire]);

  const inFull = (day: PlainDate) => formatDate(day, { locale, parts: full });
  let day: { seen: string; read?: string; time?: string } | null = null;
  if (days) {
    const [start, end] = days;
    if (start !== end) {
      const parts = { day: "numeric", month: "long" } as const;
      day = {
        seen: formatDateRange({ start, end }, { locale, parts }),
        read: words.range(inFull(start), inFull(end)),
      };
    } else {
      const away = moment === null ? null : daysBetween(moment.today, start);
      const isNear = moment !== null && (away === 0 || away === 1);
      const date = formatDate(start, { locale, parts: { day: "numeric", month: "long" } });
      const name = isNear && dayLabel(start, { today: moment.today, locale, standalone: false });
      day = { seen: name ? words.near(name, date) : inFull(start), time: start };
    }
  }

  /** How long there is, or the end of it. On a server only the room for it. */
  const writeEnd = () => {
    if (until === null) return null;
    if (at !== null && moment?.minutesLeft == null) {
      const wall = toWallTime(until, zone).slice(0, 16);
      const isFar = daysBetween(moment?.today ?? "", wall.slice(0, 10)) > 6;
      const date = isFar ? full : { weekday: "long" as const };
      const parts = { ...date, hour: "numeric", minute: "2-digit" } as const;
      return {
        words: words.by,
        part: formatDate(wall, { locale, parts }),
        time: new Date(until).toISOString(),
      };
    }
    const minutes = moment?.minutesLeft ?? 754;
    const write = (style: "long" | "short" | "iso") =>
      formatDuration(minutes, { unit: "minute", units: ["hour", "minute"], style, locale });
    return {
      words: words.within,
      part: write("short"),
      read: write("long"),
      time: write("iso"),
      isCalm: minutes > 60,
    };
  };
  return { day, isOver, end: isOver ? null : writeEnd(), isKnown: at !== null };
}

/** One way, as a line or as a row of a card. */
function Way({ way, index }: { way: DeliveryWay; index: number }) {
  const shared = useContext(SharedContext) as Shared;
  const { words, money, settings, isCard, size, isLoading, onExpire, locale } = shared;
  const { day, end, isOver, isKnown } = useWay(way, index, shared);
  const { title, arrivesText, price, freeFrom, icon = <TruckIcon /> } = way;

  // Without anybody to ask for new dates a placeholder would stand there for good.
  const isWaiting = isLoading || (isOver && onExpire !== undefined);
  const arrival =
    isOver && !isWaiting ? (
      // Words of the page's own were a promise too.
      <span data-slot="delivery-estimate-later">{words.later}</span>
    ) : arrivesText ? (
      <span data-slot="delivery-estimate-day" dir="auto" className="font-semibold text-foreground">
        {arrivesText}
      </span>
    ) : (
      (day || isWaiting) && (
        <Sentence
          slot="delivery-estimate-day"
          words={words.arrives}
          part={day?.seen ?? formatDate(SOME_DAY, { locale, parts: full })}
          read={day?.read}
          time={day?.time}
          partClassName="font-semibold text-foreground"
        />
      )
    );
  const shownArrival = isWaiting ? (
    <span data-slot="delivery-estimate-waiting" className="relative inline-block max-w-full">
      <span data-slot="delivery-estimate-loading" className="sr-only">
        {words.loading}
      </span>
      {/* As long as what was there, or as what will be. */}
      <span data-slot="delivery-estimate-room" className="invisible">
        {arrival}
      </span>
      <Skeleton render={<span />} className="absolute inset-x-0 inset-y-[0.2em]" />
    </span>
  ) : (
    arrival
  );
  const shownEnd = !isWaiting && end && (
    <span
      data-slot="delivery-estimate-end"
      // The server doesn't know how long there will be, but keeps the place for it.
      className={cn(!isKnown && "invisible")}
    >
      <Sentence
        slot="delivery-estimate-left"
        words={end.words}
        part={end.part}
        read={end.read}
        time={end.time}
        partClassName={cn("font-medium", end.isCalm ? "text-success" : "text-foreground")}
      />
    </span>
  );
  const isFree = price != null && Number(price) === 0;
  const cost = price != null && !isCard && (
    <span data-slot="delivery-estimate-price" suppressHydrationWarning>
      {isFree ? words.free : words.price(money.format(price))}
    </span>
  );
  const free = freeFrom != null && !isFree && (
    <span data-slot="delivery-estimate-free-from">{words.freeFrom(money.format(freeFrom))}</span>
  );
  const name = isThere(title) && <span data-slot="delivery-estimate-title">{title}</span>;
  const sign = isThere(icon) && (
    <span aria-hidden="true" data-slot="delivery-estimate-icon" className={iconClasses}>
      {icon}
    </span>
  );

  if (!isCard) {
    return (
      <>
        {sign}
        <span data-slot="delivery-estimate-text" className="min-w-0 flex-1 wrap-break-word">
          <Flow of={[name, shownArrival, shownEnd, cost, free]} />
        </span>
      </>
    );
  }
  const more = [name, shownEnd, free].filter(isThere);
  return (
    <>
      {sign}
      <div
        data-slot="delivery-estimate-text"
        // Where there is no room for both, the price goes below the day.
        className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3"
      >
        <div
          data-slot="delivery-estimate-facts"
          className="min-w-0 flex-1 basis-24 wrap-break-word"
        >
          <div data-slot="delivery-estimate-arrival">{shownArrival}</div>
          {more.length > 0 && (
            <div
              data-slot="delivery-estimate-details"
              className={size === "sm" ? "text-xs" : "text-[0.8125rem] leading-5"}
            >
              <Flow of={more} />
            </div>
          )}
        </div>
        {price != null && <Price value={price} size={size} {...settings} className="leading-5" />}
      </div>
    </>
  );
}

/**
 * When it would arrive, and until when to order for that. The time left is counted down by the minute,
 * once, and when it is over no day is claimed until you bring a new one.
 */
export const DeliveryEstimate = forwardRef<HTMLElement, DeliveryEstimateProps>(
  function DeliveryEstimate(
    {
      title,
      icon,
      arrives,
      arrivesText,
      orderBy,
      price,
      freeFrom,
      ways,
      status = "ready",
      onRetry,
      place,
      onPlaceChange,
      form,
      onExpire,
      now,
      timeZone,
      locale: givenLocale,
      currency,
      variant = "line",
      size = "md",
      labels,
      children,
      ...props
    },
    ref,
  ) {
    const dates = useDateSettings({ locale: givenLocale, timeZone, now });
    const settings = { currency, locale: givenLocale };
    const money = useMoney(settings, "DeliveryEstimate");
    const words = { ...defaultLabels, range: dates.labels.range, ...labels };
    const isCard = variant === "card";
    const isLoading = status === "loading";

    const given = now === undefined ? null : epochOf(now);
    const [offset, setOffset] = useState<number | null>(null);
    useIsomorphicLayoutEffect(() => {
      setOffset(given === null ? 0 : clockOffset(given));
    }, [given]);

    const [open, setOpen] = useState(false);
    const [typed, setTyped] = useState("");
    /** How often a new place was taken. */
    const [asked, setAsked] = useState(0);
    const submit = useStableCallback((text: string, signal: AbortSignal) =>
      onPlaceChange?.(text, signal),
    );
    const canChange = onPlaceChange !== undefined;
    const asking = useMemo(
      (): Asking => ({
        submit: canChange ? submit : undefined,
        typed,
        done(text) {
          setTyped(text);
          setOpen(false);
          setAsked((times) => times + 1);
        },
      }),
      [canChange, submit, typed],
    );

    // What a new postcode has brought is said, once it is there. What changes otherwise isn't.
    const { announce, region } = useAnnounce();
    const facts = useRef<HTMLDivElement>(null);
    const heard = useRef(0);
    useEffect(() => {
      if (heard.current === asked || isLoading) return;
      heard.current = asked;
      announce(readAloud(facts.current));
    }, [asked, isLoading, announce]);

    const own: DeliveryWay = { title, icon, arrives, arrivesText, orderBy, price, freeFrom };
    const all = ways ?? [own];
    const hasPlace = place !== undefined && place !== "";
    const isUnknown = status === "unknown";
    // A place that isn't known yet: the days there are, or the question alone.
    const canSay = all.some((way) => way.arrives !== undefined || way.arrivesText);
    const shown = status === "ready" || isLoading || (isUnknown && canSay) ? all : [];

    const row = "flex min-w-0 items-start gap-x-[0.625em]";
    const isSmall = size === "sm";
    const placeText = hasPlace ? (
      <Sentence
        slot="delivery-estimate-place-text"
        words={words.place}
        part={place}
        partClassName="font-medium text-foreground"
      />
    ) : (
      <span data-slot="delivery-estimate-place-text" className="font-medium text-foreground">
        {words.ask}
      </span>
    );
    const pin = (
      <span aria-hidden="true" data-slot="delivery-estimate-pin" className={iconClasses}>
        <MapPinIcon />
      </span>
    );
    const placeRow = onPlaceChange ? (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          data-slot="delivery-estimate-place"
          aria-label={hasPlace ? words.changePlace(place) : undefined}
          className={cn(
            row,
            "-mx-1.5 max-w-[calc(100%+0.75rem)] cursor-(--glowyx-cursor-action,pointer) self-start rounded-(--glowyx-button-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) px-1.5 py-1 text-start hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring data-popup-open:bg-muted",
          )}
        >
          {pin}
          <span data-slot="delivery-estimate-place-words" className="min-w-0 wrap-anywhere">
            {placeText}
          </span>
          <span
            aria-hidden="true"
            data-slot="delivery-estimate-chevron"
            className="flex h-lh shrink-0 items-center text-muted-foreground [&_svg]:size-4"
          >
            <ChevronDownIcon />
          </span>
        </PopoverTrigger>
        <PopoverContent align="start" aria-label={words.form}>
          <AskingContext.Provider value={asking}>
            {form ?? <DeliveryEstimateForm />}
          </AskingContext.Provider>
        </PopoverContent>
      </Popover>
    ) : hasPlace ? (
      <div data-slot="delivery-estimate-place" className={row}>
        {pin}
        <span data-slot="delivery-estimate-place-words" className="min-w-0 wrap-anywhere">
          {placeText}
        </span>
      </div>
    ) : null;

    const hasFailed = status === "error";
    const message =
      status === "not-delivered"
        ? words.notDelivered(hasPlace ? place : undefined)
        : hasFailed
          ? words.failed
          : shown.length === 0 && !onPlaceChange
            ? words.later
            : undefined;

    const shared: Shared = {
      words,
      locale: dates.locale,
      zone: dates.timeZone,
      money,
      settings,
      isCard,
      size,
      isLoading,
      offset,
      serverNow: dates.now === undefined ? null : epochOf(dates.now),
      onExpire,
    };
    const List = shown.length > 1 ? "ul" : "div";
    const Item = shown.length > 1 ? "li" : "div";
    const factsClasses = cn("m-0 flex min-w-0 list-none flex-col p-0", isCard ? "gap-3" : "gap-1");

    return usePart(
      "div",
      "delivery-estimate",
      cn(
        isCard && cardClasses,
        "relative min-w-0 text-muted-foreground",
        isSmall
          ? "text-[0.8125rem] leading-5 [--glowyx-delivery-icon:1rem]"
          : "text-sm leading-5 [--glowyx-delivery-icon:1.125rem]",
        isCard ? "gap-3 p-4" : "flex flex-col gap-1",
      ),
      {
        ...props,
        children: (
          <SharedContext.Provider value={shared}>
            {isCard && placeRow}
            {(shown.length > 0 || message !== undefined) && (
              <div
                ref={facts}
                data-slot="delivery-estimate-body"
                aria-busy={isLoading || undefined}
                className={cn(isCard && placeRow && "border-border border-t pt-3")}
              >
                {message === undefined ? (
                  <List data-slot="delivery-estimate-ways" className={factsClasses}>
                    {shown.map((way, index) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: a way has no name of its own that is always there.
                      <Item key={index} data-slot="delivery-estimate-way" className={row}>
                        <Way way={way} index={index} />
                      </Item>
                    ))}
                  </List>
                ) : (
                  <div data-slot="delivery-estimate-message" className={row}>
                    <span
                      aria-hidden="true"
                      data-slot="delivery-estimate-icon"
                      className={iconClasses}
                    >
                      {status === "not-delivered" ? <CircleOffIcon /> : <TruckIcon />}
                    </span>
                    <span
                      data-slot="delivery-estimate-text"
                      dir="auto"
                      className="min-w-0 flex-1 text-foreground wrap-break-word"
                    >
                      {message}
                    </span>
                    {hasFailed && onRetry && (
                      <Button
                        variant="link"
                        size="sm"
                        className="-my-1.5 px-1"
                        data-slot="delivery-estimate-retry"
                        onClick={onRetry}
                      >
                        {words.retry}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
            {!isCard && placeRow}
            {isThere(children) && (
              <div
                data-slot="delivery-estimate-more"
                className={cn("min-w-0", isCard && "border-border border-t pt-3")}
              >
                {children}
              </div>
            )}
            {region}
          </SharedContext.Provider>
        ),
      },
      ref,
      { "data-variant": variant, "data-size": size, "data-status": status },
    );
  },
);

/** The words of an element as a screen reader reads them: without what is hidden from it. */
function readAloud(element: Element | null): string {
  if (!element) return "";
  const copy = element.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll("[aria-hidden=true], .invisible")) hidden.remove();
  return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
}

export interface DeliveryEstimateFormLabels {
  /** The button. Default "Show the day". */
  submit: string;
  /** For the button with nothing in the field. Default "Enter a postcode first." */
  empty: string;
  /** When `onPlaceChange` fails. Default "That didn't work. Please try again." */
  failed: string;
}

const formLabels: DeliveryEstimateFormLabels = {
  submit: "Show the day",
  empty: "Enter a postcode first.",
  failed: "That didn't work. Please try again.",
};

export interface DeliveryEstimateFormOwnProps {
  /** What people there call it: "Postcode", "ZIP code", "Eircode". Default "Postcode". */
  label?: ReactNode | undefined;
  /** A line below the field, such as "Four digits, such as 1010". */
  hint?: ReactNode | undefined;
  /** What it looks like, written as HTML's `pattern`: `"\\d{4}"`. Where it has digits alone, a phone shows its number keys. */
  pattern?: string | undefined;
  /** What to say for one that looks otherwise. Default "Please check this." */
  patternHint?: string | undefined;
  /** What is in the field at first. Default: what was typed the last time. */
  defaultValue?: string | undefined;
  /** Default: that of the DeliveryEstimate it stands in. */
  onPlaceChange?: DeliveryPlaceHandler | undefined;
  /** Fields of your own above it, such as a Country Select. */
  children?: ReactNode | undefined;
  /** The other words, for another language. */
  labels?: Partial<DeliveryEstimateFormLabels> | undefined;
}

export type DeliveryEstimateFormProps = DeliveryEstimateFormOwnProps &
  Omit<FormProps, keyof DeliveryEstimateFormOwnProps | "errors" | "onFormSubmit">;

/** Asks for a postcode. It stands in what the place of a DeliveryEstimate opens, or by itself. */
export const DeliveryEstimateForm = forwardRef<HTMLFormElement, DeliveryEstimateFormProps>(
  function DeliveryEstimateForm(
    {
      label = "Postcode",
      hint,
      pattern,
      patternHint = "Please check this.",
      defaultValue,
      onPlaceChange,
      children,
      labels,
      className,
      ...props
    },
    ref,
  ) {
    const words = { ...formLabels, ...labels };
    const asking = useContext(AskingContext);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const { run, pending } = useAsyncAction<DeliveryPlaceAnswer, [text: string]>(
      async ({ signal }, text) => (onPlaceChange ?? asking?.submit)?.(text, signal),
      {
        // Another postcode, or none at all, once it is closed.
        overlap: "replace",
        onSuccess(answer, text) {
          if (answer?.error) setErrors({ place: answer.error });
          else asking?.done(text);
        },
        onError: () => setErrors({ place: words.failed }),
      },
    );
    const isNumber = pattern !== undefined && /^(\\d(\{\d+\})?|\[0-9\](\{\d+\})?)+$/.test(pattern);
    return (
      // React hands the events of a popover on to the form that the product stands in.
      <div
        data-slot="delivery-estimate-form-events"
        className="contents"
        onSubmit={(event) => event.stopPropagation()}
        onReset={(event) => event.stopPropagation()}
      >
        <Form<{ place: string }>
          ref={ref}
          data-slot="delivery-estimate-form"
          errors={errors}
          className={cn("gap-4", className)}
          onFormSubmit={({ place }) => {
            setErrors({});
            run(place.trim());
          }}
          {...props}
        >
          {children}
          <Field
            name="place"
            validate={(value) => {
              const text = String(value ?? "").trim();
              if (!text) return words.empty;
              const fits = pattern === undefined || new RegExp(`^(?:${pattern})$`, "iu").test(text);
              return fits ? null : patternHint;
            }}
          >
            <FieldLabel>{label}</FieldLabel>
            <div data-slot="delivery-estimate-field" className="flex min-w-0 flex-wrap gap-2">
              <Input
                defaultValue={defaultValue ?? asking?.typed ?? ""}
                autoComplete="postal-code"
                inputMode={isNumber ? "numeric" : undefined}
                enterKeyHint="go"
                className="min-w-24 flex-1 basis-24"
              />
              <Button type="submit" loading={pending}>
                {words.submit}
              </Button>
            </div>
            {isThere(hint) && <FieldDescription>{hint}</FieldDescription>}
            <FieldError />
          </Field>
        </Form>
      </div>
    );
  },
);

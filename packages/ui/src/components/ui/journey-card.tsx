"use client";

import { cn } from "cn";
import {
  BusIcon,
  CarIcon,
  CheckIcon,
  ChevronDownIcon,
  FootprintsIcon,
  type LucideIcon,
  PlaneIcon,
  ShipIcon,
  TrainFrontIcon,
  TramFrontIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Fragment, forwardRef, type ReactNode, useEffect, useId } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { cardClasses } from "../../lib/card-classes.js";
import { formatDate, formatTimeOfDay } from "../../lib/date-format.js";
import { formatDuration } from "../../lib/duration-format.js";
import {
  isWithoutPlace,
  type JourneyChange,
  type JourneyTime,
  journeyFacts,
} from "../../lib/journey-times.js";
import type { MoneyAmount } from "../../lib/money.js";
import type { TimeZoneId } from "../../lib/time-zone.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { Price } from "./price.js";

export type JourneyMode = "train" | "tram" | "bus" | "plane" | "ferry" | "car" | "walk";

export interface JourneyCardLeg {
  /** What one goes by. */
  mode: JourneyMode;
  /** Where it starts. */
  from: string;
  /** Where it ends. */
  to: string;
  /** When it leaves by plan, with the offset of the place: `"2026-12-24T14:30:00+01:00"`. */
  leaves: string;
  /** When it arrives by plan, with the offset of the place. */
  arrives: string;
  /** Where the clocks are that `leaves` is shown by, for a time in UTC. */
  fromZone?: TimeZoneId | undefined;
  /** Where the clocks are that `arrives` is shown by, for a time in UTC. */
  toZone?: TimeZoneId | undefined;
  /** What it is called on the board, such as "RJX 42". */
  line?: string | undefined;
  /** Who runs it. */
  carrier?: string | undefined;
  /** Where to get on, such as "Platform 4". */
  fromDetail?: string | undefined;
  /** Where one gets off. */
  toDetail?: string | undefined;
  /** What else there is to know, such as "Seat reservation needed". */
  note?: ReactNode | undefined;
  /** How many minutes late it is. */
  delay?: number | undefined;
  /** How many minutes late it arrives. Default: as many as it leaves. */
  arrivalDelay?: number | undefined;
  /** It doesn't run. Default `false`. */
  cancelled?: boolean | undefined;
}

/** What the sentence of a journey is made of, each written out already. */
export interface JourneySentence {
  from: string;
  to: string;
  /** The day it leaves on, or "" without `showDate`. */
  day: string;
  leaves: string;
  arrives: string;
  /** How many days later it arrives by the calendar. */
  days: number;
  length: string;
  changes: number;
  /** How late it leaves and arrives, or "". */
  leavesLate: string;
  arrivesLate: string;
  isCancelled: boolean;
}

/** The words that the card writes itself. */
export interface JourneyCardLabels {
  /** The heading, which only screen readers get. */
  sentence: (journey: JourneySentence) => string;
  /** Default "Direct", "1 change" and "2 changes". */
  changes: (count: number) => string;
  /** Default "the next day", "2 days later" and "the day before". */
  days: (count: number) => string;
  /** Between two legs. Default "Change in Linz, 25 minutes" and "Change from Paris Nord to Paris Est, 40 minutes". */
  change: (from: string, to: string, length: string) => string;
  /** Default "Little time to change". */
  tight: string;
  /** Default "Too late for the next one". */
  missed: string;
  /** Default "Cancelled". */
  cancelled: string;
  /** Default "Sold out". */
  soldOut: string;
  /** Opens the legs. Default "Details". */
  details: string;
  /** On the button. Default "Choose". */
  choose: string;
  /** On the button once it is the chosen one, and on a badge where there is no button. Default "Chosen". */
  chosen: string;
  /** Before a time that isn't true any more. Default "instead of". */
  insteadOf: string;
  /** What one goes by. */
  modes: Record<JourneyMode, string>;
}

const days = (count: number) => {
  if (count === 1) return "the next day";
  return count === -1
    ? "the day before"
    : count > 0
      ? `${count} days later`
      : `${-count} days before`;
};
const changes = (count: number) =>
  count === 0 ? "Direct" : count === 1 ? "1 change" : `${count} changes`;

const english: JourneyCardLabels = {
  sentence: (journey) =>
    [
      `${journey.from} to ${journey.to}`,
      journey.day,
      `${journey.leaves} to ${journey.arrives}${journey.days ? ` ${days(journey.days)}` : ""}`,
      journey.length,
      journey.isCancelled ? "cancelled" : changes(journey.changes).toLowerCase(),
      journey.leavesLate && `leaves ${journey.leavesLate} late`,
      journey.arrivesLate && `arrives ${journey.arrivesLate} late`,
    ]
      .filter(Boolean)
      .join(", "),
  changes,
  days,
  change: (from, to, length) =>
    `Change ${from === to ? `in ${from}` : `from ${from} to ${to}`}, ${length}`,
  tight: "Little time to change",
  missed: "Too late for the next one",
  cancelled: "Cancelled",
  soldOut: "Sold out",
  details: "Details",
  choose: "Choose",
  chosen: "Chosen",
  insteadOf: "instead of",
  modes: {
    train: "Train",
    tram: "Tram",
    bus: "Bus",
    plane: "Flight",
    ferry: "Ferry",
    car: "Car",
    walk: "Walk",
  },
};

const icons: Record<JourneyMode, LucideIcon> = {
  train: TrainFrontIcon,
  tram: TramFrontIcon,
  bus: BusIcon,
  plane: PlaneIcon,
  ferry: ShipIcon,
  car: CarIcon,
  walk: FootprintsIcon,
};

export interface JourneyCardOwnProps {
  /** What one goes by, one after the other. The card draws nothing without one. */
  legs: readonly JourneyCardLeg[];
  /** What it costs, with a point in every language. */
  price?: MoneyAmount | null | undefined;
  /** An ISO 4217 code such as "EUR". Default: the MoneyProvider's. */
  currency?: string | undefined;
  /** What the price is for, such as "2nd class, 1 adult". */
  priceNote?: string | undefined;
  /** What stands out, such as "Cheapest". */
  badges?: readonly string[] | undefined;
  /** Writes the day over the times. Default `false`. */
  showDate?: boolean | undefined;
  /** A change with fewer minutes is marked. Default 10, and 60 before and after a flight. */
  tightBelow?: number | undefined;
  /** Whether it is the chosen one. Default `false`. */
  selected?: boolean | undefined;
  /** Adds a button that chooses it, and runs when that is pressed. */
  onSelectedChange?: ((selected: boolean) => void) | undefined;
  /** There is no seat left: it can be read, and not chosen. Default `false`. */
  soldOut?: boolean | undefined;
  /** Whether the legs show, when you hold that yourself. */
  open?: boolean | undefined;
  /** Whether they show at first. Default `false`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Default `"comfortable"`. */
  density?: "comfortable" | "compact" | undefined;
  /** The level of the heading, which only screen readers get. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** The language of the times and the price. Default: the providers', or the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** 12 for AM and PM, or 24. Default: the locale's. */
  hourCycle?: 12 | 24 | undefined;
  /** The words, for another language. */
  labels?: Partial<JourneyCardLabels> | undefined;
  /** What stands below the times, such as the fares. */
  children?: ReactNode | undefined;
}

export type JourneyCardProps = JourneyCardOwnProps &
  Omit<PartProps<"article">, keyof JourneyCardOwnProps>;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

let warned = false;

/** 13:30 in UTC is half past two in Vienna, and nobody would see that it is wrong. */
function warnOfUtc(legs: readonly JourneyCardLeg[]): void {
  try {
    if (warned || process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  const isBare = legs.some(
    (leg) =>
      (isWithoutPlace(leg.leaves) && !leg.fromZone) || (isWithoutPlace(leg.arrives) && !leg.toZone),
  );
  if (!isBare) return;
  warned = true;
  console.warn(
    "Glowyx UI: JourneyCard was given a time in UTC and no zone, so it shows the clocks of UTC. Write it with the offset of the place, or pass `fromZone` and `toZone`.",
  );
}

/** One connection by train, bus or plane: when, how long, with which changes, and for how much. */
export const JourneyCard = forwardRef<HTMLElement, JourneyCardProps>(function JourneyCard(
  {
    legs,
    price,
    currency,
    priceNote,
    badges = [],
    showDate = false,
    tightBelow,
    selected = false,
    onSelectedChange,
    soldOut = false,
    open,
    defaultOpen,
    onOpenChange,
    density = "comfortable",
    headingLevel = 3,
    locale: ownLocale,
    hourCycle: ownCycle,
    labels,
    children,
    ...props
  },
  ref,
) {
  const words = { ...english, ...labels };
  const id = useId();
  const { locale, hourCycle } = useDateSettings({ locale: ownLocale, hourCycle: ownCycle });
  useEffect(() => warnOfUtc(legs), [legs]);

  const facts = journeyFacts(legs, tightBelow);
  const [first, last] = [legs[0], legs.at(-1)];
  const isCancelled = legs.some((leg) => leg.cancelled);
  const isCompact = density === "compact";
  // The button says it too, and a badge that comes with a press would push all below it down.
  const isMarked = selected && !onSelectedChange;
  const Heading = `h${headingLevel}` as const;

  const clock = (time: string) => formatTimeOfDay(time, { locale, hourCycle });
  const day = (time: string, style: "long" | "short" = "short") =>
    formatDate(time.slice(0, 10), {
      locale,
      parts: { weekday: style, day: "numeric", month: style },
    });
  const length = (minutes: number, style: "long" | "short" = "short") =>
    formatDuration(minutes, {
      unit: "minute",
      units: ["hour", "minute"],
      style,
      locale,
    }).replaceAll(" ", "\u00a0");
  const plus = (count: number) =>
    new Intl.NumberFormat(locale, { signDisplay: "always" }).format(count);
  const late = (time: JourneyTime) => (time.late > 0 ? length(time.late, "long") : "");

  /** The time as it will be, with the one by plan struck out beside it. */
  const time = (value: JourneyTime, isStruck: boolean, size = "", extra = 0) => (
    <span data-slot="journey-card-time" className="inline-flex flex-wrap items-baseline gap-x-1.5">
      <bdi
        data-slot="journey-card-expected"
        data-late={value.late > 0 ? "" : undefined}
        className={cn(
          "whitespace-nowrap font-semibold tabular-nums",
          size,
          value.late > 0 && "text-destructive",
          isStruck && "line-through",
        )}
        suppressHydrationWarning
      >
        {clock(value.expected)}
      </bdi>
      {/* Among what may go to a second line: a wide font leaves no room beside the time. */}
      {extra !== 0 && (
        <bdi
          data-slot="journey-card-days"
          className="-ms-1 self-start font-medium text-xs tabular-nums"
          suppressHydrationWarning
        >
          {plus(extra)}
        </bdi>
      )}
      {value.late > 0 && (
        <s
          data-slot="journey-card-planned"
          className="relative whitespace-nowrap text-muted-foreground text-xs tabular-nums"
        >
          <span data-slot="journey-card-instead" className="sr-only">
            {`${words.insteadOf} `}
          </span>
          <bdi suppressHydrationWarning>{clock(value.planned)}</bdi>
        </s>
      )}
    </span>
  );

  const end = (which: "leaves" | "arrives", place: string, value: JourneyTime, extra: number) => (
    <span
      data-slot={`journey-card-${which}`}
      className={cn("flex min-w-0 flex-col", which === "arrives" && "items-end text-end")}
    >
      {showDate && (
        <span data-slot="journey-card-day" className="text-muted-foreground text-xs">
          <bdi suppressHydrationWarning>{day(value.expected)}</bdi>
        </span>
      )}
      <span
        data-slot="journey-card-clock"
        className={cn(
          "flex max-w-full",
          which === "arrives" && "*:data-[slot=journey-card-time]:justify-end",
        )}
      >
        {time(
          value,
          isCancelled,
          cn(
            "text-base leading-6 @min-[15rem]:text-lg @min-[15rem]:leading-6",
            !isCompact && "@min-[22rem]:text-2xl @min-[22rem]:leading-8",
          ),
          extra,
        )}
      </span>
      <span
        data-slot="journey-card-place"
        className="max-w-full text-muted-foreground text-sm leading-5 wrap-anywhere"
      >
        {/* Inside, so that it stands under its time from right to left as well. */}
        <bdi>{place}</bdi>
      </span>
    </span>
  );

  const changeRow = ({ minutes, state }: JourneyChange, from: string, to: string) => (
    <li
      data-slot="journey-card-change"
      data-state={state}
      className="my-1 ms-1.5 flex flex-col border-border border-s-2 border-dotted py-1 ps-3.5 text-muted-foreground"
    >
      <span data-slot="journey-card-change-text" suppressHydrationWarning>
        {words.change(from, to, length(Math.max(0, minutes), "long"))}
      </span>
      {state !== "fine" && (
        <span
          data-slot="journey-card-warning"
          className="inline-flex items-center gap-1.5 font-medium text-foreground"
        >
          <TriangleAlertIcon
            aria-hidden="true"
            data-slot="journey-card-warning-icon"
            className="size-3.5 shrink-0"
          />
          {state === "missed" ? words.missed : words.tight}
        </span>
      )}
    </li>
  );

  /** One end of a leg among the details. */
  const stop = (
    value: JourneyTime,
    place: string,
    detail: string | undefined,
    isStruck: boolean,
  ) => (
    <div data-slot="journey-card-stop" className="flex items-baseline gap-2">
      <span
        aria-hidden="true"
        data-slot="journey-card-dot"
        className="size-2 shrink-0 self-start rounded-full border-2 border-foreground [margin-block-start:0.4rem] [margin-inline:0.1875rem]"
      />
      <span data-slot="journey-card-stop-text" className="min-w-0 wrap-anywhere">
        {time(value, isStruck)} <bdi>{place}</bdi>
        {detail && (
          <span data-slot="journey-card-detail" className="text-muted-foreground">
            {" \u00b7 "}
            <bdi>{detail}</bdi>
          </span>
        )}
      </span>
    </div>
  );

  const states = facts?.changes.flatMap((change) => change?.state ?? []) ?? [];
  const problem = states.includes("missed")
    ? words.missed
    : states.includes("tight")
      ? words.tight
      : undefined;

  const card = usePart(
    "article",
    "journey-card",
    cn(
      cardClasses,
      "@container w-full",
      isCompact ? "gap-2 p-3" : "gap-3 p-4",
      selected && "border-primary ring-1 ring-primary forced-colors:outline-2",
    ),
    {
      ...props,
      children: facts && first && last && (
        <>
          <Heading
            id={`${id}name`}
            data-slot="journey-card-heading"
            className="sr-only"
            suppressHydrationWarning
          >
            {words.sentence({
              ...{ from: first.from, to: last.to, days: facts.days, isCancelled },
              day: showDate ? day(facts.leaves.expected, "long") : "",
              leaves: clock(facts.leaves.expected),
              arrives: clock(facts.arrives.expected),
              length: length(facts.minutes, "long"),
              changes: states.length,
              leavesLate: late(facts.leaves),
              arrivesLate: late(facts.arrives),
            })}
          </Heading>
          {(badges.length > 0 || isMarked || isCancelled || soldOut) && (
            <div data-slot="journey-card-badges" className="flex flex-wrap gap-1.5">
              {isCancelled && <Badge variant="error">{words.cancelled}</Badge>}
              {soldOut && <Badge variant="secondary">{words.soldOut}</Badge>}
              {isMarked && (
                <Badge>
                  <CheckIcon aria-hidden="true" />
                  {words.chosen}
                </Badge>
              )}
              {badges.map((badge) => (
                <Badge key={badge} variant="outline">
                  {badge}
                </Badge>
              ))}
            </div>
          )}
          <div
            data-slot="journey-card-main"
            className="flex flex-col gap-3 @min-[30rem]:flex-row @min-[30rem]:items-center @min-[30rem]:gap-6"
          >
            {/* The heading says all of it in one sentence. */}
            <div
              aria-hidden="true"
              data-slot="journey-card-summary"
              className={cn(
                "grid min-w-0 flex-1 grid-cols-2 items-center gap-x-2 gap-y-3 @min-[22rem]:grid-cols-[minmax(0,1fr)_minmax(4.5rem,1.2fr)_minmax(0,1fr)]",
                (soldOut || isCancelled) && "text-muted-foreground",
              )}
            >
              {end("leaves", first.from, facts.leaves, 0)}
              <span
                data-slot="journey-card-line"
                className="order-last col-span-2 flex min-w-0 flex-col items-center gap-1 text-center text-muted-foreground text-xs leading-4 @min-[22rem]:order-none @min-[22rem]:col-span-1"
              >
                <bdi data-slot="journey-card-length" suppressHydrationWarning>
                  {length(facts.minutes)}
                </bdi>
                <span
                  data-slot="journey-card-track"
                  className="flex h-2 w-full items-center justify-evenly bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_1px] bg-center bg-no-repeat [print-color-adjust:exact] forced-colors:border-t"
                >
                  {states.map((state, index) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: a change has nothing but its place
                      key={index}
                      data-slot="journey-card-change-dot"
                      className={cn(
                        "size-2 rounded-full border-2 bg-card",
                        state === "fine" ? "border-current" : "border-destructive",
                      )}
                    />
                  ))}
                </span>
                <bdi data-slot="journey-card-changes">{words.changes(states.length)}</bdi>
              </span>
              {end("arrives", last.to, facts.arrives, facts.days)}
            </div>
            {(price != null || onSelectedChange) && (
              <div
                data-slot="journey-card-offer"
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 @min-[30rem]:max-w-[40%] @min-[30rem]:flex-col @min-[30rem]:items-end"
              >
                {price != null && (
                  <div
                    data-slot="journey-card-price"
                    className="flex min-w-0 flex-col @min-[30rem]:items-end @min-[30rem]:text-end"
                  >
                    <Price
                      value={price}
                      currency={currency}
                      locale={ownLocale}
                      tone={soldOut || isCancelled ? "muted" : "default"}
                      className="font-semibold"
                    />
                    {priceNote && (
                      <span
                        data-slot="journey-card-price-note"
                        className="text-muted-foreground text-xs wrap-anywhere"
                      >
                        {priceNote}
                      </span>
                    )}
                  </div>
                )}
                {onSelectedChange && (
                  <Button
                    size="sm"
                    variant={selected ? "secondary" : "default"}
                    aria-describedby={`${id}name`}
                    disabled={soldOut || isCancelled}
                    onClick={() => onSelectedChange(!selected)}
                  >
                    {/* As wide for both words. The one that isn't seen isn't read either. */}
                    <span data-slot="journey-card-choose" className="grid justify-items-center">
                      <span
                        data-slot="journey-card-choose-word"
                        className={cn("col-start-1 row-start-1", selected && "invisible")}
                      >
                        {words.choose}
                      </span>
                      <span
                        data-slot="journey-card-chosen-word"
                        className={cn(
                          "col-start-1 row-start-1 flex items-center gap-1",
                          !selected && "invisible",
                        )}
                      >
                        <CheckIcon aria-hidden="true" />
                        {words.chosen}
                      </span>
                    </span>
                  </Button>
                )}
              </div>
            )}
          </div>
          {children}
          <Collapsible
            open={open}
            defaultOpen={defaultOpen}
            onOpenChange={(next) => onOpenChange?.(next)}
            className="flex flex-col"
          >
            <div
              data-slot="journey-card-foot"
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm"
            >
              <span
                data-slot="journey-card-lines"
                className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground"
              >
                {legs.map(({ mode, line }, index) => {
                  const Icon = icons[mode] ?? TrainFrontIcon;
                  return (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: the same line can come twice
                      key={index}
                      data-slot="journey-card-mode"
                      className="relative inline-flex min-w-0 items-center gap-1.5 wrap-anywhere"
                    >
                      <Icon
                        aria-hidden="true"
                        data-slot="journey-card-mode-icon"
                        className="size-4 shrink-0"
                      />
                      {line && (
                        <span data-slot="journey-card-mode-name" className="sr-only">
                          {`${words.modes[mode]} `}
                        </span>
                      )}
                      <bdi>{line || words.modes[mode]}</bdi>
                    </span>
                  );
                })}
              </span>
              <CollapsibleTrigger
                render={<Button variant="ghost" size="sm" />}
                aria-describedby={`${id}name`}
                className="group/details -me-2 ms-auto"
              >
                {words.details}
                <ChevronDownIcon
                  aria-hidden="true"
                  className="glowyx transition-transform duration-150 group-data-panel-open/details:rotate-180 motion-reduce:transition-none"
                />
              </CollapsibleTrigger>
            </div>
            {problem && !isCancelled && (
              <p
                data-slot="journey-card-problem"
                className="flex items-center gap-1.5 font-medium text-sm"
              >
                <TriangleAlertIcon
                  aria-hidden="true"
                  data-slot="journey-card-warning-icon"
                  className="size-4 shrink-0"
                />
                {problem}
              </p>
            )}
            <CollapsibleContent>
              <ol
                // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for no list
                role="list"
                data-slot="journey-card-legs"
                className="flex list-none flex-col pt-3"
              >
                {legs.map((leg, index) => {
                  const known = facts.legs[index];
                  const next = legs[index + 1];
                  const change = facts.changes[index];
                  if (!known) return null;
                  const text = [
                    ...[words.modes[leg.mode], leg.line, leg.carrier],
                    length(known.minutes),
                  ];
                  return (
                    // biome-ignore lint/suspicious/noArrayIndexKey: the same leg can come twice
                    <Fragment key={index}>
                      <li data-slot="journey-card-leg" className="flex flex-col">
                        {stop(known.leaves, leg.from, leg.fromDetail, Boolean(leg.cancelled))}
                        <div
                          data-slot="journey-card-leg-text"
                          className="ms-1.5 flex flex-col border-border border-s-2 py-1 ps-3.5 text-muted-foreground wrap-anywhere"
                        >
                          <span data-slot="journey-card-leg-line" suppressHydrationWarning>
                            {text.filter(Boolean).join(" \u00b7 ")}
                          </span>
                          {leg.cancelled && (
                            <span
                              data-slot="journey-card-leg-cancelled"
                              className="font-medium text-destructive"
                            >
                              {words.cancelled}
                            </span>
                          )}
                          {leg.note && <span data-slot="journey-card-note">{leg.note}</span>}
                        </div>
                        {stop(known.arrives, leg.to, leg.toDetail, Boolean(leg.cancelled))}
                      </li>
                      {change && next && changeRow(change, leg.to, next.from)}
                    </Fragment>
                  );
                })}
              </ol>
            </CollapsibleContent>
          </Collapsible>
        </>
      ),
    },
    ref,
    {
      "aria-labelledby": `${id}name`,
      "data-density": density,
      "data-selected": selected ? "" : undefined,
      "data-sold-out": soldOut ? "" : undefined,
    },
  );
  return facts ? card : null;
});

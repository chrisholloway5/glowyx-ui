"use client";

import {
  AddToCalendar,
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  epochOf,
  InlineMessage,
  type PlainDate,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";
import type { labels as ourLabels, phone as ourPhone } from "./table-booking-data";
import { type BookingGuest, RingLine } from "./table-booking-details";
import { dayOf } from "./table-booking-times";

/** A free table, a table for more people than one can book, or a place on the waiting list. */
export type BookingKind = "table" | "group" | "waiting";

/** What somebody asks for. */
export interface BookingWish extends BookingGuest {
  kind: BookingKind;
  people: number;
  /** On the calendar of the restaurant. */
  day: PlainDate;
  /** The moment. `null` on the waiting list means any time that day. */
  start: string | null;
}

/** What became of it, as your server knows it. */
export interface Booking extends BookingWish {
  /** Default `"asked"`: nobody is told that a table is theirs before you say so. */
  state?: "asked" | "confirmed" | "cancelled" | undefined;
  /** When the table is wanted again, as a moment. */
  until?: string | undefined;
  /** What the guest says at the telephone. */
  code?: string | undefined;
  /** Your payment page, for the deposit. */
  payHref?: string | undefined;
}

export interface TableBookingKeptProps {
  booking: Booking;
  /** What holds until this change of it is confirmed: "Friday 9 October, 18:00, 6 people". */
  held: string | null;
  now: number | null;
  /** Up to how many hours before it can be changed and cancelled here. */
  changeHours: number;
  /** The end when the booking has none, in minutes. */
  stay: number;
  house: string;
  timeZone: string;
  phone: typeof ourPhone;
  labels: typeof ourLabels;
  sayDay: (day: PlainDate) => string;
  sayTime: (moment: string) => string;
  /** What the deposit comes to, or `null`. */
  deposit: string | null;
  Heading: "h3";
  isSample: boolean;
  onChange: () => void;
  /** Left out where it can't be cancelled here. */
  onCancel?: (() => Promise<string | undefined>) | undefined;
  onAgain: () => void;
}

/** A table that was asked for: what is certain by now, and how to change it or give it back. */
export function TableBookingKept({
  booking,
  held,
  now,
  changeHours,
  stay,
  house,
  timeZone,
  phone,
  labels,
  sayDay,
  sayTime,
  deposit,
  Heading,
  isSample,
  onChange,
  onCancel,
  onAgain,
}: TableBookingKeptProps) {
  const [problem, setProblem] = useState<string>();
  const [isCancelling, setCancelling] = useState(false);
  const { kind, people, day, start, name, wishes, state = "asked", code, payHref } = booking;
  const until = booking.until ?? (start && new Date(epochOf(start) + stay * 60_000).toISOString());
  const isOver =
    now !== null && (until === null ? day < dayOf(now, timeZone) : epochOf(until) <= now);
  const isLate = start !== null && now !== null && epochOf(start) - now < changeHours * 3_600_000;
  const isGone = state === "cancelled";

  let [title, text]: [string, string | null] = [labels.asked, labels.askedText];
  if (isGone) [title, text] = [labels.cancelled, labels.cancelledText];
  else if (isOver) [title, text] = [state === "confirmed" ? labels.over : labels.overAsked, null];
  else if (state === "confirmed") [title, text] = [labels.confirmed, labels.confirmedText];
  else if (kind === "group") [title, text] = [labels.askedGroup, labels.askedGroupText];
  else if (kind === "waiting") [title, text] = [labels.askedWaiting, labels.askedWaitingText];
  if (held && state === "asked" && !isOver) text = labels.askedChangeText(held);

  const time = start ? sayTime(start) : labels.anyTime.toLowerCase();
  const facts: [string, ReactNode][] = [
    [
      labels.when,
      <>
        {sayDay(day)}, {time}
        {(kind === "table" || booking.until) && until && ` ${labels.until(sayTime(until))}`}
      </>,
    ],
    [
      labels.forWhom,
      <>
        {name}
        {name && ", "}
        {labels.person(people)}
      </>,
    ],
  ];
  if (wishes) facts.push([labels.wishes, wishes]);
  if (code) facts.push([labels.code, code]);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <div className="grid gap-1.5">
        <Heading
          data-head
          tabIndex={-1}
          className="wrap-anywhere m-0 rounded-sm font-semibold text-xl/7 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
        >
          {title}
        </Heading>
        {text && (
          <p suppressHydrationWarning className="m-0 text-pretty text-muted-foreground">
            {text}
          </p>
        )}
      </div>
      <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 border-border border-y py-4">
        {facts.map(([term, fact]) => (
          <div key={term} className="col-span-full grid grid-cols-subgrid">
            <dt className="text-muted-foreground">{term}</dt>
            <dd suppressHydrationWarning className="wrap-anywhere m-0">
              {fact}
            </dd>
          </div>
        ))}
      </dl>
      {!isGone && !isOver && deposit && (
        <div className="grid justify-items-start gap-3">
          <p suppressHydrationWarning className="m-0 text-pretty text-sm">
            {deposit}
          </p>
          {payHref && (
            <Button size="lg" nativeButton={false} render={<a href={payHref}>{labels.pay}</a>} />
          )}
        </div>
      )}
      {isSample && <p className="m-0 text-muted-foreground text-sm">{labels.sample}</p>}
      {isGone || isOver ? (
        <Button variant="outline" className="justify-self-start" onClick={onAgain}>
          {labels.again}
        </Button>
      ) : (
        <>
          {isLate && <p className="m-0 text-pretty text-sm">{labels.tooLate(changeHours)}</p>}
          <div className="flex flex-wrap gap-2">
            {start && until && kind !== "waiting" && (
              <AddToCalendar
                event={{
                  id: `table-${code ?? start}`,
                  title: (state === "confirmed" ? labels.event : labels.eventAsked)(
                    house,
                    labels.person(people),
                  ),
                  start,
                  end: until,
                  timeZone,
                }}
                // Whether it is over is known here, by the clock of the restaurant.
                allowPast
                labels={{ add: labels.calendar, over: labels.over }}
              />
            )}
            {!isLate && (
              <Button variant="outline" onClick={onChange}>
                {labels.change}
              </Button>
            )}
            {!isLate && onCancel && (
              <AlertDialog>
                <AlertDialogTrigger render={<Button variant="ghost" loading={isCancelling} />}>
                  {labels.cancel}
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{labels.sure}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {held ? labels.sureBoth(held) : labels.sureText}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogClose render={<Button variant="outline" />}>
                      {labels.no}
                    </AlertDialogClose>
                    <AlertDialogClose
                      render={<Button />}
                      onClick={async () => {
                        setProblem(undefined);
                        setCancelling(true);
                        setProblem(await onCancel());
                        setCancelling(false);
                      }}
                    >
                      {labels.yes}
                    </AlertDialogClose>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </>
      )}
      <InlineMessage tone="error" toneLabel={null} live="polite" className="empty:-mt-5">
        {problem}
      </InlineMessage>
      <RingLine text={labels.ring} phone={phone} />
    </div>
  );
}

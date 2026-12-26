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
  CopyButton,
  InlineMessage,
  useNow,
} from "glowyx-ui";
import { type Ref, useState } from "react";
import { hours, tables } from "@/content/house";
import { bookingAt, site } from "@/content/site";
import { book, lookUp } from "@/content/words";
import { calendarDomain, whereWeAre } from "@/lib/calendar";
import { clockOf, dayOf, sayDay } from "@/lib/moments";
import { type Booking, cancelBooking, findBooking } from "@/lib/server";
import { useLookUp } from "@/lib/use-look-up";
import { LeaderLine } from "./leader-line";
import { PageHead } from "./page-head";
import { SupperCard } from "./supper-card";

const words = book.kept;

export interface BookingKeptProps {
  code: string;
  /** It was just moved, and the title says so. */
  wasMoved: boolean;
  titleRef: Ref<HTMLHeadingElement>;
  onMove: (booking: Booking) => void;
  /** After a press whose button is gone, and the focus with it. */
  focusTitle: () => void;
  onAgain: () => void;
}

const endOf = ({ start }: Booking) =>
  new Date(new Date(start).getTime() + tables.stay * 60_000).toISOString();

/** The whole address of a booking, for a letter and for a calendar. */
const linkTo = (code: string) => new URL(bookingAt(code), window.location.href).href;

const eventOf = (booking: Booking) => ({
  id: `table-${booking.code}`,
  title: `${site.name}, ${words.guests(booking.people)}`,
  start: booking.start,
  end: endOf(booking),
  timeZone: hours.timeZone,
  description: linkTo(booking.code),
  location: whereWeAre,
  alarmMinutes: 120,
  sequence: booking.moves,
});

/** A booking as its link shows it: when, for how many, and how to move it or give it back. */
export function BookingKept({
  code,
  wasMoved,
  titleRef,
  focusTitle,
  onMove,
  onAgain,
}: BookingKeptProps) {
  const { found: booking, setFound, failed: isUnanswered, retry } = useLookUp(findBooking, code);
  const [failed, setFailed] = useState(false);
  const now = useNow();

  const isThere = booking && !booking.cancelled;
  // Then there is nothing left to move or to give back.
  const isOver = isThere && now !== null && new Date(endOf(booking)).getTime() <= now;
  const [title, text] = isThere
    ? [isOver ? words.past : wasMoved ? words.moved : words.title]
    : booking
      ? [words.gone, words.goneText]
      : booking === null
        ? [words.lost, words.lostText]
        : isUnanswered
          ? [lookUp.failed, lookUp.failedText]
          : [words.looking];
  const head = (
    <PageHead key="head" title={title} text={text} titleRef={titleRef} live>
      {isUnanswered && (
        <Button
          className="mt-8"
          onClick={() => {
            retry();
            focusTitle();
          }}
        >
          {lookUp.retry}
        </Button>
      )}
      {!isThere && booking !== undefined && (
        <Button className="mt-8" onClick={onAgain}>
          {words.again}
        </Button>
      )}
    </PageHead>
  );
  if (!isThere) return [head];

  const { name, people, start, note } = booking;
  return [
    head,
    <div key="card" className="mx-auto max-w-2xl px-4 pb-24">
      <SupperCard className="md:px-14">
        <p className="text-center font-serif text-4xl">{sayDay(dayOf(start))}</p>
        <p className="mt-2 text-center font-serif text-6xl">
          <time dateTime={start}>{clockOf(start)}</time>
        </p>
        <div className="mt-10 grid gap-4">
          <LeaderLine name={words.for} end={`${name}, ${words.guests(people)}`} />
          <LeaderLine name={words.until} end={clockOf(endOf(booking))} />
          <LeaderLine name={words.code} end={code} />
        </div>
        {note && <p className="wrap-break-word mt-6 text-center text-muted-foreground">“{note}”</p>}
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <AddToCalendar
            event={eventOf(booking)}
            fileName={`${site.name}-${dayOf(start)}`}
            domain={calendarDomain}
            variant="default"
            labels={{ add: words.calendar, over: words.over }}
          />
          <CopyButton value={() => Promise.resolve(linkTo(code))} label={words.link} showLabel />
        </div>
      </SupperCard>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {isOver ? (
          <Button variant="outline" onClick={onAgain}>
            {words.again}
          </Button>
        ) : (
          <>
            <Button variant="outline" onClick={() => onMove(booking)}>
              {words.move}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="ghost" />}>
                {words.give}
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{words.sure}</AlertDialogTitle>
                  <AlertDialogDescription>{words.sureText}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogClose render={<Button variant="outline" />}>
                    {words.no}
                  </AlertDialogClose>
                  <AlertDialogClose
                    render={<Button />}
                    onClick={async () => {
                      setFailed(false);
                      try {
                        await cancelBooking(code);
                        setFound({ ...booking, cancelled: true });
                        focusTitle();
                      } catch {
                        setFailed(true);
                      }
                    }}
                  >
                    {words.yes}
                  </AlertDialogClose>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </div>
      <InlineMessage tone="error" live="polite" className="mt-4 justify-center">
        {failed && book.notReached}
      </InlineMessage>
    </div>,
  ];
}

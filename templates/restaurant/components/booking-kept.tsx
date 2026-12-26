"use client";

import {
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
  downloadFile,
  InlineMessage,
  icsBlob,
  toIcs,
} from "glowyx-ui";
import { CalendarPlus } from "lucide-react";
import { type Ref, useEffect, useState } from "react";
import { hours, tables } from "@/content/house";
import { bookingAt, site } from "@/content/site";
import { book } from "@/content/words";
import { calendarDomain, whereWeAre } from "@/lib/calendar";
import { clockOf, dayOf, sayDay } from "@/lib/moments";
import { type Booking, cancelBooking, findBooking } from "@/lib/server";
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
  /** The table was given back. The button that asked is gone, and the focus with it. */
  onGiven: () => void;
  onAgain: () => void;
}

const endOf = ({ start }: Booking) =>
  new Date(new Date(start).getTime() + tables.stay * 60_000).toISOString();

/** The whole address of a booking, for a letter and for a calendar. */
const linkTo = (code: string) => new URL(bookingAt(code), window.location.href).href;

function putIntoCalendar(booking: Booking) {
  const { code, start, people } = booking;
  const event = {
    id: `table-${code}`,
    title: `${site.name}, ${words.guests(people)}`,
    start,
    end: endOf(booking),
    description: linkTo(code),
    location: whereWeAre,
    alarmMinutes: 120,
  };
  const text = toIcs([event], { domain: calendarDomain, timeZone: hours.timeZone });
  downloadFile(icsBlob(text), `${site.name}-${dayOf(start)}.ics`);
}

/** A booking as its link shows it: when, for how many, and how to move it or give it back. */
export function BookingKept({
  code,
  wasMoved,
  titleRef,
  onMove,
  onGiven,
  onAgain,
}: BookingKeptProps) {
  const [booking, setBooking] = useState<Booking | null>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    findBooking(code, control.signal).then(setBooking, () => {
      if (!control.signal.aborted) setBooking(null);
    });
    return () => control.abort();
  }, [code]);

  const isThere = booking && !booking.cancelled;
  const [title, text] = isThere
    ? [wasMoved ? words.moved : words.title]
    : booking
      ? [words.gone, words.goneText]
      : booking === null
        ? [words.lost, words.lostText]
        : [words.looking];
  const head = (
    <PageHead key="head" title={title} text={text} titleRef={titleRef} live>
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
        {note && <p className="mt-6 text-center text-muted-foreground">“{note}”</p>}
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button onClick={() => putIntoCalendar(booking)}>
            <CalendarPlus aria-hidden="true" />
            {words.calendar}
          </Button>
          <CopyButton value={() => Promise.resolve(linkTo(code))} label={words.link} showLabel />
        </div>
      </SupperCard>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button variant="outline" onClick={() => onMove(booking)}>
          {words.move}
        </Button>
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="ghost" />}>{words.give}</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{words.sure}</AlertDialogTitle>
              <AlertDialogDescription>{words.sureText}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogClose render={<Button variant="outline" />}>{words.no}</AlertDialogClose>
              <AlertDialogClose
                render={<Button />}
                onClick={async () => {
                  setFailed(false);
                  try {
                    await cancelBooking(code);
                    setBooking({ ...booking, cancelled: true });
                    onGiven();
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
      </div>
      <InlineMessage tone="error" live="polite" className="mt-4 justify-center">
        {failed && book.notReached}
      </InlineMessage>
    </div>,
  ];
}

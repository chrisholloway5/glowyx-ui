"use client";

import {
  addDays,
  addressField,
  Button,
  ChoiceChip,
  ChoiceChips,
  DateStrip,
  Field,
  FieldDescription,
  FieldLabel,
  Form,
  InlineMessage,
  Link,
  type PlainDate,
  ResizableTextarea,
  TimeSlots,
  useAddressState,
  useNow,
} from "glowyx-ui";
import dynamic from "next/dynamic";
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { evenings } from "@/content/evenings";
import { hours, money, tables } from "@/content/house";
import { pages, place } from "@/content/site";
import { book as words } from "@/content/words";
import { newId } from "@/lib/id";
import { clockOf, dayOf, sayDay } from "@/lib/moments";
import { type Booking, bookTable, findTables, isPretend } from "@/lib/server";
import type { FreeTime } from "@/lib/tables";
import { useNewView } from "@/lib/use-new-view";
import { useWhenIdle } from "@/lib/use-when-idle";
import { GuestFields } from "./guest-fields";
import { PageHead } from "./page-head";
import { WithoutScripts } from "./without-scripts";

/** Seen after a table was taken, so it comes after the page. */
const kept = () => import("./booking-kept");
const loadKept = () => {
  kept().catch(() => undefined);
};
const BookingKept = dynamic(() => kept().then((part) => part.BookingKept), {
  loading: () => <div className="min-h-dvh" />,
});

const fields = {
  /** From an evening or a letter: "/book?day=2026-12-31". */
  day: addressField.day(),
  /** The code of a booking, to see it again, to move it or to give it back. */
  booking: addressField.text(),
};

/** The page on which people book: the form, or the booking that the address names. */
export function BookingDesk() {
  const [{ day, booking: code }, setPlace] = useAddressState(fields, { history: "push" });
  /** A booking that somebody wants at another time. The browser's Back leaves it as it is. */
  const [moving, setMoving] = useState<Booking | null>(null);
  if (moving && moving.code !== code) setMoving(null);
  const [wasMoved, setWasMoved] = useState(false);
  const isKept = code !== "" && moving === null;
  const { titleRef, focusTitle } = useNewView(isKept ? "kept" : moving ? "move" : "form");
  useWhenIdle(loadKept);

  if (isKept) {
    return (
      <BookingKept
        key={code}
        code={code}
        wasMoved={wasMoved}
        titleRef={titleRef}
        focusTitle={focusTitle}
        onMove={setMoving}
        onAgain={() => setPlace({ booking: "", day: null })}
      />
    );
  }
  return (
    <>
      <PageHead
        title={moving ? words.move : pages.book.title}
        text={words.text}
        titleRef={titleRef}
      />
      <WithoutScripts />
      <BookingForm
        key={moving?.code ?? "new"}
        day={moving ? dayOf(moving.start) : day}
        moving={moving}
        onStay={() => setMoving(null)}
        onDone={({ code }) => {
          setWasMoved(moving !== null);
          setMoving(null);
          setPlace({ booking: code, day: null });
        }}
      />
    </>
  );
}

interface BookingFormProps {
  day: PlainDate | null;
  moving: Booking | null;
  onStay: () => void;
  onDone: (booking: Booking) => void;
}

/** One question with its name above it. */
function Question({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-border border-t pt-8">
      <h2 id={id} className="mb-6 text-center text-3xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

function BookingForm({ day: asked, moving, onStay, onDone }: BookingFormProps) {
  const id = useId();
  /** Names what this form asks for. It is the same for each try, whatever was changed in between. */
  const [sameId] = useState(newId);
  const now = useNow();
  const today = now ? dayOf(now) : null;
  const [people, setPeople] = useState(moving?.people ?? 2);
  const [chosenDay, setDay] = useState<PlainDate | null>(null);
  const [time, setTime] = useState<string | null>(null);
  /** The free times by day, for so many people. `null` while they load. */
  const [free, setFree] = useState<Record<PlainDate, FreeTime[]> | null>(null);
  const [failed, setFailed] = useState(false);
  const [isSending, setSending] = useState(false);
  const [message, setMessage] = useState<string>();
  const request = useRef<AbortController>(null);
  const except = moving?.code;

  const load = useCallback(async () => {
    request.current?.abort();
    const control = new AbortController();
    request.current = control;
    setFree(null);
    setFailed(false);
    try {
      setFree(await findTables(people, except, control.signal));
    } catch {
      if (!control.signal.aborted) setFailed(true);
    }
  }, [people, except]);
  useEffect(() => {
    load();
    return () => request.current?.abort();
  }, [load]);

  const last = today && addDays(today, tables.ahead);
  const isOver = (each: PlainDate) => !today || !last || each < today || each > last;
  /** The first day on or after another one on which a table is free. */
  const nextFree = (from: PlainDate) =>
    Object.keys(free ?? {})
      .sort()
      .find((each) => each >= from && (free?.[each]?.length ?? 0) > 0) ?? null;
  // Until somebody has chosen: the day of the link, or the first with a free table.
  const wanted = chosenDay ?? (asked && !isOver(asked) ? asked : today && nextFree(today));
  const day = wanted ?? today;
  const slots = day && free ? (free[day] ?? []) : null;
  const chosen = slots?.find(({ start }) => start === time);

  async function send(values: Record<string, unknown>) {
    if (!chosen) return;
    const said = (name: string) => String(values[name] ?? "").trim();
    setSending(true);
    setMessage(undefined);
    try {
      const booking = await bookTable(
        {
          id: sameId,
          people,
          start: chosen.start,
          name: said("name"),
          email: said("email"),
          phone: said("phone"),
          note: said("note"),
        },
        except,
      );
      if (booking) return onDone(booking);
      setMessage(words.gone);
      setTime(null);
      load();
    } catch {
      setMessage(words.notReached);
    }
    setSending(false);
  }

  return (
    <div className="mx-auto grid max-w-2xl gap-12 px-4 pb-24 noscript:hidden">
      <Question id={`${id}-people`} title={words.people}>
        <ChoiceChips
          aria-labelledby={`${id}-people`}
          value={String(people)}
          onValueChange={(value) => {
            setPeople(Number(value ?? people));
            setTime(null);
          }}
          size="lg"
          className="mx-auto w-fit"
        >
          {Array.from({ length: tables.most }, (_, at) => String(at + 1)).map((count) => (
            <ChoiceChip key={count} value={count} className="min-w-12 justify-center">
              {count}
            </ChoiceChip>
          ))}
        </ChoiceChips>
        <p className="mt-4 text-center text-muted-foreground text-sm">
          {words.more}{" "}
          <Link
            href={`tel:${place.phone.replaceAll(" ", "")}`}
            tone="default"
            className="whitespace-nowrap"
          >
            {place.phone}
          </Link>
        </p>
      </Question>

      <Question id={`${id}-day`} title={words.day}>
        <DateStrip
          aria-labelledby={`${id}-day`}
          value={day}
          onValueChange={(value) => {
            setDay(value);
            setTime(null);
          }}
          today={today ?? undefined}
          min={today ?? undefined}
          max={last ?? undefined}
          days="auto"
          aligned={false}
          withCalendar
          isDateDisabled={(each) => isOver(each) || (free !== null && !(each in free))}
          getDayDescription={(each) =>
            free && !isOver(each) && free[each]?.length === 0 ? words.fullDay : undefined
          }
          locale={money.locale}
          weekStartsOn={1}
          size="lg"
        />
        <p className="mt-4 text-center text-muted-foreground text-sm">
          {words.closed}
          {evenings.length > 0 && (
            <>
              {words.orEvening}{" "}
              <Link href={pages.evenings.href} tone="default">
                {pages.evenings.title}
              </Link>
            </>
          )}
        </p>
      </Question>

      <Question id={`${id}-time`} title={words.time}>
        {day && (
          <TimeSlots
            date={day}
            slots={slots?.map(({ start, left }) => ({ start, seats: left })) ?? null}
            timeZone={hours.timeZone}
            locale={money.locale}
            size="lg"
            value={time}
            onValueChange={setTime}
            empty={words.full}
            onFindNext={nextFree(day) ? () => setDay(nextFree(day)) : undefined}
            loadError={failed ? words.failed : undefined}
            onRetry={load}
            labels={{
              findNext: words.next,
              left: (count) => words.left(count),
            }}
          />
        )}
        <p className="mt-4 text-center text-muted-foreground text-sm">{words.times}</p>
      </Question>

      <Question id={`${id}-who`} title={words.who}>
        <Form onFormSubmit={send} className="mx-auto max-w-md">
          <GuestFields
            value={moving ?? undefined}
            emailWhy={isPretend ? undefined : words.emailWhy}
          />
          <Field name="note">
            <FieldLabel>{words.note}</FieldLabel>
            <ResizableTextarea rows={3} defaultValue={moving?.note} />
            <FieldDescription>{words.noteWhy}</FieldDescription>
          </Field>
          <div className="grid gap-4">
            <p role="status" className="min-h-6 text-center font-serif text-2xl">
              {chosen && day
                ? words.choice(people, sayDay(day), clockOf(chosen.start))
                : words.none}
            </p>
            <Button
              type="submit"
              size="lg"
              loading={isSending}
              disabled={!chosen}
              className="h-auto min-h-11 max-w-full whitespace-normal py-2"
            >
              {moving ? words.move : words.take}
            </Button>
            {moving && (
              <Button variant="ghost" onClick={onStay}>
                {words.kept.stay}
              </Button>
            )}
            <InlineMessage tone="error" live="polite">
              {message}
            </InlineMessage>
            {isPretend && (
              <p className="text-pretty text-center text-muted-foreground text-xs/5">
                {words.sample}
              </p>
            )}
          </div>
        </Form>
      </Question>
    </div>
  );
}

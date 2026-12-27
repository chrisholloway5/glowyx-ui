"use client";

import {
  AddToCalendar,
  Alert,
  type Appointment,
  AppointmentPicker,
  type AppointmentPickerActions,
  AppointmentPickerCalendar,
  AppointmentPickerSlots,
  AppointmentPickerZone,
  type AppointmentRange,
  availableSpans,
  Button,
  DescriptionList,
  epochOf,
  Field,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  Form,
  FormActions,
  formatDate,
  formatDateRange,
  type InstantLike,
  Link,
  localTimeZone,
  MessageFormFields,
  type MessageFormValues,
  RadioGroup,
  RadioGroupItem,
  Result,
  ResultActions,
  ResultDescription,
  ResultIcon,
  ResultTitle,
  SectionItemTitle,
  StatusButton,
  type TimeSlotOption,
  timeZoneGroups,
  toWallTime,
  useHydrated,
  useMediaQuery,
  useMessageForm,
  type WeeklyHours,
} from "glowyx-ui";
import { ArrowLeftIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  duration as ourDuration,
  home as ourHome,
  labels as ourLabels,
  locale as ourLocale,
  ways as ourWays,
  type TalkWay,
} from "./contact-booking-data";
import { openBookings } from "./contact-booking-open";

type Times = readonly (string | TimeSlotOption)[];

export interface Booking extends Appointment {
  /**
   * The same whenever one visitor sends one time again, because no answer came, also after a reload: answer then
   * as you did the first time. In another tab it is a new one.
   */
  id: string;
  /** The visitor's own, for what you write to them. */
  timeZone: string;
  /** The `value` of how you talk. */
  way?: string | undefined;
  name: string;
  email: string;
  phone?: string | undefined;
  message?: string | undefined;
}

/** What your app says. Nothing, or an `href` alone, when the time is booked. */
export type BookingAnswer =
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing has booked it
  void | {
    /** Somebody else was faster. The visitor keeps what they wrote, and sees what is free close to it. */
    taken?: boolean | undefined;
    /** What is wrong with single fields: `{ email: "…" }`. */
    errors?: Record<string, string> | undefined;
    /** What is wrong with the whole. */
    message?: string | undefined;
    /** Where they can move or cancel it. */
    href?: string | undefined;
  };

const DAY = 24 * 60 * 60_000;
/** After this long nobody waits any more: for a booking, and for the free times around one that is gone. */
const PATIENCE = { book: 30_000, near: 4_000 };

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** What `ask` answers, or an error once `signal` is aborted or `ms` are over. Its own signal is aborted then too. */
const inTime = <Answer,>(
  ms: number,
  signal: AbortSignal,
  ask: (signal: AbortSignal) => Promise<Answer> | Answer,
) => {
  const own = new AbortController();
  const stop = () => own.abort();
  const timer = setTimeout(stop, ms);
  signal.addEventListener("abort", stop);
  return Promise.race([
    Promise.resolve(ask(own.signal)),
    new Promise<never>((_, fail) =>
      own.signal.addEventListener("abort", () => fail(new Error("No answer came in time"))),
    ),
  ]).finally(() => {
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
  });
};

/** Not `randomUUID`, which a page without https doesn't have. */
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

const day = [
  { start: "09:00", end: "12:30" },
  { start: "13:30", end: "17:00" },
];
const hours: WeeklyHours = {
  timeZone: ourHome.timeZone,
  week: { 1: [{ start: "14:00", end: "17:00" }], 2: day, 3: day, 4: day },
};

/**
 * Stands in for your calendar: the same days have the same times whenever somebody looks. Ask your server here
 * for what is free from `start` to `end`.
 */
const sampleTimes = async ({ start, end }: AppointmentRange): Promise<Times> => {
  await wait(500);
  const now = Date.now();
  return availableSpans(hours, { start, end }, { duration: ourDuration, now, notice: 24 * 60 })
    .map((span) => span.start)
    .filter((time) => ((Date.parse(time) / 1_800_000) * 37) % 11 < 6);
};

/**
 * Stands in for your app, and books nothing. The answer says so to everybody who tries it, for as long as this
 * function is there: put your own request in its place.
 */
const sampleBook: (booking: Booking) => Promise<BookingAnswer> = async () => {
  await wait(900);
};

export interface ContactBookingFormProps {
  /** All free times, where your server knows them already. `null` while they load. */
  times?: Times | null | undefined;
  /** The time on your server, for a page that is made for each visit. */
  now?: InstantLike | undefined;
  /** Asks for the free times of a month, when `times` isn't there. */
  getTimes?:
    | ((range: AppointmentRange, context: { signal: AbortSignal }) => Promise<Times> | Times)
    | undefined;
  /** Books it. What it throws counts as no answer, and so does half a minute without one. */
  book?:
    | ((
        booking: Booking,
        context: { signal: AbortSignal },
      ) => Promise<BookingAnswer> | BookingAnswer)
    | undefined;
  /**
   * The start of the name under which the `id` of a booking without an answer is kept until the tab is closed.
   * Nothing of who comes is kept. `null` keeps nothing: after a reload the same time has a new `id` then.
   */
  keepAs?: string | null | undefined;
  /** With whom, for the entry in the visitor's calendar. */
  host?: string | undefined;
  duration?: number | undefined;
  home?: { timeZone: string; place: string } | undefined;
  ways?: readonly TalkWay[] | undefined;
  locale?: string | undefined;
  /** The level of the heading above the times, one below the title of the section. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
}

/** A free time first, then who comes: the one part of the section that runs in the browser. */
export function ContactBookingForm({
  times,
  now,
  getTimes = sampleTimes,
  book = sampleBook,
  keepAs = "contact-booking",
  host = "",
  duration = ourDuration,
  home = ourHome,
  ways = ourWays,
  locale = ourLocale,
  headingLevel = 3,
  labels: ownLabels,
}: ContactBookingFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [step, setStep] = useState<"time" | "form" | "done">("time");
  /** What is marked among the times, and what the form is about. */
  const [marked, setMarked] = useState<Appointment | null>(null);
  const [time, setTime] = useState<(Appointment & { id: string }) | null>(null);
  /** The zone that somebody has chosen. Until then it is their own. */
  const [zone, setZone] = useState<string>();
  const [values, setValues] = useState<MessageFormValues>({});
  const [way, setWay] = useState(ways[0]?.value);
  /** What your app has refused, also where its list doesn't know it yet. */
  const [gone, setGone] = useState<readonly number[]>([]);
  const [near, setNear] = useState<readonly Appointment[]>([]);
  /** One time has one id here, however often it is sent, and whatever was tried in between. */
  const [visit] = useState(newId);
  // The same time with somebody else is another talk.
  const open = openBookings(keepAs && [keepAs, host].filter(Boolean).join("-"));
  /** The bookings that were sent and got no answer: each may stand, and nobody here knows. */
  const [unsure, setUnsure] = useState<readonly string[]>([]);
  const isUnsure = time !== null && unsure.includes(time.id);
  /** What your app has booked. */
  const [booked, setBooked] = useState<Booking & { href?: string | undefined }>();

  const root = useRef<HTMLDivElement>(null);
  const picker = useRef<AppointmentPickerActions>(null);
  /** Where the focus has to go once the page has changed. */
  const next = useRef<"form" | "time" | "taken" | null>(null);
  useEffect(() => {
    const find = (what: string) => root.current?.querySelector<HTMLElement>(what);
    const goal =
      next.current === "form"
        ? find("[data-chosen]")
        : next.current === "taken"
          ? find("[data-taken]")
          : next.current === "time" &&
            (find("[data-slot=time-slot][data-checked]") ??
              find("[data-slot=appointment-picker-heading]"));
    if (!goal) return;
    next.current = null;
    goal.focus();
  });
  /** What stands in the place of the form once a time is booked. */
  const done = useRef<HTMLElement>(null);
  useEffect(() => {
    if (step !== "done") return;
    // Result leaves the page where it is while any of it is seen. Below a long form that would be its end alone.
    const frame = requestAnimationFrame(() => {
      const result = done.current;
      if (result && result.getBoundingClientRect().top < 0) result.scrollIntoView?.();
    });
    return () => cancelAnimationFrame(frame);
  }, [step]);
  // A time that is gone may still be in the list that your server gave.
  useEffect(() => {
    if (gone.length > 0) picker.current?.refresh();
  }, [gone]);

  // By the window, as it has to be known before anything is measured. The month begins where it has room.
  const isWide = useMediaQuery("(min-width: 40rem)", { server: true });
  // Only the browser knows where the visitor is.
  const isHydrated = useHydrated();
  const viewer = zone ?? (isHydrated ? localTimeZone() : home.timeZone);

  const free = (list: Times) =>
    list.filter((one) => !gone.includes(epochOf(typeof one === "string" ? one : one.start)));

  /** Up to four free times around one that is gone, the earliest first. */
  const freeNear = async (at: number, signal: AbortSignal): Promise<Appointment[]> => {
    const now = Date.now();
    const range = {
      start: new Date(Math.max(now, at - 7 * DAY)).toISOString(),
      end: new Date(at + 14 * DAY).toISOString(),
    };
    const list = times ?? (await getTimes(range, { signal }));
    const from = ({ start }: Appointment) => epochOf(start);
    return free(list)
      .map((one) => (typeof one === "string" ? { start: one } : one))
      .filter((one) => !one.disabled && one.seats !== 0 && from(one) > now && from(one) !== at)
      .sort((a, b) => Math.abs(from(a) - at) - Math.abs(from(b) - at))
      .slice(0, 4)
      .sort((a, b) => from(a) - from(b))
      .map((one) => ({
        start: one.start,
        end: one.end ?? new Date(from(one) + duration * 60_000).toISOString(),
      }));
  };

  /** "2:30 PM", and with the weekday where it is another one than in the visitor's own zone. */
  const clockOf = (start: string, timeZone: string) => {
    const wall = toWallTime(start, timeZone);
    const isOther = wall.slice(0, 10) !== toWallTime(start, viewer).slice(0, 10);
    return formatDate(wall, {
      locale,
      parts: { hour: "numeric", minute: "2-digit", ...(isOther && { weekday: "long" }) },
    });
  };

  const form = useMessageForm(
    async ({ name = "", email = "", phone, message }, { signal }) => {
      if (!time) return { ok: false };
      // Nothing has left the page in this case, so that much is sure.
      if (!navigator.onLine) return { ok: false, message: labels.offline };
      const booking = { ...time, timeZone: viewer, way, name, email, phone, message };
      const at = epochOf(time.start);
      // Whoever comes back to an open page the next day has the form of yesterday before them.
      const isOver = at <= Date.now();
      let answer: BookingAnswer = { taken: true };
      if (!isOver) {
        open.begin(at, time.id);
        try {
          answer = await inTime(PATIENCE.book, signal, (own) => book(booking, { signal: own }));
        } catch (error) {
          setUnsure((last) => [...last, time.id]);
          throw error;
        }
      }
      open.end(at);
      setUnsure((last) => last.filter((id) => id !== time.id));
      if (answer?.taken) {
        setGone((last) => [...last, at]);
        // Without them the way back to all times is still there.
        setNear(await inTime(PATIENCE.near, signal, (own) => freeNear(at, own)).catch(() => []));
        next.current = "taken";
        const clock = clockOf(time.start, viewer);
        const said = isOver ? labels.past(clock) : labels.taken(clock, isUnsure);
        return { ok: false, message: answer.message ?? said };
      }
      setNear([]);
      setBooked({ ...booking, href: answer?.href });
      return answer && { errors: answer.errors, message: answer.message };
    },
    { failedMessage: labels.failed, onSent: () => setStep("done") },
  );
  const isPending = form.status === "pending";

  const write = (one: Appointment, parts: object) => {
    const start = toWallTime(one.start, viewer);
    const end = one.end ? toWallTime(one.end, viewer) : "";
    const how = { locale, parts: { ...parts, hour: "numeric", minute: "2-digit" } } as const;
    // Where the clocks go back in between, the end would be written as before the start.
    return end > start ? formatDateRange({ start, end }, how) : formatDate(start, how);
  };
  const whole = { weekday: "long", day: "numeric", month: "long" };
  /** Whose clock it is, and what yours shows. */
  const clocks = ({ start }: Appointment) => {
    const { zones } = labels.picker;
    const [group] = timeZoneGroups({ zones: [viewer], at: start, locale, labels: zones });
    const { city = viewer, offsetLabel = "" } = group?.items[0] ?? {};
    const isSame = toWallTime(start, viewer) === toWallTime(start, home.timeZone);
    const own = labels.clock(city, offsetLabel);
    return isSame ? own : `${own}, ${labels.ours(clockOf(start, home.timeZone), home.place)}`;
  };

  const take = (chosen: Appointment) => {
    form.reset();
    setNear([]);
    setMarked(chosen);
    const at = epochOf(chosen.start);
    const sent = open.find(at);
    // Sent before the page was loaded again, and nobody knows how it ended.
    if (sent) setUnsure((last) => [...last, sent]);
    setTime({ ...chosen, id: sent ?? `${visit}${at}` });
    setStep("form");
    next.current = "form";
  };

  if (step === "done" && booked) {
    const isSample = book === sampleBook;
    return (
      <Result
        ref={done}
        size="md"
        status={isSample ? "info" : "success"}
        // The title says it already.
        statusLabel={null}
        focusOnMount
        className="mx-0 max-w-none scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)] items-start text-start"
      >
        <ResultIcon />
        {/* The note on the sample goes by itself once you pass a `book` of your own. */}
        <ResultTitle render={<SectionItemTitle size="lg" />} className="mt-4 px-0">
          {isSample ? "Nothing is booked. This is a sample" : labels.booked}
        </ResultTitle>
        <ResultDescription>
          {isSample ? (
            <>
              No request has left this page, and nobody was told. Your own request belongs in the
              function <code>sampleBook</code> in{" "}
              <code className="wrap-anywhere">contact-booking-form.tsx</code>.
            </>
          ) : (
            labels.next(booked.email)
          )}
        </ResultDescription>
        <DescriptionList
          layout="side"
          termWidth="6rem"
          className="mt-6 w-full"
          items={[
            {
              id: "when",
              term: labels.when,
              value: (
                <>
                  <span className="block font-medium">
                    {write(booked, { ...whole, year: "numeric" })}
                  </span>
                  <span className="block text-muted-foreground">{clocks(booked)}</span>
                </>
              ),
            },
            ...ways
              .filter(({ value }) => value === booked.way)
              .map(({ label }) => ({ id: "where", term: labels.where, value: label })),
          ]}
        />
        <ResultActions className="mt-6 justify-start">
          <AddToCalendar
            variant="outline"
            fileName="talk"
            event={{
              // The same time is the same entry, however often somebody adds it.
              id: `talk-${epochOf(booked.start)}`,
              title: isSample ? `Sample, not booked: ${labels.event(host)}` : labels.event(host),
              start: booked.start,
              end: booked.end,
            }}
            labels={{
              add: labels.addToCalendar,
              saved: labels.calendarSaved,
              over: labels.over,
            }}
          />
          {booked.href && (
            <Link href={booked.href} standalone className="font-medium">
              {labels.manage}
            </Link>
          )}
        </ResultActions>
      </Result>
    );
  }

  const asksPhone = ways.some(({ value, asksPhone }) => asksPhone && value === way);
  return (
    <div ref={root} className="min-w-0">
      <AppointmentPicker
        aria-label={labels.times}
        // Kept while the form is open, so that the way back leads to the same day at once.
        hidden={step !== "time"}
        actionsRef={picker}
        slots={times === undefined ? undefined : times && free(times)}
        getSlots={async (range, context) => free(await getTimes(range, context))}
        value={marked}
        onValueChange={setMarked}
        onConfirm={take}
        timeZone={viewer}
        onTimeZoneChange={setZone}
        now={now}
        duration={duration}
        locale={locale}
        layout={isWide ? "columns" : "strip"}
        labels={{ ...labels.picker, timeZone: labels.zoneName }}
      >
        <div className="mb-4 flex min-w-0 flex-wrap items-center gap-x-3 border-border border-b pb-3">
          <p aria-hidden="true" className="font-medium text-sm">
            {labels.zone}
          </p>
          <AppointmentPickerZone pinned={["local", home.timeZone]} />
        </div>
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 @lg/appointment-picker:grid-cols-[auto_minmax(0,1fr)]">
          <AppointmentPickerCalendar />
          <AppointmentPickerSlots layout="grid" group="none" headingLevel={headingLevel} />
        </div>
      </AppointmentPicker>

      {step === "form" && time && (
        <div className="flex min-w-0 flex-col items-start gap-6 *:max-w-full">
          <Button
            variant="ghost"
            size="sm"
            className="-ms-3"
            disabled={isPending}
            onClick={() => {
              setStep("time");
              next.current = "time";
            }}
          >
            <ArrowLeftIcon aria-hidden="true" className="rtl:-scale-x-100" />
            {labels.back}
          </Button>
          <div>
            <SectionItemTitle
              size="lg"
              data-chosen=""
              tabIndex={-1}
              className="scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+5rem)] rounded-sm outline-none focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-4"
            >
              {write(time, whole)}
            </SectionItemTitle>
            <p className="mt-1 text-muted-foreground">{clocks(time)}</p>
          </div>
          <Form
            aria-label={labels.form}
            errors={form.errors}
            onFormSubmit={form.submit}
            className="w-full gap-6"
          >
            {ways.length > 1 && (
              <Field name="way" className="min-w-0">
                <Fieldset
                  render={
                    <RadioGroup value={way} onValueChange={(chosen) => setWay(String(chosen))} />
                  }
                  className="flex flex-wrap gap-x-6 gap-y-0"
                >
                  <FieldsetLegend className="mb-1 w-full">{labels.way}</FieldsetLegend>
                  {ways.map(({ value, label }) => (
                    <FieldItem key={value}>
                      <FieldLabel className="py-2 font-normal">
                        <RadioGroupItem value={value} />
                        <span className="wrap-anywhere min-w-0">{label}</span>
                      </FieldLabel>
                    </FieldItem>
                  ))}
                </Fieldset>
              </Field>
            )}
            <MessageFormFields
              fields={[
                "name",
                "email",
                ...(asksPhone ? [{ name: "phone", required: true }] : []),
                { name: "message", required: false, props: { rows: 3 } },
              ]}
              values={values}
              onValuesChange={setValues}
              labels={labels.fields}
            />
            {form.message && (
              <Alert variant={near.length > 0 ? "warning" : "error"} appearance="soft">
                <p data-taken="" tabIndex={-1} className="rounded-sm outline-none">
                  {form.message}
                </p>
                {near.length > 0 && (
                  <>
                    <p className="mt-3 mb-2 font-medium">{labels.near}</p>
                    <ul className="flex flex-wrap gap-2">
                      {near.map((one) => (
                        <li key={one.start}>
                          <Button size="sm" variant="outline" onClick={() => take(one)}>
                            {write(one, { weekday: "short", day: "numeric", month: "short" })}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </Alert>
            )}
            <FormActions>
              <StatusButton type="submit" size="lg" status={isPending ? "pending" : "idle"}>
                {labels.book}
              </StatusButton>
              {!isUnsure && (
                <p className="wrap-break-word min-w-0 flex-1 basis-56 text-pretty text-muted-foreground text-sm max-sm:basis-auto">
                  {labels.notYet}
                </p>
              )}
            </FormActions>
          </Form>
        </div>
      )}
    </div>
  );
}

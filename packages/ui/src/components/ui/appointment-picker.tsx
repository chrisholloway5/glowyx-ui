"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { CalendarCheckIcon, CalendarIcon, GlobeIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type AppointmentView, useAppointmentView } from "../../hooks/use-appointment-view.js";
import {
  type DateLabels,
  type DateSettings,
  DateSettingsProvider,
  useDateSettings,
} from "../../hooks/use-date-settings.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { AppointmentRange } from "../../lib/appointment-days.js";
import { formatDate, formatDateRange, formatTimeOfDay } from "../../lib/date-format.js";
import { daysOfMonth, type PlainDate } from "../../lib/date-utils.js";
import type { FieldSize } from "../../lib/field-styles.js";
import {
  epochOf,
  type InstantLike,
  type TimeZoneId,
  timeZoneLabel,
  toWallTime,
} from "../../lib/time-zone.js";
import { Calendar, type CalendarProps } from "./calendar.js";
import { DateStrip } from "./date-strip.js";
import { FormValue } from "./form-value.js";
import { Skeleton } from "./skeleton.js";
import {
  type TimeSlotOption,
  TimeSlots,
  type TimeSlotsOwnProps,
  type TimeSlotsProps,
} from "./time-slots.js";
import { TimeZoneSelect, type TimeZoneSelectProps, timeZoneGroups } from "./time-zone-select.js";

export type { AppointmentRange };

/** The time that somebody has chosen. Both ends are moments. */
export interface Appointment {
  /** As your slot has it, such as `"2026-12-24T14:00:00Z"`. */
  start: string;
  /** The slot's own end, else `duration` after its start. Left out where nothing says how long it takes. */
  end?: string | undefined;
}

export interface AppointmentPickerLabels extends DateLabels {
  /** The name of the days. Default "Day". */
  day: string;
  /** The name of the times. Default "Time". */
  time: string;
  /** The name of the select for the time zone. Default "Time zone". */
  timeZone: string;
  /** What that select says while it is empty. Default "Search a city or country". */
  findZone: string;
  /** The name of the button that opens its list. Default "Show options". */
  showZones: string;
  /** Said of a day. Default "5 free times", and "no free times" for 0. */
  free: (count: number) => string;
  /** Said when a day opens. Default "5 free times on Thursday 24 December". */
  freeOn: (count: number, date: string) => string;
  /** In place of the times, for one day or for several. Default "No free times on 1–31 December 2026." */
  none: (days: string) => string;
  /** When the first free day isn't in the first month. Default "Nothing is free before Monday 4 January." */
  opening: (date: string) => string;
  /** Where the zone can't be changed. Default "Times in London (GMT)". */
  zone: (name: string) => string;
  /** The choice in words. Default "Thursday 24 December 2026, 14:00–14:30 (CET)". */
  chosen: (when: string, zone: string) => string;
  /** Default "No time chosen yet". */
  notChosen: string;
  /** While `reserve` is on its way. Default "Keeping 14:00 for you". */
  holding: (time: string) => string;
  /** `error` is what `reserve` threw. Default "14:00 couldn't be kept for you. Choose another time." */
  refused: (time: string, error: unknown) => string;
  /** The words of TimeSlots, such as those of its buttons. */
  slots: TimeSlotsProps["labels"];
  /** Those of TimeZoneSelect. */
  zones: TimeZoneSelectProps["labels"];
}

const english = {
  day: "Day",
  time: "Time",
  timeZone: "Time zone",
  findZone: "Search a city or country",
  showZones: "Show options",
  free: (count) => (count ? `${count} free ${count === 1 ? "time" : "times"}` : "no free times"),
  freeOn: (count, date) => `${count} free ${count === 1 ? "time" : "times"} on ${date}`,
  none: (days) => `No free times on ${days}.`,
  opening: (date) => `Nothing is free before ${date}.`,
  zone: (name) => `Times in ${name}`,
  chosen: (when, zone) => `${when} (${zone})`,
  notChosen: "No time chosen yet",
  holding: (time) => `Keeping ${time} for you`,
  refused: (time) => `${time} couldn't be kept for you. Choose another time.`,
  slots: undefined,
  zones: undefined,
} satisfies Partial<AppointmentPickerLabels>;

type OwnLabels = {
  [Name in keyof AppointmentPickerLabels]?: AppointmentPickerLabels[Name] | undefined;
};

/** The settings that hold here, with the words that only this piece has. A provider hands them on. */
function useSettings({ labels, ...own }: DateSettings & { labels?: OwnLabels | undefined } = {}) {
  const settings = useDateSettings({ ...own, labels: labels as DateSettings["labels"] });
  return { settings, words: { ...english, ...settings.labels } as AppointmentPickerLabels };
}

type Slots = readonly (string | TimeSlotOption)[];

export interface AppointmentPickerActions {
  /** Asks again for the times in view, such as when somebody else was faster. */
  refresh: () => void;
}

export interface AppointmentPickerOwnProps
  extends Pick<DateSettings, "locale" | "weekStartsOn" | "hourCycle" | "now"> {
  /**
   * Asks your server for the times that begin in a range of moments. It runs for a month at a time,
   * with a day more at either end. `signal` is aborted when nobody waits for the answer any more.
   */
  getSlots?:
    | ((range: AppointmentRange, context: { signal: AbortSignal }) => Promise<Slots> | Slots)
    | undefined;
  /** All free times, when you have them already. `null` while they load. */
  slots?: Slots | null | undefined;
  /** The chosen time, when you keep it yourself. `null` is none. */
  value?: Appointment | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default none. */
  defaultValue?: Appointment | null | undefined;
  /** Runs with the chosen time, and with `null` when it is taken in the meantime. */
  onValueChange?: ((value: Appointment | null) => void) | undefined;
  /** Whose clock the times are written in. Without `onTimeZoneChange` it is fixed. */
  timeZone?: TimeZoneId | undefined;
  /** The zone at the start, when you don't keep it yourself. Default: the reader's own. */
  defaultTimeZone?: TimeZoneId | undefined;
  /** Runs when somebody chooses another zone. */
  onTimeZoneChange?: ((timeZone: TimeZoneId) => void) | undefined;
  /** How long it takes in minutes, for times without an `end` of their own. */
  duration?: number | undefined;
  /** The first day that can be booked. Default: today. */
  min?: PlainDate | undefined;
  /** The last one. */
  max?: PlainDate | undefined;
  /** A month beside the times, a month above them, or one week above them. Default `"columns"`. */
  layout?: "columns" | "stacked" | "strip" | undefined;
  /**
   * Holds a time on your server while a form is filled in. `onValueChange` waits for its promise.
   * `signal` is aborted when the time isn't wanted any more: let it go then. A time that is held stays so
   * until another one is held in its place.
   */
  reserve?: ((value: Appointment, context: { signal: AbortSignal }) => unknown) | undefined;
  /** Puts a button beside the chosen time. With a promise it turns until that is done. */
  onConfirm?: ((value: Appointment) => unknown) | undefined;
  /** Gets what `getSlots` or `reserve` threw. Without it, that goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** The size of the days and the times. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The name that the start is submitted under. In a Field, set it there. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Holds the form back without a time. Default `false`. */
  required?: boolean | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The time can be read and not changed, as after booking. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks it as wrong. In a Field, use the Field's `invalid`. */
  invalid?: boolean | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?: OwnLabels | undefined;
  /** Gets `refresh`. */
  actionsRef?: Ref<AppointmentPickerActions> | undefined;
  /** The parts, laid out by you. Default: all four in one card. */
  children?: ReactNode | undefined;
}

export type AppointmentPickerProps = AppointmentPickerOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof AppointmentPickerOwnProps>;

/** Below this width of the window a press on a day leads to its times: they are likely out of view. */
const SMALL = 640;

type View = AppointmentView<TimeSlotOption>;

interface PickerContextValue {
  words: AppointmentPickerLabels;
  layout: NonNullable<AppointmentPickerOwnProps["layout"]>;
  size: FieldSize;
  disabled: boolean;
  readOnly: boolean;
  max: PlainDate | undefined;
  view: View;
  /** The times of the open day, with the one that is the reader's own. */
  slots: View["slots"];
  value: Appointment | null;
  /** The time that `reserve` is asked for. */
  pending: Appointment | null;
  problem: string;
  now: number | null;
  zone: TimeZoneId;
  /** Not there when the zone is fixed. */
  changeZone: ((zone: TimeZoneId) => void) | undefined;
  write: (date: PlainDate) => string;
  /** How many times are free on the open day. */
  countText: (count: number) => string;
  /** Which days have none. */
  noneText: string;
  choose: (start: string | null) => void;
  confirm: ((start: string) => unknown) | undefined;
  duration: number | undefined;
  /** The last press: how many there were, and what comes after it. */
  pressed: { count: number; next: Next };
  follow: (next: Next) => void;
}

/** What a press on a small screen leads to, or one on a button that is gone then. */
type Next = "stay" | "times" | "first time";

const PickerContext = createContext<PickerContextValue | null>(null);

function usePicker(part: string): PickerContextValue {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`Glowyx UI: ${part} must stand inside an AppointmentPicker.`);
  return picker;
}

/** The moment, or NaN for what is none. */
function momentOf(start: string | undefined): number {
  try {
    return start === undefined ? Number.NaN : epochOf(start);
  } catch {
    return Number.NaN;
  }
}

const isSame = (a: Appointment | null, b: Appointment | null) =>
  a?.start === b?.start && a?.end === b?.end;

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;
/** Keeps a part from taking itself for the one control of the Field around the picker. */
const Apart = ({ children }: { children: ReactNode }) => (
  <BaseField.Root render={contentsOnly}>{children}</BaseField.Root>
);

/**
 * Books a time: a day, one of its free times, and the time zone these are written in. Name it with an
 * `aria-label`, or put it in a Field. Every other prop goes to the element around it.
 */
export const AppointmentPicker = forwardRef<HTMLDivElement, AppointmentPickerProps>(
  function AppointmentPicker(
    {
      getSlots,
      slots: givenSlots,
      value: ownValue,
      defaultValue = null,
      onValueChange,
      timeZone: ownZone,
      defaultTimeZone = null,
      onTimeZoneChange,
      duration,
      min,
      max,
      layout = "columns",
      reserve,
      onConfirm,
      onError = console.error,
      size = "md",
      locale,
      weekStartsOn,
      hourCycle,
      now: serverNow,
      name,
      form,
      required = false,
      disabled = false,
      readOnly = false,
      invalid = false,
      labels,
      actionsRef,
      className,
      children,
      "aria-label": label,
      "aria-labelledby": labelledBy,
      "aria-describedby": describedBy,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLDivElement>(null);
    useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
    const { key: resets, ref } = useFormReset(root);
    const own = { locale, weekStartsOn, hourCycle, now: serverNow };
    const { settings, words } = useSettings({ ...own, labels });
    const { announce, region } = useAnnounce();

    const [heldZone, setZone] = useResetValue<TimeZoneId | null>(resets, ownZone, defaultTimeZone);
    const zone = heldZone ?? settings.timeZone;
    const now = useNow({ now: settings.now });
    const [held, setHeld] = useResetValue(resets, ownValue, defaultValue, isSame);
    const chosenAt = momentOf(held?.start);
    const value = Number.isNaN(chosenAt) ? null : held;
    const chosenDay = value && toWallTime(chosenAt, zone).slice(0, 10);

    const view = useAppointmentView<TimeSlotOption>({
      slots: givenSlots,
      load: getSlots,
      ...{ onError, min, max, now, chosenDay },
      timeZone: zone,
      today: now === null ? null : toWallTime(now, zone).slice(0, 10),
      unit: layout === "strip" ? "week" : "month",
      weekStartsOn: settings.weekStartsOn,
      system: settings.system,
    });
    const { day, empty, opening } = view;

    const [pending, setPending] = useState<Appointment | null>(null);
    const [problem, setProblem] = useState("");
    /** The start of the time that is held for this reader. */
    const [kept, setKept] = useState<string | null>(null);
    /** Ends the hold that is on its way, and the one that stands. */
    const asking = useRef<AbortController | null>(null);
    const holding = useRef<AbortController | null>(null);

    let { slots } = view;
    const isOwn = readOnly || kept === value?.start;
    const listed = slots.find(({ at }) => at === chosenAt);
    if (value && isOwn && chosenDay === day && !listed?.isFree) {
      // The server counts it as taken, and so it is: by the one who reads this.
      const free = { at: chosenAt, isFree: true, disabled: false, seats: undefined };
      const others = slots.filter((slot) => slot !== listed);
      slots = [...others, { ...listed, ...value, ...free }].sort((a, b) => a.at - b.at);
    }

    const calendar = settings.system?.id;
    const write = (date: PlainDate) =>
      formatDate(date, {
        ...{ locale: settings.locale, calendar },
        parts: { weekday: "long", day: "numeric", month: "long" },
      });
    const countText = (count: number) =>
      [opening && words.opening(write(opening)), day && words.freeOn(count, write(day))]
        .filter(Boolean)
        .join(" ");
    const noneText = words.none(
      empty
        ? formatDateRange(empty, { locale: settings.locale, calendar, dateStyle: "long" })
        : write(day ?? "2026-01-01"),
    );

    const [pressed, setPressed] = useState<PickerContextValue["pressed"]>({
      count: 0,
      next: "stay",
    });
    const follow = (next: Next) => setPressed(({ count }) => ({ count: count + 1, next }));
    const speak = useStableCallback(() => {
      // What still loads is said by the times, when they are there.
      if (view.state !== "ready") return;
      const count = slots.filter(({ isFree }) => isFree).length;
      announce(count > 0 ? countText(count) : noneText);
    });
    useEffect(() => {
      if (pressed.count > 0) speak();
    }, [pressed, speak]);

    const appointmentAt = (start: string): Appointment => {
      const { at, end } = slots.find((slot) => slot.start === start) ?? { at: momentOf(start) };
      const last = end ?? (duration && new Date(at + duration * 60_000).toISOString());
      return { start, ...(last && { end: last }) };
    };
    const commit = (next: Appointment | null) => {
      setHeld(next);
      onValueChange?.(next);
    };
    /** Takes back what is asked for just now. */
    const stopAsking = () => {
      asking.current?.abort();
      asking.current = null;
      setPending(null);
      setProblem("");
    };
    const letGo = () => {
      stopAsking();
      holding.current?.abort();
      holding.current = null;
      setKept(null);
    };
    // The page may have rendered anew by the time that the server answers.
    const keep = useStableCallback((next: Appointment) => {
      // Not before: when the new time is refused, the last one is still held for them.
      holding.current?.abort();
      holding.current = asking.current;
      asking.current = null;
      setPending(null);
      setKept(next.start);
      commit(next);
    });
    const refuse = useStableCallback((next: Appointment, error: unknown) => {
      const time = formatTimeOfDay(toWallTime(next.start, zone), settings);
      const text = words.refused(time, error);
      asking.current = null;
      setPending(null);
      setProblem(text);
      announce(text);
      onError(error);
      view.refresh();
    });
    const choose = (start: string | null) => {
      const next = start === null ? null : appointmentAt(start);
      if (!next || !reserve) {
        letGo();
        commit(next);
        return;
      }
      stopAsking();
      // Back to the one that is theirs already. A server would say that it is taken.
      if (kept !== null && kept === start && value?.start === start) return;
      const asked = new AbortController();
      const { signal } = asked;
      asking.current = asked;
      setPending(next);
      new Promise((resolve) => resolve(reserve(next, { signal }))).then(
        () => signal.aborted || keep(next),
        (error: unknown) => signal.aborted || refuse(next, error),
      );
    };
    // A hold that stands outlives the picker, as the form may take its place.
    useEffect(() => () => asking.current?.abort(), []);
    const startAgain = useStableCallback(letGo);
    useEffect(() => {
      if (resets > 0) startAgain();
    }, [resets, startAgain]);
    useImperativeHandle(actionsRef, () => ({ refresh: view.refresh }), [view.refresh]);

    const focusRef = useMemo<RefObject<HTMLElement | null>>(
      () => ({
        get current() {
          const find = (what: string) => root.current?.querySelector<HTMLElement>(what);
          return (
            find("[data-slot=time-slot][tabindex='0']") ??
            find("[data-slot=time-slot]:not([data-disabled])") ??
            find(":is([data-slot=calendar-day],[data-slot=date-strip-day])[tabindex='0']") ??
            null
          );
        },
      }),
      [],
    );

    const picker: Omit<PickerContextValue, "disabled"> = {
      ...{ words, layout, size, readOnly, max, duration, view, slots, value, pending, problem },
      ...{ now, zone, write, countText, noneText, choose, pressed, follow },
      changeZone:
        ownZone !== undefined && !onTimeZoneChange
          ? undefined
          : (next) => {
              setZone(next);
              onTimeZoneChange?.(next);
              follow("stay");
            },
      confirm:
        onConfirm &&
        ((start) => {
          const answer = onConfirm(appointmentAt(start));
          if (typeof (answer as Promise<unknown> | undefined)?.then !== "function") return answer;
          return Promise.resolve(answer).catch((error) => {
            // Somebody else may have been faster.
            view.refresh();
            throw error;
          });
        }),
    };

    return (
      <div
        {...props}
        ref={ref}
        data-slot="appointment-picker"
        data-layout={layout}
        data-size={size}
        data-readonly={readOnly ? "" : undefined}
        className={cn(
          // A container has no width of its own: without this one, it is 0 wide in a parent that shrinks to fit.
          "@container/appointment-picker relative w-full min-w-0 text-foreground [contain-intrinsic-inline-size:min(20rem,75vw)]",
          children === undefined && [
            "rounded-(--glowyx-appointment-picker-radius,--theme(--radius-lg)) border border-border bg-card text-card-foreground shadow-xs has-[>[data-invalid]]:border-destructive forced-colors:has-[>[data-invalid]]:border-2 forced-colors:has-[>[data-invalid]]:border-dashed",
            layout === "columns" ? "max-w-xl" : "max-w-md",
          ],
          className,
        )}
      >
        <DateSettingsProvider {...own} timeZone={zone} labels={labels as DateSettings["labels"]}>
          <FormValue
            value={value?.start ?? null}
            {...{ name, form, required, disabled, readOnly, focusRef }}
          >
            {(field) => (
              <PickerContext.Provider value={{ ...picker, disabled: field.disabled }}>
                {/* biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out like this */}
                <div
                  role="group"
                  data-slot="appointment-picker-group"
                  aria-label={labelledBy ? undefined : label}
                  aria-labelledby={labelledBy ?? (label ? undefined : field["aria-labelledby"])}
                  aria-describedby={
                    [field["aria-describedby"], describedBy].filter(Boolean).join(" ") || undefined
                  }
                  data-invalid={invalid || field.invalid ? "" : undefined}
                  className="contents"
                  onFocus={field.onFocus}
                  onBlur={field.onBlur}
                >
                  {children ?? <AppointmentPickerCard />}
                </div>
              </PickerContext.Provider>
            )}
          </FormValue>
        </DateSettingsProvider>
        {region}
      </div>
    );
  },
);

/** The four parts in one card. */
function AppointmentPickerCard() {
  const { layout, view } = usePicker("AppointmentPickerCard");
  const { day, state } = view;
  const scroller = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: with them other times are in it
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    // By hand, as scrollIntoView moves the page too.
    const frame = box.getBoundingClientRect();
    const chosen = box
      .querySelector("[data-slot=time-slot][data-checked]")
      ?.getBoundingClientRect();
    if (chosen) box.scrollTop += chosen.top - frame.top - (frame.height - chosen.height) / 2;
    else box.scrollTop = 0;
  }, [day, state]);
  const isBeside = layout === "columns";
  return (
    <>
      <div
        data-slot="appointment-picker-body"
        className={cn("flex flex-col", isBeside && "@lg/appointment-picker:flex-row")}
      >
        <div
          data-slot="appointment-picker-days"
          className={cn(
            "flex min-w-0 flex-1 justify-center p-(--glowyx-appointment-picker-pad,--spacing(4))",
            // The row of days has room of its own for its rings.
            layout === "strip" && "px-1.5 pt-2 pb-1",
          )}
        >
          <AppointmentPickerCalendar />
        </div>
        <div
          data-slot="appointment-picker-times"
          className={cn(
            "relative border-border border-t",
            isBeside &&
              "@lg/appointment-picker:w-50 @lg/appointment-picker:shrink-0 @lg/appointment-picker:border-s @lg/appointment-picker:border-t-0",
          )}
        >
          <div
            ref={scroller}
            data-slot="appointment-picker-scroller"
            className={cn(
              "p-(--glowyx-appointment-picker-pad,--spacing(4))",
              // Never higher than the month beside it, however many times there are.
              isBeside &&
                "@lg/appointment-picker:absolute @lg/appointment-picker:inset-0 @lg/appointment-picker:overflow-y-auto @lg/appointment-picker:overscroll-contain @lg/appointment-picker:pt-5.5",
            )}
          >
            <AppointmentPickerSlots />
          </div>
        </div>
      </div>
      <div
        data-slot="appointment-picker-footer"
        className="flex flex-wrap items-center gap-x-4 gap-y-2 border-border border-t px-(--glowyx-appointment-picker-pad,--spacing(4)) py-3"
      >
        <AppointmentPickerZone />
        <AppointmentPickerSummary />
      </div>
    </>
  );
}

export type AppointmentPickerCalendarOwnProps = Pick<CalendarProps, "marks" | "renderDay">;

export type AppointmentPickerCalendarProps = AppointmentPickerCalendarOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange">;

/** A day with free times is softly filled. One without is faint, and not struck through as if it had had some. */
const dayClasses = {
  month: {
    free: "[&_[data-slot=calendar-day-cell]:not([data-selected],[data-unavailable])>[data-slot=calendar-day]]:bg-(--glowyx-appointment-picker-free-fill,--theme(--color-primary))/10 [&_[data-slot=calendar-day-cell]:not([data-selected],[data-unavailable])>[data-slot=calendar-day]:hover]:bg-(--glowyx-appointment-picker-free-fill,--theme(--color-primary))/20",
    none: "[&_[data-slot=calendar-day-number]]:no-underline",
  },
  week: {
    free: "[&_[data-slot=date-strip-cell]:not([data-selected],[data-unavailable])>[data-slot=date-strip-tile]]:bg-(--glowyx-appointment-picker-free-fill,--theme(--color-primary))/10 [&_[data-slot=date-strip-cell]:not([data-selected],[data-unavailable])>[data-slot=date-strip-tile]:hover]:bg-(--glowyx-appointment-picker-free-fill,--theme(--color-primary))/20",
    // The row has the next days beside those in view. A filled one would show as a line at the edge.
    none: "[&_[data-slot=date-strip-number]]:no-underline [&_[data-slot=date-strip-scroller]]:[mask-image:linear-gradient(to_right,transparent_0.5rem,#000_0.5625rem,#000_calc(100%-0.5625rem),transparent_calc(100%-0.5rem))]",
  },
};

/** The days: a month, or a week with the layout `"strip"`. Each says how many free times it has. */
export const AppointmentPickerCalendar = forwardRef<HTMLDivElement, AppointmentPickerCalendarProps>(
  function AppointmentPickerCalendar({ className, ...props }, ref) {
    const picker = usePicker("AppointmentPickerCalendar");
    const { words, layout, view, follow, size, max, disabled, readOnly } = picker;
    const { settings } = useSettings();
    const { page, day, first } = view;
    const states = page ? [page.start, page.end].map(view.stateOn) : ["loading"];
    const isKnown = states.every((state) => state === "ready");
    const isWeek = layout === "strip";
    const classes = dayClasses[isWeek ? "week" : "month"];
    const press = (date: PlainDate) => {
      view.open(date);
      follow("times");
    };
    const turn = (date: PlainDate) => {
      view.turn(date);
      follow("stay");
    };
    const shared = {
      ...{ size, max, disabled, readOnly },
      value: day,
      // An appointment that is over can still be looked at.
      min: (day && first && day < first ? day : first) ?? undefined,
      isDateDisabled: (date: PlainDate) =>
        view.stateOn(date) === "error" || view.countOn(date) === 0,
      getDayDescription: (date: PlainDate) => {
        const count = view.countOn(date);
        return count === null ? undefined : words.free(count);
      },
      "aria-label": words.day,
      "aria-busy": states.includes("loading") || undefined,
      ...props,
      className: cn(isKnown && classes.free, classes.none, className),
    };
    return (
      <Apart>
        {isWeek ? (
          <DateStrip
            ref={ref}
            {...shared}
            onValueChange={press}
            onPageChange={({ start }) => turn(start)}
          />
        ) : (
          <Calendar
            ref={ref}
            {...shared}
            month={view.month ?? undefined}
            onMonthChange={(month) => {
              const days = (settings.system?.daysOfMonth ?? daysOfMonth)(month);
              turn(days[0] as PlainDate);
            }}
            showOutsideDays={false}
            // A second press on the open day leaves it open.
            onValueChange={(date) => press((date ?? day) as PlainDate)}
          />
        )}
      </Apart>
    );
  },
);

export interface AppointmentPickerSlotsOwnProps
  extends Pick<TimeSlotsOwnProps, "group" | "layout" | "showTaken"> {
  /** The level of the heading with the day. Default `3`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
}

export type AppointmentPickerSlotsProps = AppointmentPickerSlotsOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof AppointmentPickerSlotsOwnProps | "children">;

/** The free times of the open day under its name, or why there are none. */
export const AppointmentPickerSlots = forwardRef<HTMLDivElement, AppointmentPickerSlotsProps>(
  function AppointmentPickerSlots(
    { group, layout, showTaken, headingLevel = 3, className, ...props },
    forwardedRef,
  ) {
    const picker = usePicker("AppointmentPickerSlots");
    const { words, view, slots, duration, value, pending, problem, pressed, follow } = picker;
    const { day, state, opening, lookOn } = view;
    const box = useRef<HTMLDivElement>(null);
    useImperativeHandle(forwardedRef, () => box.current as HTMLDivElement, []);
    const heading = useRef<HTMLHeadingElement>(null);
    const isReduced = useReducedMotion();

    const lead = useStableCallback((next: Next) => {
      if (next === "times" && window.innerWidth < SMALL) {
        heading.current?.focus({ preventScroll: true });
        box.current?.scrollIntoView({ block: "nearest", behavior: isReduced ? "auto" : "smooth" });
      }
      // The button that was pressed is gone. Where the times still load, they see to it themselves.
      if (next === "first time" && document.activeElement === document.body) {
        box.current?.querySelector<HTMLElement>("[data-slot=time-slot]")?.focus();
      }
    });
    const led = useRef(pressed);
    useEffect(() => {
      // Times that are put into the page later have no press to answer.
      if (led.current === pressed) return;
      led.current = pressed;
      lead(pressed.next);
    }, [pressed, lead]);

    // Where all take as long, the ends would only be in the way.
    const lengths = new Set(
      view.slots.map(({ at, end }) => (end ? momentOf(end) - at : duration && duration * 60_000)),
    );
    // As the slot has it, for a server may write one moment in two ways.
    const start = (pending ?? value)?.start;
    const chosen = slots.find(({ at }) => at === momentOf(start))?.start ?? start ?? null;
    const Heading = `h${headingLevel}` as "h3";
    return (
      // biome-ignore lint/a11y/useSemanticElements: a fieldset would take the group's name into a form
      <div
        ref={box}
        role="group"
        aria-label={words.time}
        data-slot="appointment-picker-slots"
        className={cn("flex min-w-0 flex-col gap-3", className)}
        {...props}
      >
        {day ? (
          <Heading
            ref={heading}
            tabIndex={-1}
            data-slot="appointment-picker-heading"
            className="wrap-break-word m-0 rounded-sm font-medium text-sm leading-5 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            suppressHydrationWarning
          >
            {picker.write(day)}
          </Heading>
        ) : (
          state === "loading" && (
            <Skeleton data-slot="appointment-picker-ghost" className="h-5 w-32 max-w-full" />
          )
        )}
        {opening && (
          <p
            data-slot="appointment-picker-opening"
            className="-mt-2 mb-0 text-muted-foreground text-xs leading-4"
          >
            {words.opening(picker.write(opening))}
          </p>
        )}
        <Apart>
          <TimeSlots
            {...{ group, layout, showTaken }}
            {...{ size: picker.size, disabled: picker.disabled, readOnly: picker.readOnly }}
            date={day ?? "2026-01-01"}
            slots={lengths.size > 1 ? slots : slots.map((slot) => ({ ...slot, end: undefined }))}
            loading={state === "loading"}
            loadError={state === "error" || undefined}
            onRetry={view.retry}
            empty={picker.noneText}
            onFindNext={
              lookOn &&
              (() => {
                lookOn();
                follow("first time");
              })
            }
            value={chosen}
            onValueChange={picker.choose}
            onConfirm={picker.confirm}
            labels={{ count: picker.countText, ...words.slots }}
          />
        </Apart>
        {problem && (
          <p
            data-slot="appointment-picker-problem"
            className="m-0 text-destructive text-sm forced-colors:font-medium"
          >
            {problem}
          </p>
        )}
      </div>
    );
  },
);

export type AppointmentPickerZoneOwnProps = Pick<TimeZoneSelectProps, "zones" | "pinned">;

export type AppointmentPickerZoneProps = AppointmentPickerZoneOwnProps &
  Omit<PartProps<"div">, keyof AppointmentPickerZoneOwnProps | "children">;

/** The time zone that the times are written in, to choose another one, or as a sentence when it is fixed. */
export const AppointmentPickerZone = forwardRef<HTMLDivElement, AppointmentPickerZoneProps>(
  function AppointmentPickerZone({ zones, pinned, ...props }, ref) {
    const picker = usePicker("AppointmentPickerZone");
    const { words, view, slots, value, now, zone, changeZone, disabled } = picker;
    const { settings } = useSettings();
    // Offsets change with the seasons, and those of the day count.
    const at: InstantLike | null = value?.start ?? slots[0]?.start ?? now;
    const nameOf = (moment: InstantLike) => {
      // As the select writes it, for the long names differ from browser to browser.
      const { locale } = settings;
      const [group] = timeZoneGroups({ zones: [zone], at: moment, locale, labels: words.zones });
      const { city = zone, offsetLabel = "" } = group?.items[0] ?? {};
      return offsetLabel ? `${city} (${offsetLabel})` : city;
    };
    return usePart(
      "div",
      "appointment-picker-zone",
      "flex min-h-8 min-w-0 items-center gap-2 text-muted-foreground text-sm",
      {
        ...props,
        children: (
          <>
            <GlobeIcon
              aria-hidden="true"
              data-slot="appointment-picker-zone-icon"
              className="size-4 shrink-0"
            />
            {changeZone ? (
              <Apart>
                <TimeZoneSelect
                  aria-label={words.timeZone}
                  value={zone}
                  // An emptied field changes nothing.
                  onValueChange={(next) => next && changeZone(next)}
                  {...{ zones, pinned, disabled }}
                  at={at ?? undefined}
                  showTime={value !== null}
                  labels={words.zones}
                  placeholder={words.findZone}
                  triggerLabel={words.showZones}
                  size="sm"
                  variant="plain"
                  className={cn("-ms-2 w-56 max-w-full", !view.page && "invisible")}
                />
              </Apart>
            ) : (
              at !== null && (
                <span
                  data-slot="appointment-picker-zone-name"
                  className="wrap-anywhere min-w-0"
                  suppressHydrationWarning
                >
                  {words.zone(nameOf(at))}
                </span>
              )
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export interface AppointmentPickerSummaryOwnProps
  extends Pick<DateSettings, "locale" | "hourCycle" | "timeZone"> {
  /** The time to write. Default: the one of the picker around it. */
  value?: Appointment | null | undefined;
  /** Your own words, where no picker is around it. */
  labels?: AppointmentPickerProps["labels"] | undefined;
  /** What stands behind the words, such as a button to change the time. */
  children?: ReactNode | undefined;
}

export type AppointmentPickerSummaryProps = AppointmentPickerSummaryOwnProps &
  Omit<PartProps<"div">, keyof AppointmentPickerSummaryOwnProps>;

/** The choice in words, with its zone. It can stand outside the picker too, when it is given the `value`. */
export const AppointmentPickerSummary = forwardRef<HTMLDivElement, AppointmentPickerSummaryProps>(
  function AppointmentPickerSummary(
    { value: ownValue, timeZone, locale, hourCycle, labels, children, ...props },
    ref,
  ) {
    const picker = useContext(PickerContext);
    const { settings, words } = useSettings({ timeZone, locale, hourCycle, labels });
    const zone = settings.timeZone;
    const given = ownValue === undefined ? picker?.value : ownValue;
    const at = momentOf(given?.start);
    const value = given && !Number.isNaN(at) ? given : null;
    const pending = ownValue === undefined ? picker?.pending : null;

    let text = words.notChosen;
    if (pending) text = words.holding(formatTimeOfDay(toWallTime(pending.start, zone), settings));
    else if (value) {
      const start = toWallTime(at, zone);
      const end = momentOf(value.end);
      const options = {
        ...{
          locale: settings.locale,
          hourCycle: settings.hourCycle,
          calendar: settings.system?.id,
        },
        ...({ dateStyle: "full", timeStyle: "short" } as const),
      };
      const last = end > at ? toWallTime(end, zone) : "";
      // In the hour that the clocks go through twice, the end can be written as before the start.
      const when =
        last > start ? formatDateRange({ start, end: last }, options) : formatDate(start, options);
      // Some browsers write "GMT+0" for "GMT". And a line may break behind a hyphen, but not a minus.
      const short = timeZoneLabel(at, zone, settings.locale, "short");
      text = words.chosen(when, short.replace(/\+0$/, "").replace("-", "−"));
    }
    const Icon = value && !pending ? CalendarCheckIcon : CalendarIcon;
    return usePart(
      "div",
      "appointment-picker-summary",
      cn(
        "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm",
        value && !pending ? "font-medium" : "text-muted-foreground",
      ),
      {
        ...props,
        children: (
          <>
            <span
              role="status"
              data-slot="appointment-picker-chosen"
              className="flex min-w-0 items-start gap-2"
            >
              <Icon
                aria-hidden="true"
                data-slot="appointment-picker-summary-icon"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <span
                data-slot="appointment-picker-summary-text"
                className="wrap-anywhere min-w-0"
                // Engines differ in the short names of zones.
                suppressHydrationWarning
              >
                {text}
              </span>
            </span>
            {children}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

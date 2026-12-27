"use client";

import { cn } from "cn";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  type FormEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatDuration } from "../../lib/duration-format.js";
import {
  momentFormat,
  readLength,
  readTimes,
  writeWindow,
} from "../../lib/live-time-window-text.js";
import { epochOf, type InstantLike } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { Input } from "./input.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";

/** The last so many seconds, moving on with the clock, or two moments in milliseconds, held still. */
export type TimeWindow = { last: number } | { from: number; to: number };

export interface LiveTimeWindowChangeDetails {
  /** What was done. */
  reason: "choose" | "step" | "zoom" | "type" | "now" | "hold";
}

export interface UseTimeWindowOptions {
  /** How often a live window moves on, in milliseconds. Default `1000`. */
  step?: number | undefined;
  /** The time on the server, for its HTML and until the page is hydrated. */
  now?: InstantLike | undefined;
}

/**
 * Both ends of a window, in milliseconds. A live one moves on by `step`. It is the same object while
 * nothing has moved. Before the page is hydrated, without `now`, a live window ends at 0.
 */
export function useTimeWindow(
  value: TimeWindow,
  { step = 1000, now }: UseTimeWindowOptions = {},
): { from: number; to: number; live: boolean } {
  const live = "last" in value;
  const rhythm = useCallback((time: number) => step - (time % step), [step]);
  // It goes on while the window is held, or it would go live with the time of when it was held.
  const time = useNow({ every: live ? rhythm : "minute", now });
  const to = "last" in value ? (time === null ? 0 : time - (time % step)) : value.to;
  const from = "last" in value ? to - value.last * 1000 : value.from;
  return useMemo(() => ({ from, to, live }), [from, to, live]);
}

export interface LiveTimeWindowLabels {
  /** Names the group. Default "Time shown". */
  group: string;
  /** Default "Last 15 minutes". `count` is 1 for "Last hour". */
  last: (length: string) => string;
  /** The trigger while it moves. Default "Last 15 minutes, live". */
  live: (window: string) => string;
  /** Default "Back". */
  back: string;
  /** Default "On". */
  on: string;
  /** Default "Half as long". */
  narrower: string;
  /** Default "Twice as long". */
  wider: string;
  /** Goes live again. Default "Now". */
  now: string;
  /** In its place while it is live: keeps the window where it is. Default "Hold still". */
  hold: string;
  /** Names the list of lengths. Default "Lengths". */
  choices: string;
  /** Names the field. Default "Type a time". */
  field: string;
  /** Default "Show". */
  show: string;
  /** Default "Try “last 90 min” or “14:00 to 14:30”.". */
  invalid: string;
  /** Default "From". */
  from: string;
  /** Default "To". */
  to: string;
  /** Words that may begin a length, in small letters. Default `["last", "past"]`. */
  lastWords: readonly string[];
  /** Words that may stand between two times, in small letters. Default `["to", "until", "till"]`. */
  toWords: readonly string[];
  /** Words that may begin two times, in small letters. Default `["from"]`. */
  fromWords: readonly string[];
}

const words: LiveTimeWindowLabels = {
  group: "Time shown",
  last: (length) => `Last ${length}`,
  live: (window) => `${window}, live`,
  back: "Back",
  on: "On",
  narrower: "Half as long",
  wider: "Twice as long",
  now: "Now",
  hold: "Hold still",
  choices: "Lengths",
  field: "Type a time",
  show: "Show",
  invalid: "Try “last 90 min” or “14:00 to 14:30”.",
  from: "From",
  to: "To",
  lastWords: ["last", "past"],
  toWords: ["to", "until", "till"],
  fromWords: ["from"],
};

export interface LiveTimeWindowOwnProps {
  /** The stretch shown, when you control it. */
  value?: TimeWindow | undefined;
  /** At first. Default `{ last: 900 }`, the last 15 minutes. */
  defaultValue?: TimeWindow | undefined;
  /** Runs with the new stretch, and what was done. */
  onValueChange?: ((value: TimeWindow, details: LiveTimeWindowChangeDetails) => void) | undefined;
  /** The lengths of the list, in seconds. Default `[300, 900, 3600, 10800, 86400]`. */
  choices?: readonly number[] | undefined;
  /** The shortest stretch, in seconds. Default `60`. */
  min?: number | undefined;
  /** The longest one, in seconds. Default: none. */
  max?: number | undefined;
  /** A held window begins no earlier than this. Default: none. */
  earliest?: number | Date | undefined;
  /** The height of the buttons. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** How much the buttons stand out. Default `"outline"`. */
  variant?: "outline" | "ghost" | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The language of the times. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The zone of the times, and of what is typed. Default: the visitor's. */
  timeZone?: string | undefined;
  /** The time on the server, for its HTML. After that the reader's own clock counts. */
  now?: InstantLike | undefined;
  /** Its words, for another language. */
  labels?: Partial<LiveTimeWindowLabels> | undefined;
}

export type LiveTimeWindowProps = LiveTimeWindowOwnProps &
  Omit<PartProps<"div">, keyof LiveTimeWindowOwnProps | "children" | "defaultValue">;

/** The reader's clock, for a press. What is drawn goes by `useNow`. */
const present = () => Date.now();

const iconSizes = { sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;

/**
 * The stretch of time that a live page shows: the last minutes or days, moving on, or two moments held
 * still. It is stepped, enlarged, made narrower or typed. It draws no chart.
 */
export const LiveTimeWindow = forwardRef<HTMLElement, LiveTimeWindowProps>(function LiveTimeWindow(
  {
    value: valueProp,
    defaultValue = { last: 900 },
    onValueChange,
    choices = [300, 900, 3600, 10800, 86400],
    min = 60,
    max = Number.POSITIVE_INFINITY,
    earliest,
    size = "md",
    variant = "outline",
    disabled = false,
    locale: ownLocale,
    timeZone: zoneProp,
    now: serverNow,
    labels: own,
    ...props
  },
  ref,
) {
  const labels = { ...words, ...own };
  const id = useId();
  const [value, setValue] = useControllableState<TimeWindow, [LiveTimeWindowChangeDetails]>({
    value: valueProp,
    defaultValue,
    onValueChange,
  });
  const { locale, timeZone: zone } = useDateSettings({ locale: ownLocale, timeZone: zoneProp });
  const { from, to, live } = useTimeWindow(value, { step: 60_000, now: serverNow });
  const now = useNow({ now: serverNow });
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);
  const first = earliest === undefined ? Number.NEGATIVE_INFINITY : epochOf(earliest);

  /** Where the window is at this moment, to the millisecond. */
  const bounds = () => {
    if (!("last" in value)) return value;
    const end = present();
    return { from: end - value.last * 1000, to: end };
  };
  const span = "last" in value ? value.last : Math.round((value.to - value.from) / 1000);
  const fit = (seconds: number) => Math.min(Math.max(seconds, min), max);
  const asked = useRef(false);
  const set = (next: TimeWindow, reason: LiveTimeWindowChangeDetails["reason"]) => {
    // After the other two the focus goes back to the button that shows it.
    asked.current = reason !== "choose" && reason !== "type";
    setValue(next, { reason });
  };

  /** A held stretch of so many milliseconds that ends at `end`, and begins no earlier than allowed. */
  const held = (end: number, length: number) => {
    const start = Math.max(end - length, first);
    return { from: start, to: start === first ? start + length : end };
  };

  const canBack = !disabled && !(from !== 0 && from <= first);
  const canOn = !disabled && !live;
  const back = () => {
    if (!canBack) return;
    const shown = bounds();
    set(held(shown.from, shown.to - shown.from), "step");
  };
  const on = () => {
    if (!canOn) return;
    const shown = bounds();
    const length = shown.to - shown.from;
    // At the present it goes live again. Some seconds have passed since it was stepped back from there.
    if (shown.to + length >= present() - Math.min(60_000, length / 2)) set({ last: span }, "step");
    else set({ from: shown.to, to: shown.to + length }, "step");
  };
  const zoom = (factor: number) => {
    const length = fit(Math.round(span * factor));
    if ("last" in value) return set({ last: length }, "zoom");
    // Around the middle, and never into what is still to come.
    const end = Math.min((value.from + value.to) / 2 + length * 500, present());
    const next = held(end, length * 1000);
    set({ from: next.from, to: Math.min(next.to, present()) }, "zoom");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const text = typed.trim().toLocaleLowerCase(locale as string | undefined);
    const length = readLength(text, labels, locale);
    const times =
      length === undefined ? readTimes(text, labels, present(), zone, locale) : undefined;
    if (length !== undefined) set({ last: fit(length) }, "type");
    else if (times && times.to > first) {
      const start = Math.max(times.from, first);
      set({ from: start, to: start + fit((times.to - start) / 1000) * 1000 }, "type");
    } else return setWrong(true);
    setWrong(false);
    setTyped("");
    setOpen(false);
  };

  const lengthOf = (seconds: number) => {
    const length = formatDuration(seconds, { locale });
    // "Last hour", and not "Last 1 hour".
    return labels.last(length.replace(/^1\s+(?=\D*$)/, ""));
  };
  const format = momentFormat({ from, to, now, zone, locale });
  const shown = "last" in value ? labels.live(lengthOf(value.last)) : writeWindow(format, from, to);
  const { announce, region } = useAnnounce({ delay: 300 });
  // Said once it is there: the buttons keep their names, whatever is shown.
  useEffect(() => {
    if (asked.current) announce(shown);
    asked.current = false;
  }, [shown, announce]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    // In a field they go from word to word on a Mac.
    if ((event.target as HTMLElement).tagName === "INPUT") return;
    // Else the browser would leave the page.
    event.preventDefault();
    const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
    if ((event.key === "ArrowLeft") !== isRtl) back();
    else on();
  };

  const row = "min-h-6 w-full justify-start";

  return usePart(
    "div",
    "live-time-window",
    "flex min-w-0 max-w-full items-center gap-1",
    {
      ...props,
      children: (
        <>
          <Button
            variant={variant}
            size={iconSizes[size]}
            aria-label={labels.back}
            data-slot="live-time-window-back"
            disabled={!canBack}
            focusableWhenDisabled={!disabled}
            onClick={back}
          >
            <ChevronLeftIcon
              data-slot="live-time-window-icon"
              aria-hidden="true"
              className="rtl:rotate-180"
            />
          </Button>
          <Popover
            open={open && !disabled}
            onOpenChange={(next) => {
              setOpen(next);
              setWrong(false);
            }}
          >
            <PopoverTrigger
              render={<Button variant={variant} size={size} />}
              disabled={disabled}
              data-slot="live-time-window-trigger"
              className="h-auto min-h-6 min-w-0 shrink whitespace-normal py-1 text-start"
            >
              {live && (
                <span
                  aria-hidden="true"
                  data-slot="live-time-window-dot"
                  className="size-2 shrink-0 rounded-full bg-success forced-colors:bg-[CanvasText]"
                />
              )}
              <span
                data-slot="live-time-window-shown"
                className="min-w-0 wrap-anywhere tabular-nums"
                suppressHydrationWarning
              >
                {shown}
              </span>
              <ChevronDownIcon
                data-slot="live-time-window-icon"
                aria-hidden="true"
                className="size-4 shrink-0"
              />
            </PopoverTrigger>
            <PopoverContent align="center" aria-label={labels.group}>
              <ul
                data-slot="live-time-window-choices"
                aria-label={labels.choices}
                className="m-0 flex list-none flex-col gap-1 p-0"
              >
                {choices
                  .filter((seconds) => seconds >= min && seconds <= max)
                  .map((seconds) => {
                    const chosen = "last" in value && value.last === seconds;
                    return (
                      <li key={seconds}>
                        <Button
                          variant={chosen ? "secondary" : "ghost"}
                          size="sm"
                          aria-pressed={chosen}
                          className={cn(row, chosen && "font-semibold forced-colors:underline")}
                          onClick={() => {
                            set({ last: seconds }, "choose");
                            setOpen(false);
                          }}
                        >
                          {lengthOf(seconds)}
                        </Button>
                      </li>
                    );
                  })}
              </ul>
              <div data-slot="live-time-window-presses" className="flex flex-wrap gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={fit(Math.round(span / 2)) === span}
                  focusableWhenDisabled
                  onClick={() => zoom(0.5)}
                >
                  {labels.narrower}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={fit(span * 2) === span}
                  focusableWhenDisabled
                  onClick={() => zoom(2)}
                >
                  {labels.wider}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => (live ? set(bounds(), "hold") : set({ last: fit(span) }, "now"))}
                >
                  {live ? labels.hold : labels.now}
                </Button>
              </div>
              <form
                data-slot="live-time-window-form"
                noValidate
                onSubmit={submit}
                className="flex flex-col gap-1"
              >
                <label
                  data-slot="live-time-window-label"
                  htmlFor={`${id}-field`}
                  className="text-sm"
                >
                  {labels.field}
                </label>
                <div data-slot="live-time-window-entry" className="flex min-w-0 gap-1">
                  <Input
                    id={`${id}-field`}
                    size="sm"
                    dir="auto"
                    autoComplete="off"
                    className="min-w-0 flex-1"
                    value={typed}
                    aria-invalid={wrong || undefined}
                    aria-describedby={wrong ? `${id}-wrong` : undefined}
                    onChange={(event) => {
                      setTyped(event.target.value);
                      setWrong(false);
                    }}
                  />
                  <Button type="submit" variant="secondary" size="sm">
                    {labels.show}
                  </Button>
                </div>
                {wrong && (
                  <p
                    data-slot="live-time-window-wrong"
                    id={`${id}-wrong`}
                    role="alert"
                    className="m-0 font-medium text-destructive text-sm"
                  >
                    {labels.invalid}
                  </p>
                )}
              </form>
              <dl data-slot="live-time-window-ends" className="m-0 flex flex-col gap-1 text-sm">
                {[
                  [labels.from, from],
                  [labels.to, to],
                ].map(([name, moment]) => (
                  <div
                    data-slot="live-time-window-end"
                    key={name}
                    className="flex flex-wrap gap-x-2"
                  >
                    <dt data-slot="live-time-window-end-name" className="text-muted-foreground">
                      {name}
                    </dt>
                    <dd
                      data-slot="live-time-window-end-time"
                      className="m-0 tabular-nums"
                      suppressHydrationWarning
                    >
                      {format.whole.format(moment as number)}
                    </dd>
                  </div>
                ))}
              </dl>
            </PopoverContent>
          </Popover>
          <Button
            variant={variant}
            size={iconSizes[size]}
            aria-label={labels.on}
            data-slot="live-time-window-on"
            disabled={!canOn}
            focusableWhenDisabled={!disabled}
            onClick={on}
          >
            <ChevronRightIcon
              data-slot="live-time-window-icon"
              aria-hidden="true"
              className="rtl:rotate-180"
            />
          </Button>
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { role: "group", "aria-label": labels.group, "data-live": live ? "" : undefined, onKeyDown },
  );
});

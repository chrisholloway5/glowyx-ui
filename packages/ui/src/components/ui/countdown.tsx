"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type DurationUnit, formatDuration } from "../../lib/duration-format.js";
import { epochOf, type InstantLike } from "../../lib/time-zone.js";

/** What is left. All numbers are `null` while the time isn't known: on a server without `now`, and without `to`. */
export interface CountdownTime {
  /** Whole days of 24 hours, or 0 when days aren't among the units: the hours then go beyond 23. */
  days: number | null;
  hours: number | null;
  minutes: number | null;
  seconds: number | null;
  /** All of it in seconds, rounded up to the smallest unit, so that it is 0 only at the end. */
  total: number | null;
  ended: boolean;
}

export interface CountdownLabels {
  /** The name of a unit below its number: "days". Default: the language's own. */
  unit: (unit: DurationUnit, count: number) => string;
  /** What screen readers read: "2 days 4 hours left". */
  left: (time: string) => string;
  /** In place of a number when less than one of the smallest unit is left: "under a minute". */
  under: (unit: DurationUnit) => string;
  /** Said at the end. "Time is up". */
  ended: string;
}

const defaultLabels: Omit<CountdownLabels, "unit"> = {
  left: (time) => `${time} left`,
  under: (unit) => `under ${unit === "hour" ? "an" : "a"} ${unit}`,
  ended: "Time is up",
};

const SECONDS = { day: 86_400, hour: 3600, minute: 60, second: 1 } as const;
const UNITS = ["day", "hour", "minute", "second"] as const;
const FIELDS = { day: "days", hour: "hours", minute: "minutes", second: "seconds" } as const;
/** How many make one of the next larger unit. Nothing says how many days a full ring is. */
const FULL = { day: 0, hour: 24, minute: 60, second: 60 };
const MINUTE = 60_000;
/** In minutes. 0 is the end. */
const defaultMarks = [10, 1, 0];

function unitName(unit: DurationUnit, count: number, locale: Intl.LocalesArgument): string {
  const format = new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" });
  const parts = format.formatToParts(count);
  // Arabic says "two days" in one word, which below a 2 would say it twice.
  const isAlone = !parts.some(({ type }) => type === "integer");
  const from = isAlone ? format.formatToParts(3) : parts;
  return from.find(({ type }) => type === "unit")?.value ?? unit;
}

interface CountdownContextValue {
  variant: "text" | "tiles" | "flip" | "ring";
  size: "sm" | "md" | "lg";
  time: CountdownTime;
  /** The smallest unit, while less than one of it is left. */
  under: DurationUnit | null;
  /** How much of the time between `from` and `to` is left. */
  share: number | null;
  /** The largest unit, whose ring `from` fills. */
  largest: DurationUnit;
  locale: Intl.LocalesArgument;
  labels: CountdownLabels;
}

const CountdownContext = createContext<CountdownContextValue | null>(null);

function useCountdown(part: string): CountdownContextValue {
  const context = useContext(CountdownContext);
  if (!context) throw new Error(`Glowyx UI: ${part} must be inside a Countdown.`);
  return context;
}

export interface CountdownOwnProps {
  /**
   * The moment it runs to: an ISO text with its zone, milliseconds since 1970 or a Date. `null` while
   * you don't know it: the units then have dashes. A date alone throws, as it is another moment in each zone.
   */
  to: InstantLike | null;
  /** The moment it began. It says how full the first ring is. */
  from?: InstantLike | undefined;
  /** Runs once when it is over, with the seconds since then: a sleeping computer is late. Not when it was over from the start. */
  onEnd?: ((details: { overBy: number }) => void) | undefined;
  /** The units to show, all by default. The largest holds what those left out would have had. */
  units?: readonly DurationUnit[] | undefined;
  /**
   * `"text"` stands in a sentence, `"tiles"` have a number and its unit each, in `"flip"` the halves of
   * a tile turn over, and a `"ring"` empties round each number. Default `"text"`.
   */
  variant?: "text" | "tiles" | "flip" | "ring" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Keeps the days, and then the hours, when they have come to 0. The last two units always stay. Default `true`. */
  showLeadingZeros?: boolean | undefined;
  /** At how many minutes before the end screen readers are told. 0 is the end. Default `[10, 1, 0]`. */
  announceAt?: readonly number[] | undefined;
  /** The time on the server, for its HTML. Without it the units have dashes until the page is hydrated. */
  now?: InstantLike | undefined;
  /** The language of numbers and units. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Your own words for the units and for what screen readers hear. */
  labels?: Partial<CountdownLabels> | undefined;
  /** Stands after the units, such as a CountdownEnd. A function draws all of it from the numbers. */
  children?: (ReactNode | ((time: CountdownTime) => ReactNode)) | undefined;
}

export type CountdownProps = CountdownOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof CountdownOwnProps>;

/** The time left until a moment. What it is the time to goes into an `aria-label`. */
export const Countdown = forwardRef<HTMLElement, CountdownProps>(function Countdown(
  {
    to,
    from,
    onEnd,
    units: wanted,
    variant = "text",
    size = "md",
    showLeadingZeros = true,
    announceAt = defaultMarks,
    now: serverNow,
    locale: ownLocale,
    labels: ownLabels,
    className,
    children,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(ownLocale);
  const labels: CountdownLabels = {
    unit: (unit, count) => unitName(unit, count, locale),
    ...defaultLabels,
    ...ownLabels,
  };
  const asked = UNITS.filter((unit) => wanted?.includes(unit));
  const units = asked.length > 0 ? asked : UNITS;
  const smallest = units.at(-1) ?? "second";
  const step = SECONDS[smallest] * 1000;
  const target = to === null ? null : epochOf(to);

  // As a text, since most write the list in the render.
  const marks = announceAt.join();
  const every = useMemo(() => {
    const stops = marks ? marks.split(",").map((mark) => Number(mark) * MINUTE) : [];
    return (time: number) => {
      const left = (target ?? 0) - time;
      if (left <= 0) return MINUTE;
      // On the full seconds of the target, not of the clock.
      return Math.min(
        left % step || step,
        ...stops.filter((stop) => stop < left).map((stop) => left - stop),
      );
    };
  }, [target, step, marks]);
  const now = useNow({ every, now: serverNow });
  const hydrated = useHydrated();

  const left = target === null || now === null ? null : Math.max(0, target - now);
  const ended = left === 0;
  const total = left === null ? null : (Math.ceil(left / step) * step) / 1000;
  const time: CountdownTime = {
    days: total === null ? null : 0,
    hours: total === null ? null : 0,
    minutes: total === null ? null : 0,
    seconds: total === null ? null : 0,
    total,
    ended,
  };
  if (total !== null) {
    let rest = total;
    for (const unit of units) {
      time[FIELDS[unit]] = Math.floor(rest / SECONDS[unit]);
      rest %= SECONDS[unit];
    }
  }
  const isUnder = smallest !== "second" && left !== null && left > 0 && left <= step;

  const isArmed = useRef(false);
  useEffect(() => {
    isArmed.current = target !== null && Date.now() < target;
  }, [target]);
  const end = useStableCallback(() => onEnd?.({ overBy: overBy(target) }));
  useEffect(() => {
    // `target` is asked too: another one that is over starts and ends in the same render.
    if (!ended || !isArmed.current || target === null) return;
    isArmed.current = false;
    end();
  }, [ended, target, end]);

  const { announce, region } = useAnnounce();
  const seen = useRef<{ target: number | null; left: number } | null>(null);
  const tell = useStableCallback((next: number) => {
    const before = seen.current;
    seen.current = { target, left: next };
    if (!before || before.target !== target) return;
    const passed = announceAt.filter(
      (mark) => before.left > mark * MINUTE && next <= mark * MINUTE,
    );
    if (next === 0) {
      announce(passed.includes(0) ? labels.ended : "");
    } else if (passed.length > 0) {
      const minutes = Math.ceil(next / MINUTE);
      announce(labels.left(formatDuration(minutes, { unit: "minute", locale })));
    }
  });
  useEffect(() => {
    // The server's time may be hours old, and nothing has passed since.
    if (hydrated && left !== null) tell(left);
  }, [hydrated, left, tell]);

  let shown: readonly DurationUnit[] = units;
  if (!showLeadingZeros && total !== null) {
    const first = units.findIndex((unit) => time[FIELDS[unit]] !== 0);
    const most = Math.max(0, units.length - 2);
    shown = units.slice(first < 0 ? most : Math.min(first, most));
  }

  const start = from === undefined || target === null ? Number.NaN : epochOf(from);
  const isOwn = typeof children === "function";
  const isText = variant === "text";
  // A sentence may be a `p`, which can't hold a `div`.
  const Root = (isText ? "span" : "div") as "div";
  return (
    <CountdownContext.Provider
      value={{
        variant,
        size,
        time,
        under: isUnder ? smallest : null,
        share: left !== null && target !== null && target > start ? left / (target - start) : null,
        largest: units[0] ?? "day",
        locale,
        labels,
      }}
    >
      <Root
        ref={ref as ForwardedRef<HTMLDivElement>}
        role="timer"
        data-slot="countdown"
        data-variant={variant}
        data-size={size}
        data-status={left === null ? "waiting" : ended ? "ended" : "running"}
        className={cn(
          "group/countdown relative text-foreground",
          isText ? textSizes[size] : "w-fit max-w-full",
          className,
        )}
        {...props}
      >
        {isOwn ? (
          children(time)
        ) : (
          <>
            <span
              data-slot="countdown-units"
              // What a CountdownEnd says takes their place.
              className={cn(
                "group-has-[[data-slot=countdown-end]]/countdown:hidden",
                !isText && "grid justify-center",
                !isText && (size === "sm" ? "gap-1.5" : size === "lg" ? "gap-3" : "gap-2"),
                !isText && boxes[variant === "ring" ? "ring" : "tiles"][size],
              )}
              // Columns may shrink to nothing, so that a parent as wide as its content can be narrower.
              style={
                isText
                  ? undefined
                  : {
                      gridTemplateColumns: shown
                        .map(
                          (unit) =>
                            `minmax(0, calc(var(--glowyx-countdown-box) * ${roomOf(variant, time[FIELDS[unit]])}))`,
                        )
                        .join(" "),
                    }
              }
            >
              <span aria-hidden="true" data-slot="countdown-face" className="contents">
                {isText ? (
                  <CountdownText units={shown} />
                ) : (
                  shown.map((unit) => <CountdownUnit key={unit} unit={unit} className="w-auto" />)
                )}
              </span>
              <span data-slot="countdown-words" className="sr-only">
                {total === null ? "" : wordsOf(total, units, isUnder, labels, locale)}
              </span>
            </span>
            {children}
          </>
        )}
        {region}
      </Root>
    </CountdownContext.Provider>
  );
});

const overBy = (target: number | null) =>
  Math.max(0, Math.floor((Date.now() - (target ?? 0)) / 1000));

/** What is left in words, down to the minute: nobody can listen to seconds. */
function wordsOf(
  total: number,
  units: readonly DurationUnit[],
  isUnder: boolean,
  labels: CountdownLabels,
  locale: Intl.LocalesArgument,
): string {
  if (total === 0) return labels.ended;
  const read = units.filter((unit) => unit !== "second");
  const last = read.at(-1) ?? "minute";
  return labels.left(
    isUnder || total < SECONDS[last]
      ? labels.under(last)
      : formatDuration(total, { units: read.length > 0 ? read : [last], locale }),
  );
}

const textSizes = {
  sm: "font-medium text-sm tabular-nums",
  md: "font-medium text-base tabular-nums",
  lg: "font-medium text-2xl tabular-nums tracking-tight",
};

/** "2 days", with dashes for a number that isn't known. */
function amountOf(unit: DurationUnit, count: number | null, locale: Intl.LocalesArgument): string {
  return new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short" })
    .formatToParts(count ?? 10)
    .map(({ type, value }) => (count === null && type === "integer" ? "--" : value))
    .join("");
}

const twoPlaces = (count: number | null, locale: Intl.LocalesArgument) =>
  count === null
    ? "--"
    : new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false }).format(count);

/** "2 days 04:12:09", or "4 hr 12 min" where there are no seconds. */
function CountdownText({ units }: { units: readonly DurationUnit[] }) {
  const { time, under, locale, labels } = useCountdown("Countdown");
  // Seconds behind a colon need their minutes, and minutes behind days their hours.
  const from = units.includes("hour") ? "hour" : units[0] === "minute" ? "minute" : null;
  const run = from ? units.slice(units.indexOf(from)) : [];
  const isClock = run.includes("minute") && run.includes("second");
  if (under && units.every((unit) => unit === under || time[FIELDS[unit]] === 0)) {
    return <span data-slot="countdown-under">{labels.under(under)}</span>;
  }
  const words = isClock ? units.slice(0, -run.length) : units;
  return (
    <>
      {words.map((unit, index) => (
        <span
          key={unit}
          data-slot="countdown-amount"
          className="whitespace-nowrap"
          suppressHydrationWarning
        >
          {`${index > 0 ? " " : ""}${amountOf(unit, time[FIELDS[unit]], locale)}`}
        </span>
      ))}
      {words.length > 0 && isClock ? " " : null}
      {isClock ? (
        <span dir="ltr" data-slot="countdown-clock" className="inline-block whitespace-nowrap">
          {run.map((unit, index) => (
            <span key={unit} data-slot="countdown-place">
              {index > 0 ? <span data-slot="countdown-colon">:</span> : null}
              <span data-slot="countdown-number" className="inline-block min-w-[2ch] text-center">
                {twoPlaces(time[FIELDS[unit]], locale)}
              </span>
            </span>
          ))}
        </span>
      ) : null}
    </>
  );
}

const boxes = {
  tiles: {
    sm: "[--glowyx-countdown-box:var(--glowyx-countdown-width,3.25rem)]",
    md: "[--glowyx-countdown-box:var(--glowyx-countdown-width,4.5rem)]",
    lg: "[--glowyx-countdown-box:var(--glowyx-countdown-width,7.5rem)]",
  },
  ring: {
    sm: "[--glowyx-countdown-box:var(--glowyx-countdown-width,4rem)]",
    md: "[--glowyx-countdown-box:var(--glowyx-countdown-width,5.5rem)]",
    lg: "[--glowyx-countdown-box:var(--glowyx-countdown-width,8rem)]",
  },
};

/** A tile is wider for three digits. Rings are all as large. */
const roomOf = (variant: CountdownContextValue["variant"], count: number | null) =>
  variant === "ring" ? 1 : 1 + Math.max(0, String(count ?? 10).length - 2) / 4;

// Each unit is a container, and its number gives way when four of them don't fit.
const numbers = {
  tiles: {
    sm: "text-[length:min(1.5rem,calc(46cqi/var(--glowyx-countdown-room)))]",
    md: "text-[length:min(2rem,calc(46cqi/var(--glowyx-countdown-room)))]",
    lg: "text-[length:min(3.25rem,calc(46cqi/var(--glowyx-countdown-room)))]",
  },
  ring: {
    sm: "text-[length:min(1.25rem,32cqi)]",
    md: "text-[length:min(1.75rem,32cqi)]",
    lg: "text-[length:min(2.5rem,32cqi)]",
  },
};

const names = {
  sm: "text-[length:min(0.6875rem,19cqi)]",
  md: "text-[length:min(0.75rem,19cqi)]",
  lg: "text-[length:min(0.875rem,19cqi)]",
};

const surface = cn(
  "rounded-(--glowyx-countdown-radius,--theme(--radius-lg)) border border-border bg-card text-card-foreground shadow-xs",
  "bg-[image:radial-gradient(90%_70%_at_50%_0%,color-mix(in_oklab,--theme(--color-primary)_calc(22%*var(--glow-dark,0)),transparent),transparent)]",
);

export interface CountdownUnitOwnProps {
  unit: DurationUnit;
}

export type CountdownUnitProps = CountdownUnitOwnProps &
  Omit<HTMLAttributes<HTMLSpanElement>, "children">;

/** One number with its unit, in the look of the Countdown. For an arrangement of your own, inside its function. */
export const CountdownUnit = forwardRef<HTMLSpanElement, CountdownUnitProps>(function CountdownUnit(
  { unit, className, style, ...props },
  ref,
) {
  const { variant, size, time, under, share, largest, locale, labels } =
    useCountdown("CountdownUnit");
  const count = time[FIELDS[unit]];
  if (variant === "text") {
    return (
      <span
        ref={ref}
        data-slot="countdown-unit"
        className={cn("whitespace-nowrap", className)}
        style={style}
        {...props}
      >
        {under === unit ? labels.under(unit) : amountOf(unit, count, locale)}
      </span>
    );
  }
  const text =
    under === unit ? `<${new Intl.NumberFormat(locale).format(1)}` : twoPlaces(count, locale);
  const look = variant === "ring" ? "ring" : "tiles";
  const number = cn(
    "font-medium tabular-nums leading-none tracking-tight",
    numbers[look][size],
    time.ended && "text-muted-foreground",
  );
  const name = (
    <span
      data-slot="countdown-name"
      className={cn(
        "block w-full text-center text-muted-foreground leading-tight wrap-anywhere",
        names[size],
      )}
      suppressHydrationWarning
    >
      {labels.unit(unit, count ?? 3)}
    </span>
  );
  return (
    <span
      ref={ref}
      data-slot="countdown-unit"
      data-unit={unit}
      className={cn(
        "@container block w-[calc(var(--glowyx-countdown-box)*var(--glowyx-countdown-room))] min-w-0 shrink",
        boxes[look][size],
        className,
      )}
      style={{ "--glowyx-countdown-room": roomOf(variant, count), ...style } as CSSProperties}
      {...props}
    >
      {variant === "tiles" ? (
        <span
          data-slot="countdown-tile"
          className={cn("flex flex-col items-center gap-1 px-1 pt-3 pb-2", surface)}
        >
          <Rolling text={text} className={number} />
          {name}
        </span>
      ) : (
        <span data-slot="countdown-tile" className="flex flex-col items-center gap-1.5">
          {variant === "flip" ? (
            <Flipping text={text} className={number} />
          ) : (
            <Ring
              // Without `from` nobody knows what the first one was full of. A day or more fills it.
              part={
                count === null
                  ? 0
                  : unit === largest && share !== null
                    ? share
                    : FULL[unit] === 0
                      ? Math.min(1, count)
                      : Math.min(1, count / FULL[unit])
              }
            >
              <Rolling text={text} className={number} />
            </Ring>
          )}
          {name}
        </span>
      )}
    </span>
  );
});

/** A new number comes from 8 px below. Without `@starting-style` it is simply there. */
function Rolling({ text, className }: { text: string; className: string }) {
  return (
    <span data-slot="countdown-number" className={cn("block", className)}>
      <span
        key={text}
        data-slot="countdown-digits"
        className="block transition-[translate,opacity] duration-200 ease-out starting:translate-x-0 starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none"
      >
        {text}
      </span>
    </span>
  );
}

const halves = {
  top: "top-0 rounded-t-(--glowyx-countdown-radius,--theme(--radius-lg)) border-b-0",
  bottom: "bottom-0 rounded-b-(--glowyx-countdown-radius,--theme(--radius-lg)) border-t-0",
};

/** The upper half of the old number falls, and its back is the lower half of the new one. */
function Flipping({ text, className }: { text: string; className: string }) {
  const [seen, setSeen] = useState({ text, before: text });
  if (seen.text !== text) setSeen({ text, before: seen.text });
  const { before } = seen;
  const half = (side: "top" | "bottom", shown: string, turn?: string) => (
    <span
      key={`${side} ${turn ? text : ""}`}
      aria-hidden="true"
      data-slot="countdown-half"
      className={cn(
        "absolute inset-x-0 h-1/2 overflow-hidden border border-border bg-card",
        halves[side],
        side === "top"
          ? "bg-[image:linear-gradient(to_bottom,color-mix(in_oklab,--theme(--color-primary)_calc(18%*var(--glow-dark,0)),transparent),transparent)]"
          : "bg-[image:linear-gradient(to_bottom,--theme(--color-muted),transparent)]",
        turn,
      )}
    >
      <span
        data-slot="countdown-digits"
        className={cn(
          "absolute inset-x-0 grid h-[200%] place-items-center",
          side === "top" ? "top-0" : "bottom-0",
        )}
      >
        {shown}
      </span>
    </span>
  );
  return (
    <span
      data-slot="countdown-number"
      className={cn(
        "relative block h-[1.75em] w-full rounded-(--glowyx-countdown-radius,--theme(--radius-lg)) text-card-foreground shadow-xs perspective-[20rem]",
        className,
      )}
    >
      <span data-slot="countdown-value" className="sr-only">
        {text}
      </span>
      {half("top", text)}
      {half("bottom", before)}
      {half(
        "top",
        before,
        "origin-bottom transition-[rotate] duration-200 ease-in [rotate:x_-90deg] starting:[rotate:x_0deg] motion-reduce:transition-none",
      )}
      {half(
        "bottom",
        text,
        "origin-top transition-[rotate] delay-200 duration-200 ease-out [rotate:x_0deg] starting:[rotate:x_90deg] motion-reduce:transition-none",
      )}
      <span
        data-slot="countdown-hinge"
        // It cuts the number in two, rather than strike it out.
        className="absolute inset-x-0 top-1/2 h-px bg-background forced-colors:bg-[Canvas]"
      />
    </span>
  );
}

function Ring({ part, children }: { part: number; children: ReactNode }) {
  return (
    <span
      data-slot="countdown-ring"
      className="relative grid aspect-square w-full place-items-center"
    >
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        data-slot="countdown-ring-lines"
        className="-rotate-90 absolute inset-0 size-full fill-none stroke-[5] rtl:-scale-y-100"
      >
        <circle
          cx="50"
          cy="50"
          r="47"
          data-slot="countdown-ring-track"
          className="stroke-muted forced-colors:stroke-[GrayText]"
        />
        <circle
          cx="50"
          cy="50"
          r="47"
          pathLength="100"
          strokeDasharray="100"
          strokeLinecap="round"
          strokeDashoffset={100 - part * 100}
          data-slot="countdown-ring-rest"
          className={cn(
            "stroke-(color:--glowyx-countdown-fill,--theme(--color-primary)) transition-[stroke-dashoffset] duration-300 ease-out motion-reduce:transition-none forced-colors:stroke-[Highlight]",
            // A round cap would leave a dot.
            part === 0 && "opacity-0",
          )}
        />
      </svg>
      {children}
    </span>
  );
}

export type CountdownEndProps = PartProps<"div">;

/** Takes the place of the units when the time is over. Before that it isn't there. */
export const CountdownEnd = forwardRef<HTMLElement, CountdownEndProps>(
  function CountdownEnd(props, ref) {
    const { variant, time } = useCountdown("CountdownEnd");
    const element = usePart(
      (variant === "text" ? "span" : "div") as "div",
      "countdown-end",
      "wrap-break-word",
      props,
      ref,
    );
    return time.ended ? element : null;
  },
);

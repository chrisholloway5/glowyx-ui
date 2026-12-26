"use client";

import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useEffect, useId, useRef, useState } from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { cobalt, coral, sun } from "../../lib/glow.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  BookmarkToggleIcon,
  HeartToggleIcon,
  StarToggleIcon,
  ThumbToggleIcon,
} from "../icons/favorite-icons.js";

export interface LikeButtonOwnProps {
  /**
   * The number beside the icon, shown exactly as it is given: the whole truth, the visitor's own like
   * included. 0 shows no number, and so does null, for one that you don't know yet.
   */
  count?: number | null | undefined;
  /**
   * The number before the first press, which the button then moves by one itself. With
   * `defaultPressed` it has the visitor's own like in it already.
   */
  defaultCount?: number | undefined;
  /** What is drawn, and the colour it takes when it is chosen. Default `"heart"`. */
  icon?: "heart" | "star" | "bookmark" | "thumb" | undefined;
  /** What a press does. It is the button's name, together with the number. Default `"Like"`. */
  label?: string | undefined;
  /** A small burst of light when somebody chooses it. Default `true`. */
  showBurst?: boolean | undefined;
  /** `"outline"` has a border and a background of its own. Default `"ghost"`. */
  variant?: "ghost" | "outline" | undefined;
  /** The height: `sm` 32px, `md` 40px, `lg` 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Default: the visitor's, once the page is awake, and en-US until then. */
  locale?: Intl.LocalesArgument | undefined;
  /** How the number is written. Default: shortened, so that 12,400 is 12K. */
  format?: Intl.NumberFormatOptions | undefined;
}

export type LikeButtonProps = Omit<
  BaseToggle.Props<string>,
  keyof LikeButtonOwnProps | "children" | "value" | "aria-label"
> &
  LikeButtonOwnProps;

// The chosen colours keep 3:1 beside background, card and muted, so in light mode the glows, which
// are too pale for that, are darkened: coral has 3.2:1 at the least and the star's gold 3.1:1. The
// star is gold only at its edge, and full of light inside, as in Rating: all of it in gold is brown.
const icons = {
  heart: {
    Icon: HeartToggleIcon,
    chosen:
      "[--glowyx-like-button-chosen:var(--glowyx-like-button-fill,color-mix(in_oklab,var(--glow-2,oklch(0.7_0.19_30))_calc(88%_+_var(--glow-dark,0)*12%),var(--foreground)))]",
  },
  star: {
    Icon: StarToggleIcon,
    chosen:
      "[--glowyx-like-button-chosen:var(--glowyx-like-button-fill,color-mix(in_oklab,var(--glow-3,oklch(0.87_0.16_95))_calc(64%_+_var(--glow-dark,0)*36%),var(--foreground)))] [--like-button-inside:var(--glowyx-like-button-fill,var(--glow-3,oklch(0.87_0.16_95)))]",
  },
  bookmark: {
    Icon: BookmarkToggleIcon,
    chosen: "[--glowyx-like-button-chosen:var(--glowyx-like-button-fill,var(--primary))]",
  },
  thumb: {
    Icon: ThumbToggleIcon,
    chosen: "[--glowyx-like-button-chosen:var(--glowyx-like-button-fill,var(--primary))]",
  },
};

const variants = {
  ghost: "border-transparent bg-transparent",
  outline: "border-input bg-background shadow-xs",
};

// The space before the icon makes a square of the button without a number. It stays when the first
// like brings one, so that the icon doesn't move under the finger. The burst ends inside the button's
// height, so no box around it cuts it off or begins to scroll.
const sizes = {
  sm: {
    button: "h-8 min-w-8 gap-1.5 px-[0.4375rem] text-[0.8125rem]",
    counted: "pe-2.5",
    burst: "-inset-[0.375rem] [--glowyx-like-button-reach:0.75rem]",
  },
  md: {
    button: "h-10 min-w-10 gap-1.5 px-[0.5625rem] text-sm",
    counted: "pe-3",
    burst: "-inset-2 [--glowyx-like-button-reach:0.95rem]",
  },
  lg: {
    button: "h-11 min-w-11 gap-2 px-[0.5625rem] text-base",
    counted: "pe-3.5",
    burst: "-inset-2 [--glowyx-like-button-reach:1.05rem]",
  },
};

/** Milliseconds that a digit takes to roll, and that a burst takes. */
const rollTime = 240;
const burstTime = 500;
/** Milliseconds between the beginnings of two bursts. */
const burstGap = 300;
/** Milliseconds that an owner who holds `pressed` has to take a like, if it is to burst. */
const answerTime = 2000;

const keyframes = [
  "@keyframes glowyx-like-button-in{from{transform:translateY(var(--glowyx-like-button-from));opacity:0}}",
  "@keyframes glowyx-like-button-out{to{transform:translateY(calc(var(--glowyx-like-button-from) * -1));opacity:0}}",
  "@keyframes glowyx-like-button-ring{from{transform:scale(.4);opacity:0}25%{opacity:.8}to{transform:scale(.82);opacity:0}}",
  "@keyframes glowyx-like-button-speck{",
  "from{transform:rotate(var(--glowyx-like-button-turn)) translateY(-.4rem) scale(.8);opacity:0}30%,60%{opacity:1}",
  "to{transform:rotate(var(--glowyx-like-button-turn)) translateY(calc(var(--glowyx-like-button-reach) * -1)) scale(.5);opacity:0}}",
].join("");

/** Two specks of each light, opposite each other, and none that flies straight at the number. */
const specks = [cobalt, coral, sun, cobalt, coral, sun].map(
  (light, i): CSSProperties => ({
    color: light,
    ["--glowyx-like-button-turn" as string]: `${i * 60}deg`,
  }),
);

/** The number as people see it, and in full. */
function write(
  number: number,
  locale: Intl.LocalesArgument,
  format: Intl.NumberFormatOptions | undefined,
): { shown: string; full: string } {
  const options: Intl.NumberFormatOptions = { notation: "compact", ...format };
  const shown = new Intl.NumberFormat(locale, options).format(number);
  if (options.notation === "standard") return { shown, full: shown };
  const full = new Intl.NumberFormat(locale, {
    ...options,
    notation: "standard",
    // The rounding asked for is that of the short number, and a count has nothing after the point.
    minimumFractionDigits: undefined,
    maximumFractionDigits: undefined,
    minimumSignificantDigits: undefined,
    maximumSignificantDigits: undefined,
    // Not in TypeScript's own types before ES2023.
    ["roundingIncrement" as string]: undefined,
  });
  return { shown, full: full.format(number) };
}

/** The same characters, cut where one that changes meets one that doesn't. */
interface Run {
  at: number;
  before: string;
  after: string;
  changes: boolean;
}

/** What rolls between two numbers, or null when they differ in more than their digits: 999 and 1K. */
function runsOf(before: string, after: string): Run[] | null {
  const [old, now] = [[...before], [...after]];
  if (old.length !== now.length || before === after) return null;
  const digit = /\p{Nd}/u;
  const runs: Run[] = [];
  for (const [at, char] of now.entries()) {
    const was = old[at] ?? "";
    const changes = was !== char;
    if (changes && !(digit.test(was) && digit.test(char))) return null;
    const last = runs.at(-1);
    if (last?.changes === changes) {
      last.before += was;
      last.after += char;
    } else {
      runs.push({ at, before: was, after: char, changes });
    }
  }
  return runs;
}

/** The whole number with a part of it unseen: what stands still, what goes or what comes. */
function Layer({ name, runs, className }: { name: string; runs: Run[]; className?: string }) {
  return (
    <span data-slot={`like-button-${name}`} className={cn("block", className)}>
      {runs.map(({ at, before, after, changes }) => (
        <span
          key={at}
          data-slot="like-button-digits"
          className={changes === (name === "still") ? "invisible" : undefined}
        >
          {name === "out" ? before : after}
        </span>
      ))}
    </span>
  );
}

/**
 * A like with its count, or a star, a bookmark or a thumb. It answers at once and can be taken back.
 * Pass `defaultCount` and it counts by itself, or `count` and it shows what you say.
 */
export const LikeButton = forwardRef<HTMLButtonElement, LikeButtonProps>(function LikeButton(
  {
    pressed: pressedProp,
    defaultPressed = false,
    onPressedChange,
    count,
    defaultCount,
    icon = "heart",
    label = "Like",
    showBurst = true,
    variant = "ghost",
    size = "md",
    locale: ownLocale,
    format,
    className,
    "aria-describedby": describedBy,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(ownLocale);
  const reducedMotion = useReducedMotion();
  const id = useId();
  const [pressed, setPressed] = useControllableState({
    value: pressedProp,
    defaultValue: defaultPressed,
    name: "pressed",
  });

  const [start] = useState({ count: defaultCount, pressed });
  const own = start.count === undefined ? 0 : start.count + Number(pressed) - Number(start.pressed);
  const given = count === undefined ? own : (count ?? 0);
  // NaN isn't at least 1 either.
  const number = given >= 1 ? given : 0;
  const { shown, full } = number ? write(number, locale, format) : { shown: "", full: "" };

  // Whether the next like is one that a person asked for, and may burst.
  const [asked, setAsked] = useState(false);
  const lastBurst = useRef(Number.NEGATIVE_INFINITY);
  const [seen, setSeen] = useState({
    pressed,
    number,
    shown,
    turn: 0,
    roll: null as { runs: Run[]; up: boolean; turn: number } | null,
    burst: 0,
  });
  // While rendering, so that the first frame with the new number is also the first of its movement.
  if (seen.pressed !== pressed || seen.number !== number || seen.shown !== shown) {
    const turn = seen.turn + 1;
    let { roll, burst } = seen;
    if (seen.shown !== shown) {
      // The same number in another language only changes.
      const runs = seen.number === number || reducedMotion ? null : runsOf(seen.shown, shown);
      roll = runs && { runs, up: number > seen.number, turn };
    }
    if (seen.pressed !== pressed) {
      burst = pressed && asked ? turn : 0;
      setAsked(false);
    }
    setSeen({ pressed, number, shown, turn, roll, burst });
  }
  const { roll, burst } = seen;

  // One that the owner has refused, or what the page sets much later would seem to answer the press.
  useEffect(() => {
    if (!asked) return;
    const timer = setTimeout(() => setAsked(false), answerTime);
    return () => clearTimeout(timer);
  }, [asked]);

  // Not animationend: in a hidden box it never comes, and the movement would play once it is shown.
  useEffect(() => {
    if (!roll) return;
    const timer = setTimeout(() => setSeen((now) => ({ ...now, roll: null })), rollTime);
    return () => clearTimeout(timer);
  }, [roll]);
  useEffect(() => {
    if (!burst) return;
    const timer = setTimeout(() => setSeen((now) => ({ ...now, burst: 0 })), burstTime);
    return () => clearTimeout(timer);
  }, [burst]);

  const { Icon, chosen } = icons[icon];
  const classes = sizes[size];
  const isShort = shown !== full;

  return (
    <BaseToggle
      ref={ref}
      data-slot="like-button"
      data-variant={variant}
      data-size={size}
      aria-describedby={[describedBy, isShort && id].filter(Boolean).join(" ") || undefined}
      className={mergeClassName(
        cn(
          // Holds hidden text, which would otherwise escape a box that scrolls.
          "relative inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) select-none items-center justify-center whitespace-nowrap",
          "rounded-(--glowyx-like-button-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) border font-medium text-muted-foreground data-pressed:text-foreground",
          "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
          "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
          // Still while it is out of use, in a disabled fieldset too, as in Toggle.
          "[:where(&:not(:disabled,[data-disabled]))]:hover:bg-muted [:where(&:not(:disabled,[data-disabled]))]:hover:text-foreground",
          "[:where(&:not(:disabled,[data-disabled]))]:active:bg-[color-mix(in_oklab,var(--muted)_90%,var(--foreground))]",
          "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
          "forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
          "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
          "[&_svg]:pointer-events-none",
          variants[variant],
          classes.button,
          shown && classes.counted,
          chosen,
        ),
        className,
      )}
      {...props}
      pressed={pressed}
      onPressedChange={(next, details) => {
        onPressedChange?.(next, details);
        if (details.isCanceled) return;
        const now = performance.now();
        const bursts = next && showBurst && !reducedMotion && now - lastBurst.current >= burstGap;
        if (bursts) lastBurst.current = now;
        setAsked(bursts);
        setPressed(next);
      }}
    >
      <span data-slot="like-button-icon" className="relative flex shrink-0">
        <Icon
          on={pressed}
          size={size}
          // Forced colours leave a colour that is set on an svg as it is.
          className={
            pressed
              ? "text-(--glowyx-like-button-chosen) forced-colors:text-inherit [&_[data-slot$=-fill]]:fill-(--like-button-inside,currentColor) forced-colors:[&_[data-slot$=-fill]]:fill-current"
              : ""
          }
        />
        {burst > 0 && (
          <span
            key={burst}
            data-slot="like-button-burst"
            aria-hidden="true"
            className={cn("pointer-events-none absolute forced-colors:hidden", classes.burst)}
          >
            <span
              data-slot="like-button-ring"
              className="absolute inset-0 animate-[glowyx-like-button-ring_440ms_60ms_cubic-bezier(0.16,0.76,0.3,1)_both] rounded-full border-[1.5px] border-(--glowyx-like-button-chosen)"
            />
            {specks.map((style, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: the six never change
                key={i}
                data-slot="like-button-speck"
                className="absolute start-1/2 top-1/2 -m-0.5 size-1 animate-[glowyx-like-button-speck_440ms_60ms_cubic-bezier(0.16,0.76,0.3,1)_both] rounded-full bg-current shadow-[0_0_4px_currentColor]"
                style={style}
              />
            ))}
          </span>
        )}
      </span>
      {/* In one piece, as the number below may be in several. */}
      <span data-slot="like-button-label" className="sr-only" suppressHydrationWarning>
        {shown ? `${label} ${shown}` : label}
      </span>
      {shown && (
        <span
          data-slot="like-button-count"
          data-direction={roll ? (roll.up ? "up" : "down") : undefined}
          aria-hidden="true"
          // On its own from the text around: "12 mil" in a right-to-left page.
          dir="auto"
          className={cn(
            "relative overflow-y-clip tabular-nums",
            roll &&
              (roll.up ? "[--glowyx-like-button-from:100%]" : "[--glowyx-like-button-from:-100%]"),
          )}
          suppressHydrationWarning
        >
          {/* Each layer has the whole number in it. Digits in boxes of their own would stand in the
              wrong order in a language that is written from right to left. */}
          {roll ? (
            <>
              <Layer name="still" runs={roll.runs} />
              <Layer
                key={`out ${roll.turn}`}
                name="out"
                runs={roll.runs}
                className="absolute inset-0 animate-[glowyx-like-button-out_240ms_ease-out_both]"
              />
              <Layer
                key={`in ${roll.turn}`}
                name="in"
                runs={roll.runs}
                className="absolute inset-0 animate-[glowyx-like-button-in_240ms_ease-out_both]"
              />
            </>
          ) : (
            shown
          )}
        </span>
      )}
      {isShort && (
        <span id={id} hidden suppressHydrationWarning>
          {full}
        </span>
      )}
      {(roll || burst > 0) && (
        // Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it.
        <style {...{ href: "glowyx-like-button", precedence: "default" }}>{keyframes}</style>
      )}
    </BaseToggle>
  );
});

"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  cloneElement,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useThrottledCallback } from "../../hooks/use-throttled-callback.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";
import { unwrapElement } from "../../lib/unwrap-element.js";

export interface IndicatorOwnProps {
  /**
   * What the mark means, such as `"3 unread messages"`, with the true number in it. It is added to the
   * description of the control inside, or read after what is inside. `""` when the page says it already.
   */
  label: string;
  /** The number. 0, a number below it and NaN show nothing. */
  count?: number | undefined;
  /** The highest number that is written out: from the next one on it says `99+`. Default 99. */
  max?: number | undefined;
  /** Shows a 0 too. Default `false`. */
  showZero?: boolean | undefined;
  /** A dot in place of the number. A count of 0 hides it too. Default `false`. */
  dot?: boolean | undefined;
  /** A short text such as `"New"`, or an icon, in place of the number. */
  content?: ReactNode | undefined;
  /** What it means. Default `"error"`, the colour people know from unread messages. */
  tone?: Tone | undefined;
  /** The mark's height: 16, 18 or 20px, and 8, 10 or 12px for a dot. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The corner. The end is right, or left where people read from right to left. Default `"top-end"`. */
  position?: "top-end" | "top-start" | "bottom-end" | "bottom-start" | undefined;
  /**
   * The shape of what is inside: on a `circle` the mark sits on the round edge, as on an avatar or a
   * round button, on a `square` on the very corner. Default `"circle"`.
   */
  shape?: "circle" | "square" | undefined;
  /** Moves the mark inwards, in px or as a CSS length, where a box around it would cut it off. Default 0. */
  inset?: number | string | undefined;
  /** A slow ring round the mark, for what is going on right now. Default `false`. */
  pulse?: boolean | undefined;
  /** Has a screen reader read the label when it changes, once in ten seconds at most. Default `false`. */
  live?: boolean | undefined;
  /** One element, such as a button or an avatar. Without it the mark stands alone, as at the end of a row. */
  children?: ReactNode | undefined;
}

export type IndicatorProps = IndicatorOwnProps & Omit<PartProps<"span">, keyof IndicatorOwnProps>;

/** The most often a label that changes is read, in milliseconds. */
const PAUSE = 10_000;

const fills: Record<Tone, string> = {
  default: "bg-muted-foreground text-background",
  brand: "bg-(--glowyx-indicator-fill,--theme(--color-primary)) text-primary-foreground",
  info: "bg-info text-info-foreground",
  success: "bg-success text-success-foreground",
  warning: "bg-warning text-warning-foreground",
  error: "bg-destructive text-destructive-foreground",
};

const markClasses = {
  base: cn(
    "relative isolate inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-full font-semibold leading-none tabular-nums [print-color-adjust:exact]",
    // In the dark it gives a little light.
    "shadow-[0_0_0.625rem_color-mix(in_oklab,var(--glowyx-tone)_calc(var(--glow-dark,0)*50%),transparent)]",
  ),
  // The gap between the mark and what it lies on.
  over: "ring-2 ring-[color:var(--glowyx-indicator-gap,--theme(--color-background))]",
  text: {
    sm: "h-4 min-w-4 px-1 text-[0.625rem]",
    md: "h-4.5 min-w-4.5 px-[0.3125rem] text-[0.6875rem]",
    lg: "h-5 min-w-5 px-1.5 text-xs",
  },
  icon: "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.1em] forced-colors:border",
  // Its colour is all it shows, and yellow alone is too faint for that. Forced colours leave the border.
  dot: "bg-(--glowyx-tone) forced-colors:border-6 forced-colors:border-[CanvasText]",
  dotSize: { sm: "size-2", md: "size-2.5", lg: "size-3" },
  // Behind the number. The browser's compositor moves it, with nothing to paint again.
  pulse: cn(
    "after:absolute after:inset-0 after:-z-1 after:animate-[glowyx-indicator-ping_2.4s_cubic-bezier(0,0,0.2,1)_infinite] after:rounded-full after:bg-(--glowyx-tone)",
    "after:opacity-[calc(0.55_+_0.2_*_var(--glow-dark,0))] motion-reduce:after:animate-none motion-reduce:after:opacity-30 forced-colors:motion-reduce:after:hidden",
  ),
  // Standing still, the ring of a dot is as large as the dot. Round a number that would be too much.
  still: { dot: "motion-reduce:after:scale-200", text: "motion-reduce:after:-inset-1" },
};

/**
 * A square as high as the element, at its start or its end: a share of its side is the same way in from
 * the side as from the top, also on a button that is wider than high.
 */
const boxes = { start: "start-0", end: "end-0" };

const places = {
  "top-end":
    "top-(--glowyx-indicator-at) end-(--glowyx-indicator-at) translate-x-1/2 -translate-y-1/2 rtl:-translate-x-1/2",
  "top-start":
    "top-(--glowyx-indicator-at) start-(--glowyx-indicator-at) -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2",
  "bottom-end":
    "bottom-(--glowyx-indicator-at) end-(--glowyx-indicator-at) translate-x-1/2 translate-y-1/2 rtl:-translate-x-1/2",
  "bottom-start":
    "bottom-(--glowyx-indicator-at) start-(--glowyx-indicator-at) -translate-x-1/2 translate-y-1/2 rtl:translate-x-1/2",
};

const keyframes = "@keyframes glowyx-indicator-ping{75%,100%{transform:scale(2);opacity:0}}";

/** Where a circle meets the diagonal of the square around it: (1 - √½) / 2 of its side. */
const edge = { circle: "14.645%", square: "0%" };

/** A number, a dot or a word on the corner of the element inside it. It takes no room and no press. */
export const Indicator = forwardRef<HTMLSpanElement, IndicatorProps>(function Indicator(
  {
    label,
    count,
    max = 99,
    showZero = false,
    dot = false,
    content,
    tone: ownTone = "error",
    size = "md",
    position = "top-end",
    shape = "circle",
    inset = 0,
    pulse = false,
    live = false,
    children,
    ...props
  },
  ref,
) {
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const tone = Object.hasOwn(fills, ownTone) ? ownTone : "default";

  // A comparison with NaN is false.
  const number = count === undefined ? undefined : count > 0 ? Math.floor(count) : 0;
  const hasContent = content != null && typeof content !== "boolean" && content !== "";
  const shown = number === 0 ? showZero : number !== undefined || dot || hasContent;
  const written = number !== undefined && number > max ? `${max}+` : number;

  const describes = shown && label !== "";
  const wraps = children != null && children !== false;
  const child = unwrapElement(children);
  const control =
    describes && isValidElement<{ "aria-describedby"?: string }>(child) && child.type !== Fragment
      ? cloneElement(child, {
          "aria-describedby": [child.props["aria-describedby"], id].filter(Boolean).join(" "),
        })
      : child;

  // A control says its description itself. Everything else, such as a picture, doesn't, and there the
  // label has to be read as text.
  const [described, setDescribed] = useState(false);
  // eslint-disable-next-line -- what it depends on is chosen on purpose
  useEffect(() => {
    const holder = root.current?.querySelector<HTMLElement>(`[aria-describedby~="${id}"]`);
    setDescribed(Boolean(holder && holder.tabIndex >= 0));
  });

  const { announce, region } = useAnnounce();
  const say = useThrottledCallback(announce, PAUSE);
  const said = useRef(label);
  useEffect(() => {
    if (said.current === label) return;
    said.current = label;
    if (live) say(label);
  }, [label, live, say]);

  const still = useReducedMotion();
  const drawn = useRef(written);
  useEffect(() => {
    if (drawn.current === written) return;
    drawn.current = written;
    // Not every environment can animate (jsdom, for one).
    if (still || typeof mark.current?.animate !== "function") return;
    mark.current.animate([{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], {
      duration: 240,
      easing: "ease-out",
    });
  }, [written, still]);

  const face = shown && (
    <span
      ref={mark}
      data-slot="indicator-mark"
      aria-hidden="true"
      className={cn(
        toneRing[tone],
        markClasses.base,
        dot
          ? [markClasses.dot, markClasses.dotSize[size]]
          : [fills[tone], markClasses.text[size], markClasses.icon],
        pulse && [markClasses.pulse, markClasses.still[dot ? "dot" : "text"]],
        wraps && ["absolute", markClasses.over, places[position]],
      )}
    >
      {!dot && (hasContent ? content : <span dir="ltr">{written}</span>)}
    </span>
  );

  const element = usePart(
    "span",
    "indicator",
    // Holds the hidden label, which would otherwise escape a box that scrolls.
    cn("relative inline-flex", wraps ? "min-w-0 max-w-full" : "shrink-0 align-middle"),
    {
      ...props,
      children: (
        <>
          {control}
          {describes && (
            <span
              id={id}
              data-slot="indicator-label"
              aria-hidden={described || undefined}
              className="sr-only"
            >
              {/* A space that no browser drops keeps it from the name in front, in a link that holds both. */}
              {`\u00a0${label}`}
            </span>
          )}
          {wraps && face ? (
            <span
              data-slot="indicator-corner"
              className={cn(
                "pointer-events-none absolute top-0 aspect-square h-full",
                boxes[position.endsWith("start") ? "start" : "end"],
              )}
              style={
                {
                  "--glowyx-indicator-at": `calc(${edge[shape]} + ${typeof inset === "number" ? `${inset}px` : inset})`,
                } as CSSProperties
              }
            >
              {face}
            </span>
          ) : (
            face
          )}
          {live && region}
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          {pulse && shown && (
            <style {...{ href: "glowyx-indicator", precedence: "default" }}>{keyframes}</style>
          )}
        </>
      ),
    },
    useMergedRefs<HTMLElement>(root, ref as ForwardedRef<HTMLElement>),
    {
      "data-tone": tone,
      "data-size": size,
      "data-position": wraps ? position : undefined,
    },
  );
  return wraps || shown || live ? element : null;
});

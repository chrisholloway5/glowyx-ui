"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type CSSProperties,
  type FocusEvent,
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useFrame } from "../../hooks/use-frame.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { pausedValue, useRunning, useSpeed } from "../../hooks/use-running.js";
import { within } from "../../lib/effect-numbers.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** Pixels per second at speed 1. */
const PIXELS = 40;
/** One loop on the animation's own clock, in milliseconds. Its rate alone sets the pace, so no change moves the row. */
const LOOP = 60_000;
/** Seconds to glide to a stop, and back to full pace. */
const STOP = 0.45;
const START = 0.6;
/** Room between an item that has the focus and the row's ends, in pixels. */
const ROOM = 16;
/** The most groups a row may have, whatever its content measures. */
const MOST = 100;

/** Tab goes into these whatever their `tabIndex` says. */
const loud = "iframe,object,embed,audio[controls],video[controls],[contenteditable]";

const soft = "min(var(--glowyx-marquee-fade),12%)";
const mask = `linear-gradient(to right,transparent,#000 ${soft},#000 calc(100% - ${soft}),transparent)`;
const thumb = "var(--input,oklch(0.65 0.015 265))";
const styles = [
  "@keyframes glowyx-marquee-scroll{to{transform:translateX(var(--glowyx-marquee-shift))}}",
  "@media (prefers-reduced-motion: no-preference){",
  "[data-glowyx-marquee]:not([data-still]) [data-marquee-track]",
  "{animation:glowyx-marquee-scroll 60s linear infinite;",
  "animation-direction:var(--glowyx-marquee-direction,normal)}",
  // No soft ends while somebody reads by hand or with the keyboard.
  "@media (forced-colors: none){",
  "[data-glowyx-marquee]:not([data-still=hand]):not(:has(:focus-visible))",
  `{-webkit-mask-image:${mask};mask-image:${mask}}}}`,
  "[data-glowyx-marquee][data-paused] [data-marquee-track]{animation-play-state:paused}",
  // The scrollbar shows only while the row is paused: before hydration it would shift the page.
  "[data-glowyx-marquee]{scrollbar-width:none}[data-glowyx-marquee]::-webkit-scrollbar{display:none}",
  // Chromium ignores ::-webkit-scrollbar with any other value than auto.
  "[data-glowyx-marquee][data-still=hand]{scrollbar-width:auto}",
  "[data-glowyx-marquee][data-still=hand]::-webkit-scrollbar{display:block;height:6px}",
  "[data-glowyx-marquee][data-still=hand]::-webkit-scrollbar-thumb",
  `{border-radius:9px;background:${thumb}}`,
  "@supports not selector(::-webkit-scrollbar){[data-glowyx-marquee][data-still=hand]",
  `{scrollbar-width:thin;scrollbar-color:${thumb} transparent}}`,
  "@media (forced-colors: active){[data-glowyx-marquee][data-still=hand]::-webkit-scrollbar-thumb",
  "{background:ButtonText}}",
].join("");

export interface MarqueeOwnProps {
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less does what `paused` does. Default `1`: 40
   * pixels a second, however much the row holds.
   */
  speed?: number | undefined;
  /** Space between items, in pixels, from 0 to 1000. Default `48`. */
  gap?: number | undefined;
  /**
   * Width of the soft fade at each end, in pixels, from 0 to 1000 and up to 12% of the row. `0` for
   * none. Default `64`.
   */
  fade?: number | undefined;
  /** Moves towards the end of the line instead of the start. Default `false`. */
  reverse?: boolean | undefined;
  /**
   * Stops the row and lets people scroll it by hand. Give them a button that sets it: hovering alone
   * is not enough. Default `false`.
   */
  paused?: boolean | undefined;
}

export type MarqueeProps = Omit<useRender.ComponentProps<"div">, "ref"> & MarqueeOwnProps;

/** What is rendered together, so that the shift always fits the number of groups. */
interface Row {
  /** `false` on the server and until the first effect. */
  live: boolean;
  /** A row to scroll by hand: before hydration, and while it is paused. */
  still: boolean;
  /** Groups on the page, the caller's own included. */
  groups: number;
  rtl: boolean;
  /** Height of the scrollbar, in pixels. */
  bar: number;
  /** The row needs a Tab stop of its own: it scrolls, and nothing in it takes focus. */
  stop: boolean;
  /** A repeat holds something that only `inert` keeps out of the Tab order. */
  inert: boolean;
}

/** The server's row. Without script people scroll it by hand, and its first item stands first. */
const sent: Row = {
  live: false,
  still: true,
  groups: 2,
  rtl: false,
  bar: 0,
  stop: false,
  inert: true,
};

const allIn = (element: Element) => [...element.querySelectorAll<HTMLElement>("*")];

const px = (value: string) => Number.parseFloat(value) || 0;

/** An element's width as it is laid out. Its box on the screen is another in a parent with a `transform`. */
const widthOf = (element: Element) =>
  px(getComputedStyle(element).width) || element.getBoundingClientRect().width;

/**
 * Where the row is, in its own pixels: how far the first group is past the place where it rests, how
 * wide it is, how far it is from that place to the row's far end, and the scrollbar's height.
 */
function measureRow(root: HTMLElement, group: Element) {
  const css = getComputedStyle(root);
  const rtl = css.direction === "rtl";
  const box = root.getBoundingClientRect();
  const from = group.getBoundingClientRect();
  const loop = widthOf(group);
  /** Pixels on the screen for one of the row's own. */
  const scale = from.width / loop || 1;
  const padding = px(rtl ? css.paddingRight : css.paddingLeft);
  const border = px(rtl ? css.borderRightWidth : css.borderLeftWidth);
  const borders = px(css.borderTopWidth) + px(css.borderBottomWidth);
  return {
    rtl,
    from,
    scale,
    loop,
    by: (rtl ? from.right - box.right : box.left - from.left) / scale + border + padding,
    width: root.clientWidth - padding,
    bar: Math.max(0, Math.round(root.offsetHeight - root.clientHeight - borders)),
  };
}

/** The animation that moves the track. There is none while the row is still or motion is reduced. */
const clockOf = (track: Element | null) =>
  typeof track?.getAnimations === "function"
    ? track
        .getAnimations()
        .find((one) => (one as CSSAnimation).animationName === "glowyx-marquee-scroll")
    : undefined;

/** How many groups reach `far` pixels past the row's start. A row that runs needs one more to move into view. */
const groupsFor = (still: boolean, far: number, width: number) =>
  Math.min(MOST, Math.max(still ? 1 : 2, Math.ceil(far / width) + (still ? 0 : 1)));

/**
 * A row of your own content that scrolls without end. It glides to a stop under the pointer, and
 * brings what the keyboard reaches into view. Each direct child is one item. The items are rendered
 * more than once, so leave out form fields, players and elements with an `id`.
 */
export const Marquee = forwardRef<HTMLElement, MarqueeProps>(function Marquee(
  {
    speed,
    gap = 48,
    fade = 64,
    reverse = false,
    paused = false,
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLDivElement>(null);
  const { rate, stopped } = useSpeed(speed, paused);
  const running = useRunning(ref, stopped);
  const reduced = useReducedMotion();

  const [row, setRow] = useState(sent);
  /** Keeps the old object when nothing in it changes, or the observers would render for ever. */
  const change = useCallback((next: Partial<Row>) => {
    setRow((now) =>
      Object.entries(next).some(([key, value]) => now[key as keyof Row] !== value)
        ? { ...now, ...next }
        : now,
    );
  }, []);

  /** 0 at rest, 1 at full pace. */
  const pace = useRef(0);
  /** Where `pace` rests, 0 or 1, or -1 while it is on its way. */
  const [arrived, setArrived] = useState(0);
  const holds = useRef({ pointer: false, focus: false });
  const [held, setHeld] = useState(false);
  const goal = held ? 0 : 1;

  const hold = useCallback((by: { pointer?: boolean; focus?: boolean }) => {
    Object.assign(holds.current, by);
    const now = holds.current.pointer || holds.current.focus;
    setHeld(now);
    setArrived(pace.current === (now ? 0 : 1) ? pace.current : -1);
  }, []);

  /** What the callbacks below read. It stands before every effect that calls one. */
  const latest = useRef({ rate, reverse, still: row.still });
  useBrowserLayoutEffect(() => {
    latest.current = { rate, reverse, still: row.still };
  });

  const setRate = useCallback(() => {
    const clock = clockOf(track.current);
    const width = first.current && widthOf(first.current);
    if (!clock || !width) return;
    // Never 0: Chromium draws an animation that is paused at rate 0 at its first frame.
    clock.playbackRate =
      ((latest.current.rate * PIXELS * LOOP) / 1000 / width) * Math.max(pace.current, 0.001);
  }, []);

  /** Puts the row `by` pixels past the place where it rests, whichever form it has. */
  const moveTo = useCallback((by: number) => {
    const root = ref.current;
    const width = first.current && widthOf(first.current);
    if (!root || !width) return;
    if (latest.current.still) {
      const left = getComputedStyle(root).direction === "rtl" ? -by : by;
      root.scrollTo?.({ left, behavior: "instant" });
      return;
    }
    const clock = clockOf(track.current);
    if (!clock) return;
    const part = latest.current.reverse ? 1 - by / width : by / width;
    clock.currentTime =
      (Math.floor(Number(clock.currentTime) / LOOP) + Math.min(part, 0.99999)) * LOOP;
  }, []);

  const measure = useCallback(() => {
    const root = ref.current;
    const group = first.current;
    if (!root || !group) return;
    const { still } = latest.current;
    const { rtl, loop, width, bar } = measureRow(root, group);
    // Without a width there is nothing to go by: no children, or display: none.
    if (width <= 0 || !loop) return;
    change({
      // Somebody may have scrolled further than one group. A pixel less, for what browsers round.
      groups: groupsFor(still, still ? Math.abs(root.scrollLeft) + width - 1 : width, loop),
      rtl,
      bar: still ? bar : 0,
      stop:
        still &&
        root.scrollWidth > root.clientWidth + 1 &&
        !allIn(group).some((el) => el.tabIndex >= 0 && !el.matches(":disabled")),
    });
    setRate();
  }, [change, setRate]);

  // The other direction would mirror the row, so its clock is turned round with it. Before the next
  // effect reads where the row is: by now the page has the new direction.
  const turned = useRef(reverse);
  useBrowserLayoutEffect(() => {
    if (turned.current === reverse) return;
    turned.current = reverse;
    const clock = clockOf(track.current);
    if (!clock) return;
    const loops = Number(clock.currentTime) / LOOP;
    const whole = Math.floor(loops);
    clock.currentTime = (whole + Math.min(1 - (loops - whole), 0.99999)) * LOOP;
  }, [reverse]);

  // From moving to scrolled and back, in two steps that both land before the browser paints. First,
  // while the page still shows the old form: read where the row is, then change the form.
  const place = useRef(0);
  useBrowserLayoutEffect(() => {
    const root = ref.current;
    let groups: number | undefined;
    if (root && first.current) {
      const { by, loop, width } = measureRow(root, first.current);
      if (loop) place.current = ((by % loop) + loop) % loop;
      if (loop && width > 0)
        groups = groupsFor(stopped, stopped ? place.current + width : width, loop);
    }
    pace.current = 0;
    setArrived(0);
    change({ live: true, still: stopped, ...(groups && { groups }) });
  }, [stopped, change]);

  // Then, in the new form: put the row back there.
  useBrowserLayoutEffect(() => {
    if (!row.live) return;
    if (!row.still && ref.current) ref.current.scrollLeft = 0;
    moveTo(place.current);
    measure();
  }, [row.live, row.still, moveTo, measure]);

  useBrowserLayoutEffect(setRate, [rate, setRate]);

  useFrame(
    (delta) => {
      pace.current = held
        ? Math.max(0, pace.current - delta / STOP)
        : Math.min(1, pace.current + delta / START);
      setRate();
      if (pace.current === goal) setArrived(goal);
    },
    running && !row.still && !reduced && arrived !== goal,
  );

  const attach = useCallback(
    (root: HTMLElement) => {
      const moving = track.current;
      const group = first.current;
      if (!moving || !group) return;
      /** The repeats work with a mouse, but Tab never goes into them. */
      const hush = () => {
        let inert = false;
        for (const copy of moving.querySelectorAll("[data-marquee-copy]")) {
          if (copy.querySelector(loud)) inert = true;
          for (const el of allIn(copy)) {
            if (el.localName.includes("-")) inert = true;
            else if (el.tabIndex >= 0) el.tabIndex = -1;
          }
        }
        change({ inert });
        // An element that is removed sends no blur.
        if (holds.current.focus && !group.matches(":focus-within")) hold({ focus: false });
      };
      hush();
      // Not React's own: to them a dialog that an item opens is part of the row, wherever it stands,
      // and a pointer that goes from the row to the dialog never leaves.
      const enter = (event: PointerEvent) => {
        if (event.pointerType !== "touch") hold({ pointer: true });
      };
      const leave = () => hold({ pointer: false });
      root.addEventListener("pointerenter", enter);
      root.addEventListener("pointerleave", leave);
      // Somebody who tabbed into the row before the script came keeps it still.
      if (group.querySelector(":focus-visible")) hold({ focus: true });
      const changes = new MutationObserver(hush);
      changes.observe(moving, {
        childList: true,
        subtree: true,
        attributeFilter: ["tabindex", "href", "disabled"],
      });
      const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : undefined;
      sizes?.observe(root);
      sizes?.observe(group);
      return () => {
        changes.disconnect();
        sizes?.disconnect();
        root.removeEventListener("pointerenter", enter);
        root.removeEventListener("pointerleave", leave);
        // The element goes with the pointer still over it, and nothing says that it left.
        hold({ pointer: false, focus: false });
      };
    },
    [change, hold, measure],
  );
  useAttach(ref, attach);

  /** Brings what has the focus, or the whole item around it, inside both ends of the row. */
  const show = (target: Element) => {
    const root = ref.current;
    const group = first.current;
    if (reduced || !root || !group) return;
    const { rtl, from, scale, loop, by, width } = measureRow(root, group);
    let item = target;
    while (item.parentElement && item.parentElement !== group) item = item.parentElement;
    let box = item.getBoundingClientRect();
    if (box.width / scale > width - 2 * ROOM) box = target.getBoundingClientRect();
    const at = (rtl ? from.right - box.right : box.left - from.left) / scale;
    const least = at + box.width / scale + ROOM - width;
    const most = at - ROOM;
    // The pause comes a frame later. Not quite at a loop's end, which would take the item away in it.
    const end = latest.current.still ? 0 : 0.1;
    const to = by < least ? least : Math.min(by, most);
    const next = Math.max(end, Math.min(loop - 1, to));
    if (next !== by) moveTo(next);
  };

  const own: Record<string, unknown> = {
    "data-glowyx-marquee": "",
    "data-paused": pausedValue(stopped, running && !(held && arrived === 0)),
    "data-still": row.still ? (row.live ? "hand" : "") : undefined,
    // -1, because Firefox makes every scroller a Tab stop.
    ...(row.live && row.still && !reduced && { tabIndex: row.stop ? 0 : -1 }),
    onFocus: ({ target }: FocusEvent<HTMLElement>) => {
      const group = first.current;
      if (!group) return;
      const visible = target.matches(":focus-visible");
      const copy = target.closest("[data-marquee-copy]");
      if (copy) {
        // Focus never stays in what assistive tech can't see. The click still reaches the repeat.
        const twin = allIn(group)[allIn(copy).indexOf(target)];
        if (twin?.localName === target.localName) {
          twin.focus({ preventScroll: !(row.still && visible) });
        }
        return;
      }
      if (!group.contains(target)) return;
      // A link keeps the focus after a click with the mouse, and the row would never start again.
      if (visible) {
        pace.current = 0;
        setRate();
      }
      hold({ focus: visible });
      if (visible) show(target);
    },
    onBlur: ({ currentTarget, relatedTarget }: FocusEvent<HTMLElement>) => {
      if (!(relatedTarget instanceof Node && currentTarget.contains(relatedTarget))) {
        hold({ focus: false });
      }
    },
    className: cn(
      "glowyx relative box-border w-full contain-inline-size pt-3 pb-[calc(12px-var(--glowyx-marquee-bar,0px))]",
      row.still ? "scroll-px-4 overflow-x-auto overflow-y-hidden" : "overflow-x-clip",
      "motion-reduce:overflow-visible",
      "focus-visible:outline-3 focus-visible:outline-ring focus-visible:-outline-offset-3",
      className,
    ),
    style: {
      "--glowyx-marquee-gap": `${within(gap, 0, 1000, 48)}px`,
      "--glowyx-marquee-fade": `${within(fade, 0, 1000, 64)}px`,
      "--glowyx-marquee-direction": reverse ? "reverse" : "normal",
      "--glowyx-marquee-shift": `${(row.rtl ? 100 : -100) / row.groups}%`,
      "--glowyx-marquee-bar": `${row.bar}px`,
      ...style,
    } as CSSProperties,
    children: (
      <>
        <div
          ref={track}
          data-marquee-track=""
          className="glowyx flex w-max motion-reduce:w-full"
          // A row that was hidden and is shown again has a new animation, at a rate of 1.
          onAnimationStart={setRate}
        >
          {Array.from({ length: row.groups }, (_, i) => {
            const copy: Record<string, unknown> = {
              "data-marquee-copy": "",
              "aria-hidden": "true",
              // The word, because only it works in React 18 and 19 alike.
              inert: row.inert ? "inert" : undefined,
            };
            return (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: every group is the same
                key={i}
                ref={i ? undefined : first}
                data-marquee-group=""
                className={cn(
                  "glowyx box-border flex shrink-0 items-center gap-(--glowyx-marquee-gap) px-[calc(var(--glowyx-marquee-gap)/2)]",
                  "motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-[calc(var(--glowyx-marquee-gap)/2)]",
                  i > 0 && "select-none motion-reduce:hidden",
                )}
                {...(i > 0 && copy)}
              >
                {children}
              </div>
            );
          })}
        </div>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-marquee", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(props, own),
  });
});

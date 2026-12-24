"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useCallback, useEffect, useRef } from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { seconds, within } from "../../lib/effect-numbers.js";

const root = "[data-glowyx-hover-fill]";
/** A button that can't be pressed doesn't answer. */
const idle = ":disabled,[data-disabled],[aria-disabled=true]";
/** What the parent is while people are on its page. */
const here = "[aria-current]:not([aria-current=false])";

const styles = [
  "[data-hover-fill-front]{background:var(--glowyx-hover-fill-color);clip-path:circle(0%);",
  "transition:clip-path var(--glowyx-hover-fill-time) cubic-bezier(.4,0,.2,1)}",
  // It lies over what the parent does when it is pressed, so it answers a press itself.
  "[data-hover-fill-host]:active [data-hover-fill-front]{filter:brightness(.92)}",
  `[data-hover-fill-host]:is(${idle}) [data-hover-fill-front]{display:none}`,
  // Without a script too, and with no second fill on top of it under a pointer.
  `${root}[data-current]:is(${here} *){background:var(--glowyx-hover-fill-color)}`,
  // Paper has no fill, so there the words keep their own colour.
  `@media screen{[data-hover-fill-host][data-filled]:not(${idle}),[data-hover-fill-host=current]:is(${here})`,
  "{color:var(--glowyx-hover-fill-text)}}",
  // Over the shape that the script sets on the element itself.
  "@media (prefers-reduced-motion:reduce){",
  "[data-hover-fill-front]{clip-path:none!important;opacity:0;transition:opacity .2s linear}",
  "[data-hover-fill-host][data-filled] [data-hover-fill-front]{opacity:1}}",
].join("");

/** A place on the parent, as shares of its width and height from the top left. */
interface Place {
  x: number;
  y: number;
  /** Nobody came from anywhere: the keyboard, or `from="center"`. */
  middle?: boolean | undefined;
}

const middle: Place = { x: 0.5, y: 0.5, middle: true };
const percent = (share: number) => `${Number((share * 100).toFixed(2))}%`;

/** The two ends of the way, as clip-paths that the browser can go between. All in percent, so a new size changes nothing. */
function shapeAt({ x, y, middle }: Place, shape: "circle" | "edge", w: number, h: number) {
  if (shape === "circle") {
    // To the farthest corner. A radius in percent counts from the diagonal over the root of 2.
    const far = Math.hypot(Math.max(x, 1 - x) * w, Math.max(y, 1 - y) * h);
    const full = (far * Math.SQRT2) / (Math.hypot(w, h) || 1);
    const at = `at ${percent(x)} ${percent(y)}`;
    return {
      shut: `circle(0% ${at})`,
      open: `circle(${percent(Math.max(full, 0.71) + 0.01)} ${at})`,
    };
  }
  const sides = [y * h, (1 - x) * w, (1 - y) * h, x * w];
  const nearest = sides.indexOf(Math.min(...sides));
  // An inset names the side opposite the one it comes from.
  const shut = middle
    ? "0% 50% 0% 50%"
    : sides.map((_, i) => ((i + 2) % 4 === nearest ? "100%" : "0%")).join(" ");
  return { shut: `inset(${shut})`, open: "inset(0%)" };
}

export interface HoverFillOwnProps {
  /**
   * Where the colour comes from, and goes back to: the point where the pointer crosses the edge, or
   * always the same place. Default `"pointer"`.
   */
  from?: "pointer" | "start" | "bottom" | "center" | undefined;
  /** A growing disc, or a straight front. Default `"circle"`. */
  shape?: "circle" | "edge" | undefined;
  /** The colour that fills the parent. Default the theme's primary colour. */
  color?: string | undefined;
  /** The colour of the parent's words while it is filled. Default the one that is read on primary. */
  textColor?: string | undefined;
  /** How long it takes, in seconds, from 0 to 5. Default `0.35`. */
  duration?: number | undefined;
  /** Keeps the parent filled while it has `aria-current`. Default `true`. */
  current?: boolean | undefined;
}

/** No children: Hover Fill lies under the words of its parent, and is hidden from assistive tech. */
export type HoverFillProps = Omit<useRender.ComponentProps<"span">, "ref" | "children" | "color"> &
  HoverFillOwnProps;

/**
 * Colour that floods a button, link or row from where the pointer comes in, and drains to where it
 * leaves. Put it first inside the parent, which needs `position: relative` and `isolation: isolate`.
 */
export const HoverFill = forwardRef<HTMLElement, HoverFillProps>(function HoverFill(
  {
    from = "pointer",
    shape = "circle",
    color = "var(--primary)",
    textColor = "var(--primary-foreground)",
    duration = 0.35,
    current = true,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const time = within(duration, 0, 5, 0.35);

  const attach = useCallback(
    (el: HTMLElement) => {
      let host = el.parentElement;
      // Button keeps an icon in a part that has no box.
      while (host?.parentElement && getComputedStyle(host).display === "contents")
        host = host.parentElement;
      const front = el.querySelector<HTMLElement>("[data-hover-fill-front]");
      if (!host || !front) return undefined;
      const parent = host;

      parent.dataset.hoverFillHost = current ? "current" : "";
      // Over the parent's border too, or a line of another colour would stay around the fill.
      el.style.inset = getComputedStyle(parent).borderWidth.replace(/[\d.]+/g, "-$&");

      let filled = false;
      let turnedAt = Number.NEGATIVE_INFINITY;
      let timer = 0;
      let hovered = false;
      let focused = false;

      const placeOf = (event: PointerEvent): Place => {
        if (from === "center") return middle;
        if (from === "bottom") return { x: 0.5, y: 1 };
        if (from === "start")
          return { x: getComputedStyle(parent).direction === "rtl" ? 1 : 0, y: 0.5 };
        const box = parent.getBoundingClientRect();
        const share = (at: number, start: number, size: number) =>
          within((at - start) / size, 0, 1, 0.5);
        return {
          x: share(event.clientX, box.left, box.width),
          y: share(event.clientY, box.top, box.height),
        };
      };

      const turn = (next: boolean, place: Place) => {
        if (next === filled) return;
        const now = performance.now();
        const ends = shapeAt(place, shape, parent.offsetWidth, parent.offsetHeight);
        // At rest or full it takes up the new place unseen. On its way it turns round where it is.
        if (now - turnedAt >= time * 1000) {
          front.style.transition = "none";
          front.style.clipPath = next ? ends.shut : ends.open;
          // Asking for its box makes the browser take the place up before the transition is back.
          front.getBoundingClientRect();
          front.style.transition = "";
        }
        front.style.clipPath = next ? ends.open : ends.shut;
        filled = next;
        turnedAt = now;
        // The words change over while the front passes the middle of them. The colour of a Button takes
        // 150 ms by itself, so it starts that much sooner.
        clearTimeout(timer);
        timer = window.setTimeout(
          () => parent.toggleAttribute("data-filled", next),
          Math.max(0, time * 360 - 75),
        );
      };

      // A move counts as coming in, for a pointer that was there before the script.
      const enter = (event: PointerEvent) => {
        if (hovered || event.pointerType === "touch" || parent.matches(idle)) return;
        hovered = true;
        turn(true, placeOf(event));
      };
      const leave = (event: PointerEvent) => {
        hovered = false;
        if (!focused) turn(false, placeOf(event));
      };
      const focus = (event: FocusEvent) => {
        focused = event.target instanceof Element && event.target.matches(":focus-visible");
        if (focused) turn(true, middle);
      };
      const blur = () => {
        focused = false;
        if (!hovered) turn(false, middle);
      };

      parent.addEventListener("pointerenter", enter);
      parent.addEventListener("pointermove", enter, { passive: true });
      parent.addEventListener("pointerleave", leave);
      parent.addEventListener("focusin", focus);
      parent.addEventListener("focusout", blur);
      // A button that took the focus as it came, or before the script did.
      if (parent.matches(":focus-visible") || parent.querySelector(":focus-visible")) {
        focused = true;
        turn(true, middle);
      }
      return () => {
        clearTimeout(timer);
        parent.removeEventListener("pointerenter", enter);
        parent.removeEventListener("pointermove", enter);
        parent.removeEventListener("pointerleave", leave);
        parent.removeEventListener("focusin", focus);
        parent.removeEventListener("focusout", blur);
        parent.removeAttribute("data-hover-fill-host");
        parent.removeAttribute("data-filled");
        parent.style.removeProperty("--glowyx-hover-fill-text");
        front.style.clipPath = "";
      };
    },
    [from, shape, time, current],
  );
  useAttach(ref, attach);
  // Apart from the rest, so that another colour doesn't empty a parent that is filled. After every
  // commit, since a new attachment has just taken it off the parent.
  useEffect(() => {
    ref.current
      ?.closest<HTMLElement>("[data-hover-fill-host]")
      ?.style.setProperty("--glowyx-hover-fill-text", textColor);
  });

  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-hover-fill": "",
    "data-current": current ? "" : undefined,
    "data-from": from,
    "data-shape": shape,
    className: cn(
      "glowyx pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]",
      "forced-colors:hidden print:hidden",
      className,
    ),
    style: {
      "--glowyx-hover-fill-color": color,
      "--glowyx-hover-fill-time": seconds(time),
      ...style,
    } as CSSProperties,
    children: (
      <>
        <span data-hover-fill-front="" className="glowyx absolute inset-0" />
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-hover-fill", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    // Own props last, so the fill stays decoration and stray children cannot replace it.
    props: mergeProps<"span">(props, own),
  });
});

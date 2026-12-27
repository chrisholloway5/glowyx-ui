"use client";

import { cn } from "cn";
import { Component, type FocusEvent, forwardRef, useEffect, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { observeSize } from "../../lib/observe-size.js";

interface ScrollBoxBaseProps {
  /** Which way it scrolls. Default `"x"`. */
  axis?: "x" | "y" | "both" | undefined;
  /**
   * A selector, such as `"[aria-current]"`. The first element that fits is brought into sight when the
   * box appears. Only the box scrolls, never the page.
   */
  reveal?: string | undefined;
  /**
   * Names what is in the box, for one box that shows several things in turn, such as the files behind
   * tabs. Each is then found again where the reader left it, and a new one begins at its start.
   */
  restoreKey?: string | undefined;
}

/** What it is called, for as long as it is a stop of the Tab key: in words, or by the id of a heading. */
type ScrollBoxName =
  | { label: string; "aria-labelledby"?: string | undefined }
  | { label?: string | undefined; "aria-labelledby": string };

export type ScrollBoxProps = ScrollBoxBaseProps &
  ScrollBoxName &
  Omit<PartProps<"div">, "aria-label" | "aria-labelledby">;

const axisClasses = {
  // Sideways, a swipe or a wheel at the end would else become the browser's Back.
  x: "overflow-x-auto overscroll-x-contain",
  y: "overflow-y-auto",
  both: "overflow-auto overscroll-x-contain",
};

interface Place {
  left: number;
  top: number;
}

const isDrawn = (box: HTMLElement) => box.getClientRects().length > 0;

/** Notes where the reader is. A box that isn't drawn, as in a closed tab panel, would say at the start. */
function note(places: Map<string, Place>, key: string, box: HTMLElement) {
  if (isDrawn(box)) {
    places.set(key, { left: box.scrollLeft, top: box.scrollTop });
  }
}

interface BeforeProps {
  box: { readonly current: HTMLElement | null };
  places: { readonly current: Map<string, Place> };
  restoreKey: string | undefined;
}

/**
 * Draws nothing, and notes where the reader is just before React puts other content in the box: only a
 * class is told of that moment. The browser tells of scrolling in the next frame, which may be too late.
 */
class Before extends Component<BeforeProps> {
  override getSnapshotBeforeUpdate({ restoreKey }: BeforeProps): null {
    const { box, places, restoreKey: next } = this.props;
    if (box.current && restoreKey !== undefined && restoreKey !== next) {
      note(places.current, restoreKey, box.current);
    }
    return null;
  }
  // React asks for this beside the other.
  override componentDidUpdate(): void {}
  override render(): null {
    return null;
  }
}

/** At once, also where the box scrolls smoothly. Not every environment can scroll (jsdom, for one). */
function scrollBoxTo(box: HTMLElement, place: Place) {
  if (typeof box.scrollTo === "function") box.scrollTo({ ...place, behavior: "instant" });
}

/** Brings an element to the middle of the box, unless all of it is in sight already. */
function bringIntoSight(box: HTMLElement, element: Element) {
  const outer = box.getBoundingClientRect();
  const inner = element.getBoundingClientRect();
  // A dialog that opens is scaled, and the box in it with it. Scrolling counts in unscaled px.
  const scale = outer.width / box.offsetWidth || 1;
  const left = (inner.left - outer.left) / scale - box.clientLeft;
  const top = (inner.top - outer.top) / scale - box.clientTop;
  const width = inner.width / scale;
  const height = inner.height / scale;
  // One that is larger than the box shows its start.
  const move = (at: number, size: number, room: number) =>
    at >= 0 && at + size <= room ? 0 : at - Math.max(0, (room - size) / 2);
  const startsAtEnd = width > box.clientWidth && getComputedStyle(box).direction === "rtl";
  scrollBoxTo(box, {
    left:
      box.scrollLeft +
      (startsAtEnd ? left + width - box.clientWidth : move(left, width, box.clientWidth)),
    top: box.scrollTop + move(top, height, box.clientHeight),
  });
}

/**
 * Has useScrollState look again when text deep in the box changes. That watches the sizes of the box and
 * of its children, and neither changes when a line of code in a `pre` gets longer.
 */
function watchText(box: HTMLElement) {
  const size = () => `${box.scrollWidth} ${box.scrollHeight}`;
  let known = size();
  let frame = 0;
  const texts = new MutationObserver(() => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      const now = size();
      if (now === known) return;
      known = now;
      box.dispatchEvent(new Event("scroll"));
    });
  });
  texts.observe(box, { subtree: true, childList: true, characterData: true });
  return () => {
    texts.disconnect();
    cancelAnimationFrame(frame);
  };
}

/**
 * A box for what may be wider or higher than its place, such as code. While something is hidden it can
 * be reached by Tab and scrolled by the arrow keys; while all of it fits it is a plain `div`.
 *
 * It says how it stands in `data-overflows`, and with it `data-start` and `data-end` at either end.
 */
export const ScrollBox = forwardRef<HTMLElement, ScrollBoxProps>(function ScrollBox(
  { axis = "x", label, "aria-labelledby": labelledBy, reveal, restoreKey, role, ...props },
  ref,
) {
  const box = useRef<HTMLElement>(null);
  const x = useScrollState({ target: box, axis: "x" });
  const y = useScrollState({ target: box, axis: "y" });
  const scrolled = axis === "x" ? [x] : axis === "y" ? [y] : [x, y];
  const overflows = scrolled.some(({ overflowing }) => overflowing);

  // What fits again while it has the focus stays a stop until the focus leaves: an element that can't
  // be focused any more loses it to the page.
  const [focused, setFocused] = useState(false);
  const isStop = overflows || focused;

  const places = useRef(new Map<string, Place>());
  // Read at the start only: later on, the reader has scrolled.
  const first = useRef(reveal);

  useIsomorphicLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const place = restoreKey === undefined ? undefined : places.current.get(restoreKey);
    const put = () => {
      if (place) return scrollBoxTo(element, place);
      // Other content than before still stands where that was left.
      if (element.scrollLeft || element.scrollTop) scrollBoxTo(element, { left: 0, top: 0 });
      const target = first.current && element.querySelector(first.current);
      if (target) bringIntoSight(element, target);
    };
    put();
    if (restoreKey === undefined) return;
    // Noted while it scrolls as well: when the key changes, the box may be hidden already.
    const onScroll = () => note(places.current, restoreKey, element);
    element.addEventListener("scroll", onScroll, { passive: true });
    // One that isn't drawn can't be scrolled, and once it is, the browser puts it where the content before was left.
    const stop = isDrawn(element)
      ? undefined
      : observeSize(element, () => {
          if (!isDrawn(element)) return;
          stop?.();
          // Safari does nothing for a scroll to the start here, unless it comes from another place than it was put to.
          scrollBoxTo(element, { left: 1, top: 1 });
          put();
        });
    return () => {
      stop?.();
      element.removeEventListener("scroll", onScroll);
    };
  }, [restoreKey]);

  useEffect(() => (box.current ? watchText(box.current) : undefined), []);

  const element = usePart(
    "div",
    "scroll-box",
    cn(
      // Holds hidden text, which would otherwise escape the box and make the page longer.
      "relative min-w-0 max-w-full [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin]",
      axisClasses[axis],
      // An outline and not a ring: a ring inside the edge lies below what the box holds.
      "outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:-outline-offset-[3px]",
      // On paper nothing scrolls. What was cut off runs over the page's end, and code breaks its lines.
      "print:max-h-none print:overflow-visible print:[&:is(pre)]:whitespace-pre-wrap print:[&_pre]:whitespace-pre-wrap print:[&_pre]:wrap-anywhere",
    ),
    props as PartProps<"div">,
    useMergedRefs<HTMLElement>(box, ref),
    {
      ...(isStop && { tabIndex: 0 }),
      role: role ?? (isStop ? "group" : undefined),
      // A name without a role isn't allowed on a div.
      ...((isStop || role) && { "aria-label": label, "aria-labelledby": labelledBy }),
      ...(overflows && {
        "data-overflows": axis,
        "data-start": scrolled.every(({ atStart }) => atStart) ? "" : undefined,
        "data-end": scrolled.every(({ atEnd }) => atEnd) ? "" : undefined,
      }),
      onFocus: (event: FocusEvent) => {
        if (event.target === event.currentTarget) setFocused(true);
      },
      onBlur: (event: FocusEvent) => {
        if (event.target === event.currentTarget) setFocused(false);
      },
    },
  );
  return (
    <>
      <Before box={box} places={places} restoreKey={restoreKey} />
      {element}
    </>
  );
});

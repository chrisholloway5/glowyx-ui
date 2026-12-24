"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type AnimationEvent,
  Children,
  type CSSProperties,
  cloneElement,
  type FocusEvent,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useReveal } from "../../hooks/use-reveal.js";
import { seconds } from "../../lib/effect-numbers.js";
import { cobalt } from "../../lib/glow.js";

const ORDER = "--glowyx-animated-list-order";
const LATE = "data-animated-list-late";
const ENTERED = "data-animated-list-entered";
const ENTER = "glowyx-animated-list-enter";

/** The last item of a list of any length starts within this many staggers. */
const maxOrder = 8;

const light =
  "filter:drop-shadow(0 .25rem 1rem color-mix(in oklab,var(--glowyx-animated-list-color) 45%,transparent))";

// Every rule that hides or moves an item is inside the first @media: on paper, and for people who ask
// for less motion, there is only the list. An item added later doesn't wait for the list's own delay.
const styles = [
  `@keyframes glowyx-animated-list-enter{from{opacity:.003;transform:translateY(.75rem);${light}}40%{opacity:1;${light}}}`,
  "@media screen and (prefers-reduced-motion: no-preference){",
  "[data-glowyx-animated-list] [data-animated-list-item]{animation:glowyx-animated-list-enter ",
  "var(--glowyx-animated-list-duration) cubic-bezier(.2,.7,.2,1) ",
  "calc(var(--glowyx-animated-list-delay) + var(--glowyx-animated-list-hold, 0s) + ",
  "var(--glowyx-animated-list-order) * var(--glowyx-animated-list-stagger)) backwards}",
  "[data-glowyx-animated-list] [data-animated-list-item][data-animated-list-late]",
  "{animation-delay:calc(var(--glowyx-animated-list-order) * var(--glowyx-animated-list-stagger))}",
  "[data-glowyx-animated-list][data-reveal=playing]{--glowyx-animated-list-hold:.15s}",
  "[data-glowyx-animated-list] [data-animated-list-item][data-animated-list-entered],",
  "[data-glowyx-animated-list][data-reveal=armed] [data-animated-list-item]{animation:none}",
  "[data-glowyx-animated-list][data-reveal=armed] [data-animated-list-item]:not([data-animated-list-entered])",
  "{opacity:0}}",
  "@media (forced-colors: active){",
  "[data-glowyx-animated-list]{--glowyx-animated-list-color:transparent!important}}",
].join("");

type ItemProps = { style?: CSSProperties | undefined; children?: ReactNode };

/** When the item at `index` starts, in staggers: 0, 1, 1.875, 2.641… and never past `maxOrder`. */
function orderOf(index: number): string {
  return String(Number((maxOrder * (1 - (1 - 1 / maxOrder) ** index)).toFixed(3)));
}

/** Marks each item, looking inside fragments. Text and other loose nodes pass through. */
function markItems(children: ReactNode, counter: { index: number }): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    const element = child as ReactElement<ItemProps>;
    if (element.type === Fragment) {
      return cloneElement(element, undefined, markItems(element.props.children, counter));
    }
    return cloneElement(element, {
      "data-animated-list-item": "",
      style: { [ORDER]: orderOf(counter.index++), ...element.props.style },
    } as Partial<ItemProps>);
  });
}

// The server has no layout, and React 18 warns about useLayoutEffect there.
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

interface Place {
  left: number;
  top: number;
  /** The order the item entered with. React writes a new one when another is put above it. */
  order: string;
}

function itemsOf(list: HTMLElement): HTMLElement[] {
  return (Array.from(list.children) as HTMLElement[]).filter((child) =>
    child.hasAttribute("data-animated-list-item"),
  );
}

/** These items have arrived: nothing may play them again. */
function finish(items: HTMLElement[]): void {
  for (const el of items) el.setAttribute(ENTERED, "");
}

const isEntering = (animation: Animation) => (animation as CSSAnimation).animationName === ENTER;

/** Where the visible part begins: under the top of everything scrolled that is the list or holds it. */
function visibleTop(list: HTMLElement): number {
  let top = 0;
  for (let el: Element | null = list; el; el = el.parentElement) {
    if (el.scrollTop) top = Math.max(top, el.getBoundingClientRect().top + el.clientTop);
  }
  return top;
}

/** Slides the items that are not where they were, unless the browser holds the rows in place itself. */
function makeRoom(
  list: HTMLElement,
  items: HTMLElement[],
  old: Map<HTMLElement, Place>,
  now: Map<HTMLElement, Place>,
): void {
  // Read after the items' offsets: by then the browser has adjusted the scroll.
  const origin = list.getBoundingClientRect().top + list.clientTop - list.scrollTop;
  const edge = visibleTop(list);
  // When the first difference is above what people are reading, scroll anchoring keeps the rows on
  // screen where they are. A slide would shake them.
  const before = [...old.keys()];
  const first = items.findIndex((el, i) => el !== before[i]);
  const above = items[(first < 0 ? items.length : first) - 1];
  if (above ? origin + above.offsetTop + above.offsetHeight <= edge : origin < edge) return;

  // Every size is read before the first animation starts: a start makes the next one measure anew.
  const moves: { el: HTMLElement; x: number; y: number }[] = [];
  for (const [el, to] of now) {
    const from = old.get(el);
    if (!from || (from.top === to.top && from.left === to.left)) continue;
    const height = el.offsetHeight;
    const seen = (top: number) => origin + top < window.innerHeight && origin + top + height > edge;
    if (seen(from.top) || seen(to.top)) {
      moves.push({ el, x: from.left - to.left, y: from.top - to.top });
    }
  }
  for (const { el, x, y } of moves) {
    // "add", so that a second insertion carries on from wherever the first one has got to.
    el.animate?.([{ translate: `${x}px ${y}px` }, { translate: "0px 0px" }], {
      duration: 450,
      easing: "cubic-bezier(.2,.7,.2,1)",
      composite: "add",
    });
  }
}

/** Safari drops the role from a list without markers. Any other element says itself what it is. */
function isList(render: AnimatedListProps["render"]): boolean {
  const type = isValidElement(render) ? render.type : render ? undefined : "ul";
  return type === "ul" || type === "ol";
}

export interface AnimatedListOwnProps {
  /** The items: an `<li>` each, or a component that passes `style` and its other props to one. Give them keys. */
  children?: ReactNode | undefined;
  /** The light each item arrives in. It shows round items that have a background, such as cards. Default: the theme's cobalt glow. */
  color?: string | undefined;
  /** Seconds each item takes to settle. Default `0.7`. */
  duration?: number | undefined;
  /**
   * Seconds between the first item and the second. The gaps shrink down the list, so the last item
   * starts within eight of them. Default `0.08`.
   */
  stagger?: number | undefined;
  /** Seconds to wait before the first item. Items added later don't wait. Default `0`. */
  delay?: number | undefined;
  /** Play again each time the list comes back into view. Default `false`: once. */
  replay?: boolean | undefined;
}

export type AnimatedListProps = Omit<useRender.ComponentProps<"ul">, "ref" | "children"> &
  AnimatedListOwnProps;

/**
 * A list whose items arrive one by one, each lit from behind. Items added later arrive the same way,
 * and the others move over to make room. The items are your own `<li>`s: give them keys.
 */
export const AnimatedList = forwardRef<HTMLElement, AnimatedListProps>(function AnimatedList(
  {
    children,
    color = cobalt,
    duration = 0.7,
    stagger = 0.08,
    delay = 0,
    replay = false,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  /** The element of the last commit, to know when `render` has brought another. */
  const root = useRef<HTMLElement | null>(null);
  /** Where each item was after the last commit, in their order. */
  const places = useRef<Map<HTMLElement, Place> | null>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const reducedMotion = useReducedMotion();
  const [state] = useReveal(ref, { replay });
  const held = state === "armed";

  // Before the effect below, which reads the marks.
  useBrowserLayoutEffect(() => {
    if (!ref.current) return;
    const items = itemsOf(ref.current);
    if (state === "done") finish(items);
    // Held is a new beginning.
    if (state === "armed") {
      for (const el of items) {
        el.removeAttribute(LATE);
        el.removeAttribute(ENTERED);
      }
    }
  }, [state]);

  // After every commit, before paint: what was added, and what moved to make room for it.
  useBrowserLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    const items = itemsOf(list);
    // Another `render` makes new copies of items that were here already.
    if (root.current !== null && root.current !== list) {
      places.current = null;
      if (!held) finish(items);
    }
    root.current = list;

    const old = places.current;
    let added = 0;
    const orders = items.map((el, i) => {
      if (held) return orderOf(i);
      if (!old) return el.style.getPropertyValue(ORDER);
      const from = old.get(el);
      if (from) return from.order;
      el.setAttribute(LATE, "");
      return orderOf(added++);
    });
    items.forEach((el, i) => {
      el.style.setProperty(ORDER, orders[i] as string);
    });

    // The same items in the same order: nothing has moved, and no layout is read.
    const before = old && [...old.keys()];
    if (old && before?.length === items.length && items.every((el, i) => el === before[i])) {
      items.forEach((el, i) => {
        (old.get(el) as Place).order = orders[i] as string;
      });
      return;
    }

    const now = new Map<HTMLElement, Place>();
    items.forEach((el, i) => {
      now.set(el, { left: el.offsetLeft, top: el.offsetTop, order: orders[i] as string });
      if (!old?.has(el)) observer.current?.observe(el);
    });
    for (const el of before ?? []) if (!now.has(el)) observer.current?.unobserve(el);
    places.current = now;
    if (old && !held && !reducedMotion) makeRoom(list, items, old, now);
  });

  const attach = useCallback((list: HTMLElement) => {
    // Items that ended before hydration can't tell us so. A held list has no animations to ask about.
    if (list.getAttribute("data-reveal") !== "armed") {
      finish(
        itemsOf(list).filter((el) => el.getAnimations && !el.getAnimations().some(isEntering)),
      );
    }
    if (typeof ResizeObserver === "undefined") return undefined;
    // A resize, or an item that grows, moves the others: note it, so that they don't slide from there.
    const sizes = new ResizeObserver(() => {
      for (const [el, place] of places.current ?? []) {
        place.left = el.offsetLeft;
        place.top = el.offsetTop;
      }
    });
    // The items too: a list of a fixed height keeps its size when one of them grows.
    for (const el of [list, ...itemsOf(list)]) sizes.observe(el);
    observer.current = sizes;
    return () => {
      sizes.disconnect();
      observer.current = null;
    };
  }, []);
  useAttach(ref, attach);

  const own: Record<string, unknown> = {
    "data-glowyx-animated-list": "",
    "data-reveal": state === "auto" ? undefined : state,
    // relative makes the list what its items' offsets are measured from. Without it, something above
    // the list that changes height would make every item slide.
    className: cn("glowyx relative", className),
    style: {
      "--glowyx-animated-list-color": color,
      "--glowyx-animated-list-duration": seconds(duration),
      "--glowyx-animated-list-stagger": seconds(stagger),
      "--glowyx-animated-list-delay": seconds(delay),
      ...style,
    } as CSSProperties,
    children: (
      <>
        {/* First, so that last: on an item finds the last one. */}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-animated-list", precedence: "default" }}>{styles}</style>
        {markItems(children, { index: 0 })}
      </>
    ),
    onAnimationEnd: (event: AnimationEvent<HTMLElement>) => {
      const target = event.target as HTMLElement;
      if (event.animationName === ENTER && target.parentElement === event.currentTarget) {
        finish([target]);
      }
    },
    // Whoever tabs into an item must see at once where they are.
    onFocus: (event: FocusEvent<HTMLElement>) => {
      finish(itemsOf(event.currentTarget).filter((el) => el.contains(event.target)));
    },
  };
  // Left out, not undefined: own props come last, and a caller's own role stays.
  if (props.role === undefined && isList(render)) own.role = "list";

  return useRender({
    defaultTagName: "ul",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"ul">(props, own),
  });
});

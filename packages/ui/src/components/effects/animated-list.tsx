"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type AnimationEvent,
  Children,
  Component,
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
import { useRender } from "../../hooks/use-render.js";
import { useReveal } from "../../hooks/use-reveal.js";
import { seconds } from "../../lib/effect-numbers.js";
import { cobalt } from "../../lib/glow.js";
import { unwrapElement } from "../../lib/unwrap-element.js";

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

/** Where an item is in the window, without what animations do to it. */
interface Place {
  left: number;
  top: number;
  height: number;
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

/** Everything scrolled that is the list or holds it. */
function scrolledAround(list: HTMLElement): Element[] {
  const scrolled: Element[] = [];
  for (let el: Element | null = list; el; el = el.parentElement) {
    if (el.scrollTop) scrolled.push(el);
  }
  return scrolled;
}

/** Tells of a place in the window whether it can be seen: under the top of everything that is scrolled. */
function viewIn(scrolled: Element[]): (place: Pick<Place, "top" | "height">) => boolean {
  const edge = Math.max(0, ...scrolled.map((el) => el.getBoundingClientRect().top + el.clientTop));
  return ({ top, height }) => top < window.innerHeight && top + height > edge;
}

function placesOf(list: HTMLElement): Map<HTMLElement, Place> {
  const sizes = itemsOf(list).map(
    (el) => [el, el.offsetTop, el.offsetLeft, el.offsetHeight] as const,
  );
  // Read after the items' offsets: by then the browser has adjusted the scroll.
  const origin = list.getBoundingClientRect().top + list.clientTop - list.scrollTop;
  return new Map(
    sizes.map(([el, top, left, height]) => [el, { left, top: origin + top, height }] as const),
  );
}

/** Items that have been laid out at the end of their way. */
const still = new WeakSet<HTMLElement>();

/**
 * Lays out the items in view that are on their way. When a row above the window comes or goes, the
 * browser scrolls by as much, and people go on reading in the same place. But it doesn't if the first
 * thing in view has moved since its last layout: it takes that for a move of the page's own.
 */
function settle(list: HTMLElement): void {
  const scrolled = scrolledAround(list);
  // Where nothing is scrolled, the browser has nothing to hold.
  if (scrolled.length === 0) return;
  const seen = viewIn(scrolled);
  const moving = itemsOf(list).filter((el) => !still.has(el) && seen(el.getBoundingClientRect()));
  const own = moving.map((el) => el.style.columnFill);
  // Any change asks for a layout. This one means nothing to an item without columns, and no child
  // inherits it.
  for (const el of moving) el.style.columnFill = "auto";
  list.getBoundingClientRect();
  for (const el of moving) {
    const { transform, translate } = getComputedStyle(el);
    if (transform === "none" && translate === "none") still.add(el);
  }
  moving.forEach((el, i) => {
    el.style.columnFill = own[i] as string;
  });
}

interface BeforeProps {
  list: { readonly current: HTMLElement | null };
  places: { current: Map<HTMLElement, Place> | null };
  known: { readonly current: Map<HTMLElement, string> | null };
  /** Never drawn. They are new whenever the items are, so React Compiler can't keep an old element. */
  children: ReactNode;
}

/**
 * Draws nothing, and notes where the items are just before React changes the page: only a class is
 * told of that moment. Afterwards the browser may have scrolled, to keep in place what people read.
 */
class Before extends Component<BeforeProps> {
  override getSnapshotBeforeUpdate(): null {
    const { list, places } = this.props;
    // Without a box, as in a closed tab panel, there is nowhere to slide from.
    places.current = list.current?.getClientRects().length ? placesOf(list.current) : null;
    if (places.current && list.current) settle(list.current);
    return null;
  }
  // Gives the items their orders back: React has written new ones, which move those that are arriving.
  // The items' own effects come next, and one that measures something has the browser lay out the page.
  override componentDidUpdate(): void {
    this.props.known.current?.forEach((order, el) => {
      el.style.setProperty(ORDER, order);
    });
  }
  override render(): null {
    return null;
  }
}

/** Slides the items that are now somewhere else on screen. */
function makeRoom(list: HTMLElement, old: Map<HTMLElement, Place>): void {
  // Every size is read before the first animation starts: a start makes the next one measure anew.
  const now = placesOf(list);
  const seen = viewIn(scrolledAround(list));
  for (const [el, to] of now) {
    const from = old.get(el);
    if (!from || !(seen(from) || seen(to))) continue;
    const x = from.left - to.left;
    const y = from.top - to.top;
    // Offsets are whole pixels, so up to one may be rounding.
    if (Math.abs(x) <= 1 && Math.abs(y) <= 1) continue;
    still.delete(el);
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
  const element = unwrapElement(render);
  const type = isValidElement(element) ? element.type : element ? undefined : "ul";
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

export type AnimatedListProps = Omit<UseRenderComponentProps<"ul">, "ref" | "children"> &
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
  /**
   * The items of the last commit, in their order, each with the order it entered with. React writes a
   * new one when another is put above it.
   */
  const known = useRef<Map<HTMLElement, string> | null>(null);
  const places = useRef<Map<HTMLElement, Place> | null>(null);
  const reducedMotion = useReducedMotion();
  const [state] = useReveal(ref, { replay });
  const held = state === "armed";

  // Before the effect below, which reads the marks.
  useBrowserLayoutEffect(() => {
    if (!ref.current) return;
    const items = itemsOf(ref.current);
    for (const el of items) still.delete(el);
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
      known.current = null;
      if (!held) finish(items);
    }
    root.current = list;
    // Their animation is off, so none of them will end. They must not play when it comes back on.
    if (reducedMotion && !held) finish(items);

    const old = known.current;
    let added = 0;
    const orders = items.map((el, i) => {
      if (held) return orderOf(i);
      if (!old) return el.style.getPropertyValue(ORDER);
      const order = old.get(el);
      if (order !== undefined) return order;
      el.setAttribute(LATE, "");
      return orderOf(added++);
    });
    items.forEach((el, i) => {
      el.style.setProperty(ORDER, orders[i] as string);
    });
    known.current = new Map(items.map((el, i) => [el, orders[i] as string]));

    const from = places.current;
    places.current = null;
    if (!old || !from || held || reducedMotion) return;
    // The same items in the same order: what moved did so because one of them grew.
    const before = [...old.keys()];
    if (before.length === items.length && items.every((el, i) => el === before[i])) return;
    makeRoom(list, from);
  });

  const attach = useCallback((list: HTMLElement) => {
    // Items that ended before hydration can't tell us so. A held list has no animations to ask about.
    if (list.getAttribute("data-reveal") !== "armed") {
      finish(
        itemsOf(list).filter((el) => el.getAnimations && !el.getAnimations().some(isEntering)),
      );
    }
    return undefined;
  }, []);
  useAttach(ref, attach);

  const own: Record<string, unknown> = {
    "data-glowyx-animated-list": "",
    "data-reveal": state === "auto" ? undefined : state,
    // relative makes the list what its items' offsets are measured from.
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
        <Before list={ref} places={places} known={known}>
          {children}
        </Before>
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

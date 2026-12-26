"use client";

import { cn } from "cn";
import {
  Children,
  Component,
  cloneElement,
  createContext,
  type FocusEvent,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useLayoutMotion } from "../../hooks/use-layout-motion.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { safeSeconds } from "../../lib/effect-numbers.js";
import { isFocusable, tabbableIn } from "../../lib/tabbable.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";

/** More items than this change at once: that many moving things show nobody what went where. */
const MOST = 200;
/** That of useLayoutMotion, so that what comes, goes and glides is one move. */
const EASE = "cubic-bezier(0.3333, 1, 0.6667, 1)";
const ITEM = "data-smooth-list-item";
const LEAVING = "data-leaving";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

function warnAboutTwins(name: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (warned.has(name)) return;
  warned.add(name);
  console.warn(
    `Glowyx UI: two items of a SmoothList have the value "${name}". Give each one its own, or they are taken for one another when they move.`,
  );
}

interface Entry {
  name: string;
  element: ReactElement;
}

/** The items, looking inside fragments, each by its value or else by its key. */
function entriesIn(children: ReactNode, found: Map<string, Entry> = new Map()): Map<string, Entry> {
  Children.forEach(children, (child) => {
    if (!isValidElement<{ value?: unknown; children?: ReactNode }>(child)) return;
    if (child.type === Fragment) {
      entriesIn(child.props.children, found);
      return;
    }
    // A component round an item may have a value that is something else, such as a price.
    const value = typeOf(child) === SmoothListItem ? child.props.value : undefined;
    const own = String(value ?? child.key ?? found.size);
    let name = own;
    for (let i = 2; found.has(name); i++) name = `${own} ${i}`;
    if (name !== own) warnAboutTwins(own);
    // By its name and not by the caller's key, which may be its place: it would be a new one after each move.
    found.set(name, { name, element: cloneElement(child, { key: name }) });
  });
  return found;
}

/** What is drawn: the caller's items, and after them those that are on their way out. */
interface Shown {
  children: ReactNode;
  items: Map<string, Entry>;
  leaving: Map<string, Entry>;
  /** Whether this change is one to watch, or is simply there. */
  moves: boolean;
}

const ItemContext = createContext({ name: "", leaving: false });

/** Tells one item its name, and whether it leaves. */
function Slot({
  name,
  leaving,
  children,
}: {
  name: string;
  leaving: boolean;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ name, leaving }), [name, leaving]);
  return <ItemContext.Provider value={value}>{children}</ItemContext.Provider>;
}

interface BeforeProps {
  shown: Shown;
  look: (shown: Shown) => void;
}

/** Draws nothing, and looks at the list right before React changes the page: only a class is told of that moment. */
class Before extends Component<BeforeProps> {
  override getSnapshotBeforeUpdate(): null {
    this.props.look(this.props.shown);
    return null;
  }
  // React asks for it beside the one above.
  override componentDidUpdate(): void {}
  override render(): null {
    return null;
  }
}

type Place = readonly [x: number, y: number, width: number, height: number];

/** Where the layout puts an item, whatever moves it at present. */
const placeOf = (item: HTMLElement): Place => [
  item.offsetLeft,
  item.offsetTop,
  item.offsetWidth,
  item.offsetHeight,
];

/** What was there right before a change. */
interface Past {
  /** The names, to know whether anything has come, gone or changed places. */
  names: string;
  items: HTMLElement[];
  /** The places of the items, for a change that is one to watch. */
  places: Map<HTMLElement, Place> | null;
  left: Set<HTMLElement>;
  /** The item with the focus, at which of its stops that was, and the element itself. */
  focus: { item: HTMLElement; at: number; active: Element } | null;
}

const itemsOf = (list: HTMLElement) =>
  ([...list.children] as HTMLElement[]).filter((child) => child.hasAttribute(ITEM));

const namesOf = (items: HTMLElement[]) =>
  JSON.stringify(
    items.filter((el) => !el.hasAttribute(LEAVING)).map((el) => el.getAttribute(ITEM)),
  );

/** Holds the items that leave where they are seen, out of the way of the others. */
function hold(list: HTMLElement, items: HTMLElement[]): void {
  const outer = list.getBoundingClientRect();
  // In a preview that is drawn smaller, a pixel on the screen is more than one of its own.
  const scale = (list.offsetWidth && outer.width / list.offsetWidth) || 1;
  // All are read before the first is written, or the browser would lay out the page for each.
  const boxes = items.map((item) => {
    const { left, top, width, height } = item.getBoundingClientRect();
    return {
      x: (left - outer.left) / scale - list.clientLeft + list.scrollLeft,
      y: (top - outer.top) / scale - list.clientTop + list.scrollTop,
      width: width / scale,
      height: height / scale,
    };
  });
  items.forEach((item, i) => {
    for (const [side, value] of Object.entries(boxes[i] ?? {})) {
      item.style.setProperty(`--glowyx-smooth-list-${side}`, `${value}px`);
    }
  });
}

/**
 * Where the focus can be in an item, which may be a button itself. Without the stops that an open menu
 * puts round its button for as long as it is open.
 */
const stopsOf = (item: HTMLElement) =>
  [...(isFocusable(item) ? [item] : []), ...tabbableIn(item)].filter(
    (stop) => !stop.hasAttribute("data-base-ui-focus-guard"),
  );

/** What had the focus last of an item, also in a menu that it opened somewhere else in the page. */
const reached = new WeakMap<Element, Element>();

/** The item with the focus, if one has it. */
function focusIn(items: HTMLElement[]): Past["focus"] {
  const active = items[0]?.ownerDocument.activeElement;
  const item = active && items.find((el) => el.contains(active) || reached.get(el) === active);
  if (!item) return null;
  const isInside = item.contains(active);
  const at = stopsOf(item).findIndex((el) =>
    isInside ? el === active : el.getAttribute("aria-expanded") === "true",
  );
  return { item, at, active };
}

/**
 * Gives the focus of an item that has gone to the next one, at the same stop, or to the list. `true` while
 * it is still in a menu of that item, which has to close first.
 */
function handOn(list: HTMLElement, { items, focus }: Past): boolean {
  if (!focus || (focus.item.isConnected && !focus.item.hasAttribute(LEAVING))) return false;
  const { activeElement, body } = list.ownerDocument;
  // The page may have moved it already.
  if (activeElement && activeElement !== body && !focus.item.contains(activeElement)) {
    return activeElement === focus.active;
  }
  const at = items.indexOf(focus.item);
  const near = [...items.slice(at + 1), ...items.slice(0, at).reverse()].find(
    (el) => el.isConnected && !el.hasAttribute(LEAVING),
  );
  const stops = near ? stopsOf(near) : [];
  const next = stops[focus.at] ?? stops[0] ?? list;
  if (next === list && !list.hasAttribute("tabindex")) list.tabIndex = -1;
  next.focus();
  return false;
}

/** Safari drops the role from a list without markers. Any other element says itself what it is. */
function isList(render: SmoothListProps["render"]): boolean {
  const element = unwrapElement(render);
  const type = isValidElement(element) ? element.type : element ? undefined : "ul";
  return type === "ul" || type === "ol";
}

export interface SmoothListOwnProps {
  /** `SmoothListItem`s, or components of yours that draw one each. Their order and number are yours. */
  children?: ReactNode | undefined;
  /** How items come and go: they fade, or they also grow from 96 % and shrink back to it. Default `"fade"`. */
  variant?: "fade" | "zoom" | undefined;
  /** Seconds that a change takes. Default `0.3`. */
  duration?: number | undefined;
  /** Whether items that change their width or their height glide to the new size as well. Default `false`. */
  size?: boolean | undefined;
  /** `false` shows a change at once, for the first load. Default `true`. */
  animate?: boolean | undefined;
  /** What stands in the list when it has no items. It comes once the last of them has faded. */
  empty?: ReactNode | undefined;
  /** Called when all is at rest after a change. */
  onSettled?: (() => void) | undefined;
}

export type SmoothListProps = SmoothListOwnProps & Omit<PartProps<"ul">, keyof SmoothListOwnProps>;

/**
 * A list or a grid whose items glide to their new places when it is sorted or filtered. Change the array
 * and render: the page has the new order at once, and only the picture takes its time.
 */
export const SmoothList = forwardRef<HTMLElement, SmoothListProps>(function SmoothList(
  {
    children,
    variant = "fade",
    duration: seconds = 0.3,
    size = false,
    animate = true,
    empty,
    onSettled,
    ...props
  },
  ref,
) {
  const root = useRef<HTMLElement>(null);
  const duration = safeSeconds(seconds) * 1000;
  const still = useReducedMotion() || !animate || duration === 0;

  const [last, setLast] = useState<Shown>(() => ({
    children,
    items: entriesIn(children),
    leaving: new Map(),
    moves: false,
  }));
  let shown = last;
  // While rendering, not in an effect: an item that leaves would be gone for a moment.
  if (last.children !== children) {
    const items = entriesIn(children);
    const moves = !still && Math.max(items.size, last.items.size) <= MOST;
    const leaving = moves
      ? [...last.leaving, ...last.items].filter(([name]) => !items.has(name))
      : [];
    shown = { children, items, leaving: new Map(leaving), moves };
    setLast(shown);
  }

  const past = useRef<Past | null>(null);
  /** The fades that run, or that hold an item which has gone. */
  const fades = useRef(new Map<HTMLElement, Animation>());
  /** How far each item goes in the present change. */
  const ways = useRef(new Map<HTMLElement, number>());
  const clock = useRef<Animation | null>(null);

  const measure = useLayoutMotion(root as RefObject<HTMLElement>, {
    selector: `:scope>[${ITEM}]`,
    duration,
    size,
    // Asked after a change, of each item. One that the change leaves where it was goes on with its glide.
    skip: (element) => {
      const item = element as HTMLElement;
      const was = past.current?.places?.get(item);
      if (!was || item.hasAttribute(LEAVING)) return true;
      const now = placeOf(item);
      if (now.every((side, i) => side === was[i])) return true;
      const top = (root.current as HTMLElement).getBoundingClientRect().top;
      const near = ([, y, , height]: Place) =>
        top + y < window.innerHeight * 1.5 && top + y + height > window.innerHeight * -0.5;
      if (!near(was) && !near(now)) return true;
      ways.current.set(item, Math.hypot(now[0] - was[0], now[1] - was[1]));
      return false;
    },
  });

  const look = useStableCallback((next: Shown) => {
    const list = root.current;
    if (!list) return;
    const items = itemsOf(list);
    const moves =
      next.moves && typeof list.animate === "function" && list.getClientRects().length > 0;
    ways.current.clear();
    past.current = {
      names: namesOf(items),
      items,
      places: moves ? new Map(items.map((item) => [item, placeOf(item)])) : null,
      left: new Set(items.filter((item) => item.hasAttribute(LEAVING))),
      focus: focusIn(items),
    };
    if (!moves) return;
    measure();
    const room = list.offsetHeight;
    const going = items.filter(
      (item) => next.leaving.has(item.getAttribute(ITEM) ?? "") && !item.hasAttribute(LEAVING),
    );
    hold(list, going);
    // The room of the last ones stays until they have faded.
    if (going.length > 0) list.style.setProperty("--glowyx-smooth-list-room", `${room}px`);
  });

  const settled = useStableCallback(onSettled);
  /** Takes these out, or all that are on their way. */
  const drop = (names?: ReadonlySet<string>) =>
    setLast((now) => ({
      ...now,
      leaving: new Map([...now.leaving].filter(([name]) => names && !names.has(name))),
    }));

  // After every commit, and after the glides of the hook above, which has measured by now.
  useIsomorphicLayoutEffect(() => {
    const list = root.current;
    const was = past.current;
    past.current = null;
    if (!list || !was) return;
    const items = itemsOf(list);
    const changed = namesOf(items) !== was.names;
    const isOwed = handOn(list, was);
    if (!was.places) {
      for (const fade of fades.current.values()) fade.cancel();
      fades.current.clear();
      if (shown.leaving.size > 0) drop();
      if (changed) settled();
      return;
    }

    const small = variant === "zoom" ? "0.96" : "1";
    /** What each item that comes, goes or turns round begins with: that which is seen. */
    const starts = new Map<HTMLElement, { opacity: string; scale: string }>();
    for (const item of items) {
      if (!was.places.has(item)) starts.set(item, { opacity: "0", scale: small });
      else if (item.hasAttribute(LEAVING) !== was.left.has(item)) {
        const { opacity, scale } = getComputedStyle(item);
        starts.set(item, { opacity, scale: scale === "none" || !scale ? "1" : scale });
      }
    }
    if (starts.size === 0 && ways.current.size === 0) return;

    const timing = { duration, easing: EASE };
    const gone = new Map<string, Animation>();
    for (const [item, start] of starts) {
      const leaves = item.hasAttribute(LEAVING);
      const fade = item.animate(
        leaves ? [start, { opacity: "0", scale: small }] : [{ ...start, offset: 0 }],
        // Held at its end until React has taken it out.
        { ...timing, fill: leaves ? "forwards" : "none" },
      );
      fades.current.get(item)?.cancel();
      fades.current.set(item, fade);
      if (leaves) gone.set(item.getAttribute(ITEM) ?? "", fade);
      else fade.onfinish = () => fades.current.get(item) === fade && fades.current.delete(item);
    }

    // Those that go furthest pass over the others.
    const order = [...ways.current].sort(([, a], [, b]) => a - b);
    order.forEach(([item], i) => {
      item.animate([{ zIndex: i + 1 }, { zIndex: i + 1 }], { duration });
    });

    // It moves nothing, and says for all of this change at once that it is over.
    const time = list.animate([], { duration });
    clock.current = time;
    time.onfinish = () => {
      const names = new Set<string>();
      for (const [item, fade] of fades.current) {
        const name = item.getAttribute(ITEM) ?? "";
        // One that has come back meanwhile has another fade.
        if (gone.get(name) !== fade) continue;
        fades.current.delete(item);
        names.add(name);
      }
      if (isOwed) handOn(list, was);
      if (names.size > 0) drop(names);
      if (clock.current === time) settled();
    };
  });

  useEffect(
    () => () => {
      clock.current?.cancel();
      clock.current = null;
    },
    [],
  );

  const leaving = [...shown.leaving.values()];
  const isEmpty = shown.items.size === 0;
  const own: Record<string, unknown> = {
    "data-glowyx-smooth-list": "",
    "data-variant": variant,
    "data-emptying": isEmpty && leaving.length > 0 ? "" : undefined,
  };
  // Left out, not undefined: the caller's own role stays.
  if (props.role === undefined && isList(props.render)) own.role = "list";
  return usePart(
    "ul",
    "smooth-list",
    // Without the anchor, or the browser would scroll the page along with an item that is sorted away.
    "glowyx relative isolate [overflow-anchor:none] data-emptying:box-border data-emptying:min-h-(--glowyx-smooth-list-room)",
    {
      ...props,
      children: (
        <>
          <Before shown={shown} look={look} />
          {[...shown.items.values(), ...leaving].map(({ name, element }) => (
            <Slot key={name} name={name} leaving={shown.leaving.has(name)}>
              {element}
            </Slot>
          ))}
          {isEmpty && leaving.length === 0 && empty}
        </>
      ),
    },
    useMergedRefs<HTMLElement>(root, ref),
    own,
  );
});

export interface SmoothListItemOwnProps {
  /** Names it for good: an id, and never its place. Default: the `key` that it, or your component round it, has. */
  value?: string | number | undefined;
}

export type SmoothListItemProps = SmoothListItemOwnProps &
  Omit<PartProps<"li">, keyof SmoothListItemOwnProps>;

/** One that leaves lies at its old place, whatever the caller's classes and styles say of its size. */
// Physical sides: right-auto! left-(--glowyx-smooth-list-x)!. Its place was measured from the left.
const leavingClasses =
  "pointer-events-none absolute! top-(--glowyx-smooth-list-y)! right-auto! bottom-auto! left-(--glowyx-smooth-list-x)! -z-1! m-0! box-border! h-(--glowyx-smooth-list-height)! max-h-none! min-h-0! w-(--glowyx-smooth-list-width)! min-w-0! max-w-none! [grid-area:auto]!";

/** One item of a SmoothList. What is in it is yours. */
export const SmoothListItem = forwardRef<HTMLElement, SmoothListItemProps>(function SmoothListItem(
  { value, ...props },
  ref,
) {
  const { name, leaving } = useContext(ItemContext);
  return usePart(
    "li",
    "smooth-list-item",
    cn("glowyx relative", leaving && leavingClasses),
    props,
    ref,
    {
      [ITEM]: name || String(value ?? ""),
      [LEAVING]: leaving ? "" : undefined,
      // React tells of a menu's focus too, wherever that is in the page.
      onFocus: ({ currentTarget, target }: FocusEvent<HTMLElement>) =>
        reached.set(currentTarget, target),
      // A string, for React 18, which knows no such prop.
      inert: leaving ? "inert" : undefined,
    },
  );
});

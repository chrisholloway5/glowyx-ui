"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type CSSProperties,
  type FocusEvent,
  forwardRef,
  type PointerEvent,
  useEffect,
  useRef,
} from "react";
import { type PointerFrame, usePointerFollow } from "../../hooks/use-pointer-follow.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRender } from "../../hooks/use-render.js";
import { type DockLabel, fit, push, range } from "../../lib/dock-lens.js";
import { within } from "../../lib/effect-numbers.js";
import { cobalt } from "../../lib/glow.js";

// A rule that undoes one of the classes below starts with [data-glowyx-dock], so that it wins in the
// prebuilt stylesheet too. A hidden label is shrunk to a dot, because a long one at the edge would
// make the page scroll sideways. At .01, because Chromium and WebKit count a box at 0 at its full size.
const styles = [
  "[data-dock-cap]{border:inherit;background:inherit}",
  "[data-dock-item]{transform:translate3d(var(--glowyx-dock-shift,0),0,0)}",
  "[data-dock-icon]{transform-origin:50% 100%;transform:scale(var(--glowyx-dock-scale,1))}",
  "[data-dock-cap=start]{clip-path:inset(0 50% 0 0);transform:translate3d(var(--glowyx-dock-start,0),0,0)}",
  "[data-dock-cap=end]{clip-path:inset(0 0 0 50%);transform:translate3d(var(--glowyx-dock-end,0),0,0)}",
  // Centred with left and margin-left, which are physical on purpose: they mean the middle.
  "[data-dock-lamp]{left:50%;bottom:-.5rem;width:var(--glowyx-dock-icon-size,2.75rem);height:calc(var(--glowyx-dock-icon-size,2.75rem)/2);margin-left:calc(var(--glowyx-dock-icon-size,2.75rem)/-2);",
  "background:radial-gradient(50% 100% at 50% 100%,color-mix(in oklab,var(--glowyx-dock-color) 45%,transparent),transparent);",
  "opacity:var(--glowyx-dock-lamp,0);transform:scaleX(var(--glowyx-dock-scale,1))}",
  // You are here: a line, where the others have a pool of light.
  "[data-dock-item][aria-current]:not([aria-current=false]) [data-dock-lamp]{bottom:-.375rem;width:1.5rem;height:3px;",
  "margin-left:-.75rem;border-radius:2px;background:var(--glowyx-dock-color);box-shadow:0 -4px 12px 1px var(--glowyx-dock-color)}",
  "[data-dock-item][aria-current]:not([aria-current=false]) [data-dock-lamp],",
  "[data-glowyx-dock]:not([data-following]) [data-dock-item]:focus-visible [data-dock-lamp]{opacity:1}",
  "@media (hover:hover){[data-glowyx-dock]:not([data-following]) [data-dock-item]:hover [data-dock-lamp]{opacity:1}}",
  // Where there is a hover and room, the labels float beyond the icons.
  "@media screen and (hover:hover) and (min-width:640px){",
  "[data-glowyx-dock] [data-dock-item]{padding:0}",
  "[data-glowyx-dock] [data-dock-label]{position:absolute;bottom:calc(100% + 6px);left:50%;white-space:nowrap;",
  "border-radius:var(--glowyx-dock-label-radius,calc(var(--radius,1rem)*.875));background:var(--foreground,oklch(0.18 0.02 265));color:var(--background,oklch(0.99 0.003 260));",
  "padding:.25rem .625rem;font-size:.75rem;line-height:1rem;opacity:0;pointer-events:none;scale:.01;transform-origin:0 50%;",
  "transform:translate3d(calc(-50% + var(--glowyx-dock-nudge,0px)),calc((1 - var(--glowyx-dock-scale,1))*var(--glowyx-dock-icon-size,2.75rem)),0)}",
  // Only a label that people have seen fades. Without this, all of them would in a window that grows.
  "[data-glowyx-dock] [data-dock-item][data-visited] [data-dock-label]{transition:opacity .12s ease-out,scale 0s .12s}",
  "[data-glowyx-dock] [data-dock-item]:is([data-active],[data-beside]) [data-dock-label],",
  "[data-glowyx-dock]:not([data-following]) [data-dock-item]:is(:hover,:focus-visible) [data-dock-label]",
  "{opacity:1;pointer-events:auto;scale:1;transition:opacity .12s ease-out}",
  "[data-glowyx-dock][data-side=bottom] [data-dock-icon]{transform-origin:50% 0}",
  "[data-glowyx-dock][data-side=bottom] [data-dock-label]{bottom:auto;top:calc(100% + 6px);",
  "transform:translate3d(calc(-50% + var(--glowyx-dock-nudge,0px)),calc((var(--glowyx-dock-scale,1) - 1)*var(--glowyx-dock-icon-size,2.75rem)),0)}",
  "[data-glowyx-dock][data-side=bottom] [data-dock-lamp]{bottom:auto;top:-.5rem;",
  "background:radial-gradient(50% 100% at 50% 0,color-mix(in oklab,var(--glowyx-dock-color) 45%,transparent),transparent)}",
  "[data-glowyx-dock][data-side=bottom] [data-dock-item][aria-current]:not([aria-current=false]) [data-dock-lamp]",
  "{top:-.375rem;background:var(--glowyx-dock-color);box-shadow:0 4px 12px 1px var(--glowyx-dock-color)}",
  "[data-glowyx-dock] [data-dock-item][data-dismissed][data-dismissed] [data-dock-label]",
  "{opacity:0;pointer-events:none;scale:.01;transition:opacity .12s ease-out,scale 0s .12s}}",
  "@media (forced-colors:active){[data-glowyx-dock][data-side] [data-dock-lamp]{background:none}",
  "[data-glowyx-dock][data-side] [data-dock-item][aria-current]:not([aria-current=false]) [data-dock-lamp]",
  "{background:Highlight;box-shadow:none;forced-color-adjust:none}}",
  "@media (forced-colors:active) and (hover:hover) and (min-width:640px){[data-dock-label]{border:1px solid CanvasText}}",
  "@media print{[data-dock-item],[data-dock-icon],[data-dock-cap]{transform:none}[data-dock-lamp]{opacity:0}}",
].join("");

export interface DockOwnProps {
  /** Names the bar for screen readers, such as "Main" or "Tools". */
  label: string;
  /** How big the icon under the pointer gets, from 1 to 2. `1` turns growing off. Default `1.4`. */
  magnification?: number | undefined;
  /** Where the labels show and which way the icons grow. Use `"bottom"` for a dock at the top of the page. Default `"top"`. */
  side?: "top" | "bottom" | undefined;
  /** Colour of the lamps. Default: the theme's cobalt glow. */
  color?: string | undefined;
}

export type DockProps = Omit<UseRenderComponentProps<"nav">, "ref"> & DockOwnProps;

/** An item where it rests: its left edge and its middle, in px from the bar's border box. */
interface Cell {
  el: HTMLElement;
  left: number;
  width: number;
  middle: number;
  /** Half the width of its label. */
  half: number;
}

const itemsOf = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>("[data-dock-item]"));

const labelOf = (item: Element | undefined) =>
  item?.querySelector<HTMLElement>("[data-dock-label]") ?? undefined;

const halfOf = (item: Element) => (labelOf(item)?.offsetWidth ?? 0) / 2;

/** The label floats beyond the icon. On a phone and on paper it stands under it. */
const floats = (label: Element | undefined) =>
  label !== undefined && getComputedStyle(label).position !== "static";

/** How large a parent's `transform` or `zoom` draws an element of this width in the viewport. */
function scaleOf(el: HTMLElement, width: number): number {
  const own = el.offsetWidth;
  // Offsets are whole pixels, so less than one apart is no scale.
  return own && width && Math.abs(width - own) >= 1 ? width / own : 1;
}

/** Where the bar and its labels have to stay, in viewport pixels: the page, or a box that cuts them off. */
interface Sides {
  left: number;
  width: number;
}

function sidesOf(root: HTMLElement): Sides {
  // Up to the body: what that one hides, the page hides.
  for (let el: HTMLElement | null = root; el && el !== document.body; el = el.parentElement) {
    const { overflowX, position } = getComputedStyle(el);
    if (el !== root && /auto|scroll|hidden|clip/.test(overflowX)) {
      const { left, width } = el.getBoundingClientRect();
      const k = scaleOf(el, width);
      return { left: left + k * el.clientLeft, width: k * el.clientWidth };
    }
    // The boxes round a fixed one don't hold it.
    if (position === "fixed") break;
  }
  return { left: 0, width: document.documentElement.clientWidth };
}

function put(el: HTMLElement, name: string, value: number, unit = ""): void {
  el.style.setProperty(`--glowyx-dock-${name}`, `${value.toFixed(unit ? 2 : 4)}${unit}`);
}

/** An item whose label shows, and where its middle is now, from the left one of the sides. */
interface Shown extends DockLabel {
  el: HTMLElement;
}

/** Keeps one or two labels between the sides, and apart. The first one stays put if it can. */
function place(first: Shown, second: Shown | undefined, width: number, k: number): void {
  const [a, b] = fit(first, second, width);
  put(first.el, "nudge", a / k, "px");
  if (second) put(second.el, "nudge", b / k, "px");
}

/** The same without the lens: each item is where it is drawn. */
function placeStill(root: HTMLElement, first: HTMLElement[], second?: HTMLElement): void {
  const sides = sidesOf(root);
  const k = scaleOf(root, root.getBoundingClientRect().width);
  const shownAt = (el: HTMLElement): Shown => {
    const { left, width } = el.getBoundingClientRect();
    return { el, at: left + width / 2 - sides.left, half: k * halfOf(el) };
  };
  const beside = second && shownAt(second);
  for (const one of first.map(shownAt)) place(one, beside, sides.width, k);
}

/**
 * A bar of icon links or buttons that grow under the pointer, each over a small lamp. Its children
 * are DockItems. For tools instead of pages, pass `render={<div role="group" />}`.
 */
export const Dock = forwardRef<HTMLElement, DockProps>(function Dock(
  {
    label,
    magnification = 1.4,
    side = "top",
    color = cobalt,
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const bar = useRef<{
    box?: PointerFrame["box"] | undefined;
    cells: Cell[];
    /** The labels float, and there is one row. */
    lens: boolean;
    /** What the icon at the pointer may gain: .4 at a magnification of 1.4. */
    most: number;
    sides: Sides;
    /** Viewport pixels to one of the bar's own, in which everything is written. */
    k: number;
  }>({ cells: [], lens: false, most: 0, sides: { left: 0, width: 0 }, k: 1 });
  /** Where the pointer was last followed, in viewport pixels. */
  const aimed = useRef({ x: 0, y: 0 });
  // The items, not what was measured of them: a scroll measures again, and the marks stay.
  const marked = useRef<{ active?: HTMLElement | undefined; beside?: HTMLElement | undefined }>({});

  /** Moves a mark to another item. A label that was put away may show at the next visit. */
  const mark = (name: "active" | "beside", to: HTMLElement | undefined) => {
    const from = marked.current[name];
    if (from === to) return;
    marked.current[name] = to;
    from?.removeAttribute(`data-${name}`);
    if (from && !from.matches(":focus-visible")) from.removeAttribute("data-dismissed");
    to?.setAttribute(`data-${name}`, "");
    to?.setAttribute("data-visited", "");
  };

  usePointerFollow(
    ref,
    ({ x: fromLeft, y: fromTop, presence, box }) => {
      const root = ref.current;
      if (!root) return;
      const now = bar.current;

      if (now.box !== box) {
        // All reads, before anything is written. Offsets leave transforms out.
        now.box = box;
        const items = itemsOf(root);
        const [first] = items;
        now.lens = floats(labelOf(first)) && items.every((el) => el.offsetTop === first?.offsetTop);
        now.cells = items.map((el) => ({
          el,
          left: el.offsetLeft + root.clientLeft,
          width: el.offsetWidth,
          middle: el.offsetTop + root.clientTop + el.offsetHeight / 2,
          half: halfOf(el),
        }));
        now.sides = sidesOf(root);
        now.k = scaleOf(root, box.width);
        const start = box.left - now.sides.left;
        const room = (Math.min(start, now.sides.width - start - box.width) - 8) / now.k;
        const wanted = within(magnification, 1, 2, 1.4) - 1;
        now.most = now.lens ? Math.max(0, Math.min(wanted, (2 * room) / range)) : 0;
      }

      const { k, sides } = now;
      // The hook gives the pointer in viewport pixels, and the focus in the bar's own.
      const { x: px, y: py } = aimed.current;
      const pointed = fromLeft === px - box.left && fromTop === py - box.top;
      const x = pointed ? fromLeft / k : fromLeft;
      const y = pointed ? fromTop / k : fromTop;

      const extra = now.most * presence;
      const shown = new Map<HTMLElement | undefined, Shown>();
      let nearest: HTMLElement | undefined;
      let best = Number.POSITIVE_INFINITY;
      for (const { el, left, width, middle, half } of now.cells) {
        const a = left + push(left - x, extra);
        const b = left + width + push(left + width - x, extra);
        const centre = left + width / 2;
        const far = Math.hypot(centre - x, now.lens ? 0 : middle - y);
        const near = Math.max(0, 1 - far / range);
        put(el, "shift", (a + b) / 2 - centre, "px");
        put(el, "scale", width ? (b - a) / width : 1);
        put(el, "lamp", near * near * presence);
        shown.set(el, { el, at: box.left - sides.left + (k * (a + b)) / 2, half: k * half });
        if (far < best) {
          best = far;
          nearest = el;
        }
      }
      put(root, "start", push(-x, extra), "px");
      put(root, "end", push(box.width / k - x, extra), "px");

      const active = presence > 0.35 ? nearest : undefined;
      // The pointer on one item and focus on another: both labels stay, as WCAG 1.4.13 asks.
      const other = active?.matches(":focus-visible") ? ":hover" : ":focus-visible";
      const beside =
        active && now.lens
          ? now.cells.find(({ el }) => el !== active && el.matches(other))?.el
          : undefined;
      // Placed before it shows: WebKit goes on scrolling to where a label once stood outside the page.
      const first = shown.get(active);
      if (first && now.lens) place(first, shown.get(beside), sides.width, k);
      mark("active", active);
      mark("beside", beside);
    },
    {
      direct: true,
      focus: true,
      // Sliding along a label must not light the item behind it and take the label away.
      answer: ({ target, clientX, clientY }) => {
        const over = target instanceof Element ? target.closest("[data-dock-label]") : null;
        if (over && floats(over)) return "hold";
        aimed.current = { x: clientX, y: clientY };
        return "follow";
      },
    },
  );

  const reduced = useReducedMotion();

  // Without the hook, `:hover` shows a label before any handler runs, and Chromium and WebKit go on
  // scrolling to where it first stood. So each one has its place before anyone comes.
  useEffect(() => {
    if (!reduced) return;
    const placeAll = () => {
      const root = ref.current;
      if (root) placeStill(root, itemsOf(root));
    };
    placeAll();
    window.addEventListener("resize", placeAll);
    return () => window.removeEventListener("resize", placeAll);
  }, [reduced]);

  // WCAG 1.4.13: Escape puts the labels away without moving the pointer or the focus.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const root = ref.current;
      if (event.key !== "Escape" || !root) return;
      const followed = root.hasAttribute("data-following");
      for (const el of itemsOf(root)) {
        const up = followed
          ? el.matches("[data-active],[data-beside]")
          : el.matches(":hover") || el.matches(":focus-visible");
        if (up) el.setAttribute("data-dismissed", "");
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  /** The pointer or the focus has reached something in the bar. */
  const onReach = ({ target, relatedTarget }: PointerEvent | FocusEvent) => {
    const root = ref.current;
    const item = target instanceof Element ? target.closest<HTMLElement>("[data-dock-item]") : null;
    if (!root || !item) return;
    // From one piece of the item to another is no new visit.
    if (!(relatedTarget instanceof Node && item.contains(relatedTarget)))
      item.removeAttribute("data-dismissed");
    // Under reduced motion the hook isn't there to place the labels.
    if (root.hasAttribute("data-following") || !floats(labelOf(item))) return;
    const second = itemsOf(root).find(
      (el) => el !== item && (el.matches(":hover") || el.matches(":focus-visible")),
    );
    placeStill(root, [item], second);
  };

  /** Focus or the pointer has gone from the bar while the other one leads: no frame will say so. */
  const onGone = () => {
    const { beside } = marked.current;
    if (beside && !beside.matches(":hover") && !beside.matches(":focus-visible"))
      mark("beside", undefined);
  };

  const own: Record<string, unknown> = {
    "aria-label": label,
    "data-glowyx-dock": "",
    "data-side": side,
    onPointerOver: onReach,
    onFocus: onReach,
    onPointerLeave: onGone,
    onBlur: onGone,
    className: cn(
      "glowyx relative isolate box-border inline-block max-w-full rounded-(--glowyx-dock-radius,--theme(--radius-xl)) border border-border bg-card p-(--glowyx-dock-pad,--spacing(2)) text-card-foreground shadow-foreground/6 shadow-xs",
      className,
    ),
    style: { "--glowyx-dock-color": color, ...style } as CSSProperties,
    children: (
      <>
        {/* The bar's two halves, which slide apart over it as the icons grow. */}
        {(["start", "end"] as const).map((cap) => (
          <span
            key={cap}
            data-dock-cap={cap}
            aria-hidden="true"
            className="glowyx pointer-events-none absolute -inset-px -z-10 box-border rounded-[inherit]"
          />
        ))}
        {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops the role from a list without markers */}
        <ul role="list" className="glowyx m-0 flex list-none flex-wrap justify-center gap-y-2 p-0">
          {children}
        </ul>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-dock", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "nav",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"nav">(props, own),
  });
});

export interface DockItemOwnProps {
  /** The item's name: its accessible name, and the label people see. */
  label: string;
  /** Makes the item a link. Without it, and without `render`, the item is a button. */
  href?: string | undefined;
  /** Turns a button off. Has no effect on a link. */
  disabled?: boolean | undefined;
}

export type DockItemProps = Omit<UseRenderComponentProps<"a">, "ref"> & DockItemOwnProps;

/**
 * One link or button of a Dock. Its child is an icon. For a router, pass its link in `render`. Mark
 * the page people are on with `aria-current="page"`.
 */
export const DockItem = forwardRef<HTMLElement, DockItemProps>(function DockItem(
  { label, href, disabled = false, render, className, children, ...props },
  ref,
) {
  const link = href !== undefined;

  const own: Record<string, unknown> = {
    "data-dock-item": "",
    className: cn(
      "glowyx group/dock-item relative m-0 box-border flex min-w-(--glowyx-dock-icon-size,--spacing(11)) cursor-(--glowyx-cursor-action,pointer) flex-col items-center border-0 bg-transparent px-0.5 py-0 [font:inherit] text-muted-foreground no-underline outline-none transition-colors duration-150 hover:text-foreground focus-visible:text-foreground disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-active:text-foreground motion-reduce:transition-none [&[aria-current]:not([aria-current=false])]:text-foreground",
      className,
    ),
    children: (
      <>
        {/* Hidden, so that an icon with a title of its own isn't read as well as the label. */}
        <span
          data-dock-icon=""
          aria-hidden="true"
          className="glowyx -mx-0.5 flex size-(--glowyx-dock-icon-size,--spacing(11)) items-center justify-center rounded-md group-focus-visible/dock-item:shadow-[0_0_0_calc(3px/var(--glowyx-dock-scale,1))_var(--ring,oklch(0.55_0.22_265))] group-focus-visible/dock-item:outline-hidden group-disabled/dock-item:opacity-50 [&_svg:not([class*='size-'])]:size-[calc(var(--glowyx-dock-icon-size,--spacing(11))/2)] [&_svg]:shrink-0"
        >
          {children}
        </span>
        <span
          data-dock-lamp=""
          aria-hidden="true"
          className="glowyx pointer-events-none absolute -z-10"
        />
        {/* The after: box fills the gap to a floating label, so that the pointer can reach it. Dimmed here
            and not with the item: a label that floats over the page must not let it through. */}
        <span
          data-dock-label=""
          className="glowyx box-border whitespace-normal text-center [overflow-wrap:anywhere] pt-[3px] pb-0.5 text-[0.6875rem] leading-3.5 group-disabled/dock-item:opacity-50 [@media(hover:hover)_and_(min-width:640px)]:after:absolute [@media(hover:hover)_and_(min-width:640px)]:after:inset-x-0 [@media(hover:hover)_and_(min-width:640px)]:after:-inset-y-3"
        >
          {label}
        </span>
      </>
    ),
  };
  if (link) own.href = href;
  else {
    // With `render` the caller chose the element: `type` on a router's link would be wrong.
    if (!render) own.type = "button";
    if (disabled) own.disabled = true;
  }

  const item = useRender({
    defaultTagName: link ? "a" : "button",
    render,
    ref,
    props: mergeProps<"a">(props, own),
  });
  return <li className="glowyx flex">{item}</li>;
});

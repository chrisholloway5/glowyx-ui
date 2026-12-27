"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRender } from "../../hooks/use-render.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { safeSeconds, seconds } from "../../lib/effect-numbers.js";
import { cobalt } from "../../lib/glow.js";
import { observeSize } from "../../lib/observe-size.js";
import { type OffsetBox, offsetBox } from "../../lib/offset-box.js";

/** What the pane looks like. Until a script has measured it, the current item draws the same by itself. */
const looks = {
  fill: "background-color:var(--glowyx-hover-highlight-fill,var(--muted,oklch(0.955 0.006 265)));box-shadow:inset 0 0 0 1px var(--border,oklch(0.9 0.008 265))",
  outline:
    "box-shadow:inset 0 0 0 1px color-mix(in oklab,var(--glowyx-hover-highlight-fill,var(--primary,oklch(0.5 0.2 265))) 40%,transparent)",
  underline: `background-color:var(--glowyx-hover-highlight-fill,var(--primary,oklch(0.5 0.2 265)));box-shadow:0 0 8px color-mix(in oklab,${cobalt} 45%,transparent)`,
};
const bar = "var(--glowyx-hover-highlight-fill,var(--primary,oklch(0.5 0.2 265)))";
const pane = "[data-hover-highlight-pane]";
const waiting = (variant: string) =>
  `[data-glowyx-hover-highlight][data-variant=${variant}]:not([data-ready]) [data-hover-highlight-current]:not(:focus-visible)`;
const ease = "var(--glowyx-hover-highlight-time) cubic-bezier(.22,1,.36,1)";

const styles = [
  `${pane}{position:absolute;top:0;left:0;pointer-events:none;opacity:0;transition:opacity .15s ease-out}`,
  `${pane}[data-shown]{opacity:1}`,
  // Behind the words, but for the thin kinds: an item with a surface of its own would cover them.
  `${pane}[data-variant=fill]{z-index:-1;${looks.fill}}`,
  `${pane}[data-variant=outline]{${looks.outline}}`,
  `${pane}[data-variant=underline]{${looks.underline}}`,
  `${pane}[data-glide]{transition:opacity .15s ease-out,transform ${ease},width ${ease},height ${ease},border-radius ${ease}}`,
  `${waiting("fill")}{${looks.fill}}`,
  `${waiting("outline")}{${looks.outline}}`,
  `${waiting("underline")}{box-shadow:inset 0 -2px 0 ${bar}}`,
  `@media (prefers-reduced-motion: reduce){${pane}[data-glide]{transition:opacity .15s ease-out}}`,
  `@media (forced-colors: active){${pane}{outline:1px solid Highlight;outline-offset:-1px}`,
  `${pane}[data-variant=underline]{forced-color-adjust:none;outline:0;background:Highlight;box-shadow:none}}`,
].join("");

interface Store {
  /** Adds an item, and returns what takes it away again. */
  add: (element: HTMLElement, value: string) => () => void;
  current: string | null;
}

const HoverHighlightContext = createContext<Store | null>(null);

export interface HoverHighlightOwnProps {
  /**
   * The `value` of the item the pane rests on while nothing is pointed at: the current page or the
   * chosen tab. Without one it fades away.
   */
  value?: string | null | undefined;
  /** Runs when the pane goes to another item, with its `value`, or with `null` when it fades away. */
  onHighlightChange?: ((value: string | null) => void) | undefined;
  /** What the pane follows: the pointer, the focus of the keyboard, or both. Default `"both"`. */
  follow?: "hover" | "focus" | "both" | undefined;
  /** A pane behind the item, a thin line round it, or a bar at its foot. Default `"fill"`. */
  variant?: "fill" | "outline" | "underline" | undefined;
  /** How long the way to another item takes, in seconds. Default `0.25`. */
  duration?: number | undefined;
}

export type HoverHighlightProps = Omit<UseRenderComponentProps<"div">, "ref"> &
  HoverHighlightOwnProps;

const resting = "[disabled],[aria-disabled=true],[data-disabled]";

/** The way the underline is drawn: the last two pixels of the item. */
const foot = ({ x, y, width, height }: OffsetBox): OffsetBox => ({
  x,
  y: y + height - 2,
  width,
  height: 2,
});

/**
 * One soft pane for a whole row, list or grid, which glides to the item under the pointer or the
 * focus. Put it round the list, not in its place, and make each item a `HoverHighlightItem`.
 */
export const HoverHighlight = forwardRef<HTMLElement, HoverHighlightProps>(function HoverHighlight(
  {
    value = null,
    onHighlightChange,
    follow = "both",
    variant = "fill",
    duration,
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const paneRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [items] = useState(() => new Map<HTMLElement, string>());
  /**
   * Whether there is a pane. It is drawn once an item asks for it, and stays from then on. One that
   * takes over from the current item is there at once, or that would flicker; others fade in.
   */
  const [ready, setReady] = useState<false | "shown" | "faded">(false);
  const asked = useRef<{
    hover: HTMLElement | null;
    focus: HTMLElement | null;
    last: "hover" | "focus";
  }>({
    hover: null,
    focus: null,
    last: "hover",
  });
  const lit = useRef<HTMLElement | null>(null);
  /** The value that was told last. The first one the caller knows. */
  const told = useRef(value);
  const box = useRef<OffsetBox | null>(null);
  const unwatch = useRef<(() => void) | undefined>(undefined);

  /** Puts the pane on the lit item, by a glide or at once. */
  const place = useStableCallback((glide: boolean) => {
    const [root, drawn, item] = [ref.current, paneRef.current, lit.current];
    if (!root || !drawn) return;
    const at = item && offsetBox(item, root);
    if (!at) {
      drawn.removeAttribute("data-shown");
      box.current = null;
      return;
    }
    const next = variant === "underline" ? foot(at) : at;
    const old = box.current;
    const same = old && (Object.keys(next) as (keyof OffsetBox)[]).every((k) => old[k] === next[k]);
    box.current = next;
    if (!same) {
      // It appears in place, and only an item that was lit before sends it on its way.
      drawn.toggleAttribute("data-glide", glide && old !== null);
      drawn.style.transform = `translate(${next.x}px,${next.y}px)`;
      drawn.style.width = `${next.width}px`;
      drawn.style.height = `${next.height}px`;
      if (glide && old && reduced) drawn.animate?.([{ opacity: 0 }, { opacity: 1 }], 150);
    }
    drawn.style.borderRadius =
      variant === "underline" ? "2px" : getComputedStyle(item).borderRadius;
    drawn.setAttribute("data-shown", "");
  });

  /** Finds the item that should be lit now. */
  const update = useStableCallback(() => {
    const { hover, focus, last } = asked.current;
    const pointed = last === "focus" ? (focus ?? hover) : (hover ?? focus);
    let item = pointed && items.has(pointed) ? pointed : null;
    if (!item && value !== null) {
      for (const [element, name] of items) {
        if (name === value) {
          item = element;
          break;
        }
      }
    }
    if (item !== lit.current) {
      unwatch.current?.();
      unwatch.current = item ? observeSize(item, () => place(false)) : undefined;
      lit.current = item;
    }
    if (item && !ready) setReady(items.get(item) === value ? "shown" : "faded");
    place(true);
    const now = (item && items.get(item)) ?? null;
    if (now === told.current) return;
    told.current = now;
    onHighlightChange?.(now);
  });

  // An item whose value changes leaves and comes back in one go, so all of them are heard first.
  const due = useRef(false);
  const soon = useCallback(() => {
    if (due.current) return;
    due.current = true;
    queueMicrotask(() => {
      due.current = false;
      if (ref.current) update();
    });
  }, [update]);

  const add = useCallback(
    (element: HTMLElement, name: string) => {
      items.set(element, name);
      soon();
      return () => {
        items.delete(element);
        soon();
      };
    },
    [items, soon],
  );
  const store = useMemo<Store>(() => ({ current: value, add }), [add, value]);

  const attach = useCallback(
    (root: HTMLElement) => {
      const state = asked.current;
      /** The item of this pane, not of one inside it, that the event is on. */
      const itemAt = (target: EventTarget | null) => {
        for (let at = target as Element | null; at && at !== root; at = at.parentElement) {
          if (items.has(at as HTMLElement)) return at.matches(resting) ? null : (at as HTMLElement);
        }
        return null;
      };
      const ask = (by: "hover" | "focus", item: HTMLElement | null) => {
        if (state[by] === item && (!item || state.last === by)) return;
        state[by] = item;
        if (item) state.last = by;
        update();
      };
      const over = (event: PointerEvent) => {
        // A finger that has left still counts as hovering, and the pane would look like a choice.
        const item = event.pointerType === "touch" ? null : itemAt(event.target);
        // In a gap it stays where it was.
        if (item) ask("hover", item);
      };
      const leave = () => ask("hover", null);
      const focus = ({ target }: FocusEvent) =>
        ask("focus", (target as Element).matches(":focus-visible") ? itemAt(target) : null);
      const blur = ({ relatedTarget }: FocusEvent) => {
        if (!root.contains(relatedTarget as Node | null)) ask("focus", null);
      };
      if (follow !== "focus") {
        root.addEventListener("pointerover", over);
        root.addEventListener("pointerleave", leave);
      }
      if (follow !== "hover") {
        root.addEventListener("focusin", focus);
        root.addEventListener("focusout", blur);
      }
      // Items that wrap to another line change the size of the root, those in a list inside move with it.
      const follows = () => place(false);
      root.addEventListener("scroll", follows, { capture: true, passive: true });
      const stop = observeSize(root, follows);
      return () => {
        root.removeEventListener("pointerover", over);
        root.removeEventListener("pointerleave", leave);
        root.removeEventListener("focusin", focus);
        root.removeEventListener("focusout", blur);
        root.removeEventListener("scroll", follows, { capture: true });
        stop();
        state.hover = null;
        state.focus = null;
      };
    },
    [follow, items, place, update],
  );
  useAttach(ref, attach);

  useEffect(
    () => () => {
      unwatch.current?.();
      unwatch.current = undefined;
      lit.current = null;
    },
    [],
  );
  // Another current item is on its way there by a glide. What else the page changed may have moved it.
  const shownFor = useRef(value);
  useIsomorphicLayoutEffect(() => {
    if (shownFor.current === value) place(false);
    else update();
    shownFor.current = value;
  });

  const own: Record<string, unknown> = {
    "data-glowyx-hover-highlight": "",
    "data-variant": variant,
    "data-ready": ready ? "" : undefined,
    className: cn("glowyx relative isolate", className),
    style: {
      "--glowyx-hover-highlight-time":
        duration === undefined
          ? "var(--glowyx-hover-highlight-duration,0.25s)"
          : seconds(safeSeconds(duration)),
      ...style,
    } as CSSProperties,
    children: (
      <HoverHighlightContext.Provider value={store}>
        {children}
        {ready && (
          <span
            ref={paneRef}
            data-hover-highlight-pane=""
            data-variant={variant}
            // Never another value, so React leaves it to `place` from then on.
            data-shown={ready === "shown" ? "" : undefined}
            aria-hidden="true"
          />
        )}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-hover-highlight", precedence: "default" }}>{styles}</style>
      </HoverHighlightContext.Provider>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(props, own),
  });
});

export interface HoverHighlightItemOwnProps {
  /** Names the item for `value` and `onHighlightChange` of the Hover Highlight round it. */
  value: string;
}

export type HoverHighlightItemProps = Omit<UseRenderComponentProps<"div">, "ref"> &
  HoverHighlightItemOwnProps;

/**
 * One item the pane can go to. Pass the link, tab or card itself as `render`. It has no look of its
 * own, and the pane takes its corners.
 */
export const HoverHighlightItem = forwardRef<HTMLElement, HoverHighlightItemProps>(
  function HoverHighlightItem({ value, render, ...props }, forwardedRef) {
    const store = useContext(HoverHighlightContext);
    const ref = useRef<HTMLElement>(null);
    const add = store?.add;
    const attach = useCallback((element: HTMLElement) => add?.(element, value), [add, value]);
    useAttach(ref, attach);
    return useRender({
      defaultTagName: "div",
      render,
      ref: [forwardedRef, ref],
      props: mergeProps<"div">(props, {
        "data-hover-highlight-item": "",
        "data-hover-highlight-current": store?.current === value ? "" : undefined,
      } as Record<string, unknown>),
    });
  },
);

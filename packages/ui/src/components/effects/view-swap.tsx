"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  createContext,
  type FocusEvent,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useEnterExit } from "../../hooks/use-enter-exit.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRender } from "../../hooks/use-render.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { safeSeconds, seconds } from "../../lib/effect-numbers.js";

/** Replaced by the reader's bundler, as in React itself. */
declare const process: { env: { NODE_ENV?: string } };

const panel = "[data-view-swap-panel]";
const v = (name: string) => `var(--glowyx-view-swap-${name})`;
const set = (name: string, value: string) => `--glowyx-view-swap-${name}:${value}`;

// Transitions and not keyframes: a view that is called back on its way out turns round where it is.
const styles = [
  // All three on every panel, or a View Swap in one would move as the outer one does. How far a view is
  // from its place before it comes: forward it comes from there, and the other goes a third as far to the other side.
  `${panel}{${set("x", "0px")};${set("y", "0px")};${set("size", "0")};`,
  `transition:opacity ${v("time")} cubic-bezier(.2,.8,.2,1);transition-property:opacity,translate,scale}`,
  `${panel}[data-variant=slide]{${set("x", `calc(var(--glowyx-view-swap-distance,24px)*${v("way")})`)}}`,
  `${panel}[data-variant=slide]:where(:dir(rtl),[dir=rtl],[dir=rtl] *){${set("x", `calc(var(--glowyx-view-swap-distance,24px)*-1*${v("way")})`)}}`,
  `${panel}[data-variant=rise]{${set("y", `calc(var(--glowyx-view-swap-distance,24px)/2*${v("way")})`)}}`,
  `${panel}[data-variant=zoom]{${set("size", `calc(.04*${v("way")})`)}}`,
  // At once, for a view that was there unseen would first have to go to where it starts.
  `${panel}[data-starting-style]{opacity:0;translate:${v("x")} ${v("y")};scale:calc(1 - ${v("size")});transition:none}`,
  // Gone long before the other one is there, or two texts would lie over each other.
  `${panel}[data-ending-style]{opacity:0;translate:calc(${v("x")}/-3) calc(${v("y")}/-3);scale:calc(1 + ${v("size")}/3);`,
  `transition-duration:calc(${v("time")}*.4);transition-timing-function:ease-out;pointer-events:none}`,
  // Out of the flow, so that the box has the height of the new one at once.
  `${panel}[data-ending-style]:not([data-tallest]){position:absolute;inset-inline:0;top:0}`,
  // Not visibility alone, for what is in a view can make itself visible again, as with a class for wide screens.
  `${panel}[data-tallest=held]{visibility:hidden;opacity:0;transition:none}`,
  `${panel}[hidden]{display:none!important}`,
  `@media (prefers-reduced-motion:reduce){${panel}{transition:none!important}}`,
].join("");

const px = (length: string) => Number.parseFloat(length) || 0;

/** What names a view. */
export type ViewSwapValue = string | number;

interface Shared {
  value: ViewSwapValue;
  /** The view that is on its way out. */
  previous: ViewSwapValue | undefined;
  back: boolean;
  variant: NonNullable<ViewSwapOwnProps["variant"]>;
  tallest: boolean;
  time: string;
  /** The elements of the panels that are on the page. */
  panels: Map<ViewSwapValue, HTMLElement>;
  /** What had the focus last in a view, or in a list or a menu that opened from it. */
  focused: { current: { view: ViewSwapValue; element: Element } | undefined };
  /** Tells that a view has left. */
  gone: (value: ViewSwapValue) => void;
}

const ViewSwapContext = createContext<Shared | null>(null);

export interface ViewSwapOwnProps {
  /** The `value` of the panel that shows. */
  value: ViewSwapValue;
  /**
   * The values in their order, which says what is forward and what is back. Without it the panels'
   * own order counts. Give it when they stand inside components of yours.
   */
  order?: readonly ViewSwapValue[] | undefined;
  /**
   * How one goes and the other comes: along the line, in place, upwards, or as through a door. Each with
   * a fade, and all but `"fade"` the other way round when it goes back. Default `"slide"`.
   */
  variant?: "slide" | "fade" | "rise" | "zoom" | undefined;
  /**
   * Which way it goes. `"auto"` works it out from the order; the others are for when you know better,
   * as after the browser's back button. Default `"auto"`.
   */
  direction?: "auto" | "forward" | "back" | undefined;
  /** Seconds that a change takes. Default `0.25`. */
  duration?: number | undefined;
  /**
   * `"auto"` goes smoothly to the height of the new view. `"tallest"` is always as high as the highest
   * one, so that nothing below ever moves: for that every view is on the page. Default `"auto"`.
   */
  height?: "auto" | "tallest" | undefined;
  /** Called with the value that shows, once the view before it has gone. */
  onSettled?: ((value: ViewSwapValue) => void) | undefined;
}

export type ViewSwapProps = Omit<UseRenderComponentProps<"div">, "ref"> & ViewSwapOwnProps;

/** The values of the panels, in the order in which they are written. */
function valuesOf(children: ReactNode): ViewSwapValue[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ value?: ViewSwapValue; children?: ReactNode }>(child)) return [];
    if (child.type === Fragment) return valuesOf(child.props.children);
    return child.props.value === undefined ? [] : [child.props.value];
  });
}

/**
 * Shows one of several views, and changes it for another with a sense of forward and back. What
 * chooses the view is yours: a stepper, a toggle group, a button that says Next.
 */
export const ViewSwap = forwardRef<HTMLElement, ViewSwapProps>(function ViewSwap(
  {
    value,
    order,
    variant = "slide",
    direction = "auto",
    duration = 0.25,
    height = "auto",
    onSettled,
    render,
    className,
    children,
    ...props
  },
  ref,
) {
  const [change, setChange] = useState<Pick<Shared, "value" | "previous" | "back">>({
    value,
    previous: undefined,
    back: false,
  });
  // Not `!==`, by which NaN would be another value each time.
  if (!Object.is(change.value, value)) {
    const values = order ?? valuesOf(children);
    const [from, to] = [values.indexOf(change.value), values.indexOf(value)];
    // One that isn't in the list is new, and what is new lies ahead.
    const back = direction === "auto" ? to >= 0 && to < from : direction === "back";
    setChange({ value, previous: change.value, back });
  }
  const { previous, back } = change;

  const [panels] = useState(() => new Map<ViewSwapValue, HTMLElement>());
  const focused: Shared["focused"] = useRef(undefined);
  const gone = useStableCallback((name: ViewSwapValue) => {
    if (name !== previous) return;
    setChange((now) => ({ ...now, previous: undefined }));
    onSettled?.(value);
  });

  const tallest = height === "tallest";
  const length = useReducedMotion() ? 0 : safeSeconds(duration) * 1000;
  const stage = useRef<HTMLDivElement>(null);
  const move = useRef<Animation>(undefined);
  /**
   * Takes the box from the height that it has, or had with `last` in it, to that of the new view.
   * `data-moving` is there for the whole change, also where the height stays: the view that comes
   * still moves when the other has long gone.
   */
  const resize = useStableCallback((last: HTMLElement) => {
    const box = stage.current;
    if (!box || !length || typeof box.animate !== "function") return;
    const margins = getComputedStyle(last);
    const from = move.current
      ? box.offsetHeight
      : last.offsetHeight + px(margins.marginTop) + px(margins.marginBottom);
    move.current?.cancel();
    // No number in a part of the page that isn't shown: it would come up with a box of no height.
    const to = Number.parseFloat(getComputedStyle(box).height);
    const heights = [{ height: `${from}px` }, { height: `${to}px` }];
    const animation = box.animate(tallest || Number.isNaN(to) ? null : heights, {
      duration: length,
      easing: "cubic-bezier(0, 0, 0.2, 1)",
    });
    move.current = animation;
    box.setAttribute("data-moving", "");
    animation.onfinish = () => {
      move.current = undefined;
      box.removeAttribute("data-moving");
    };
  });

  useIsomorphicLayoutEffect(() => {
    const next = panels.get(value);
    if (!next && process.env.NODE_ENV !== "production") {
      console.warn(`Glowyx UI: ViewSwap has no ViewSwapPanel with the value "${value}".`);
    }
    const last = previous === undefined ? undefined : panels.get(previous);
    if (!last) return;
    // Left alone the focus would fall to the page with the view that goes, or with its open list.
    const active = last.ownerDocument.activeElement;
    const { view, element } = focused.current ?? {};
    if (last.contains(active) || (view === previous && element === active)) {
      next?.focus({ preventScroll: true });
    }
    resize(last);
  }, [value, previous, panels, resize]);
  // One that had no panel, or whose panel the page took away meanwhile, never says that it has gone.
  useIsomorphicLayoutEffect(() => {
    if (previous !== undefined && !panels.has(previous)) gone(previous);
  });

  const time = seconds(safeSeconds(duration));
  const shared = useMemo<Shared>(
    () => ({ value, previous, back, variant, tallest, time, panels, focused, gone }),
    [value, previous, back, variant, tallest, time, panels, gone],
  );

  const own: Record<string, unknown> = {
    "data-glowyx-view-swap": "",
    className: cn(
      "glowyx",
      // Only while something moves: a page or a dialog would get a scrollbar for that moment.
      (variant === "slide" || variant === "zoom") && "has-[>[data-moving]]:overflow-x-clip",
      className,
    ),
    children: (
      <>
        <div
          ref={stage}
          data-view-swap-stage=""
          className={cn(
            "glowyx relative grid grid-cols-[minmax(0,1fr)]",
            // Above and below alone, so rings and shadows at the sides stay whole.
            (!tallest || variant === "rise" || variant === "zoom") && "data-moving:overflow-y-clip",
          )}
        >
          <ViewSwapContext.Provider value={shared}>{children}</ViewSwapContext.Provider>
        </div>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-view-swap", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({ defaultTagName: "div", render, ref, props: mergeProps<"div">(props, own) });
});

export interface ViewSwapPanelOwnProps {
  /** Names the view. */
  value: ViewSwapValue;
  /** Leaves it on the page while another one shows, hidden, so that what is in it keeps its state. Default `false`. */
  keepMounted?: boolean | undefined;
}

export type ViewSwapPanelProps = Omit<UseRenderComponentProps<"div">, "ref"> &
  ViewSwapPanelOwnProps;

/** One of the views. */
export const ViewSwapPanel = forwardRef<HTMLElement, ViewSwapPanelProps>(function ViewSwapPanel(
  { value, keepMounted = false, render, className, style, ...props },
  forwardedRef,
) {
  const shared = useContext(ViewSwapContext);
  if (!shared) throw new Error("Glowyx UI: ViewSwapPanel must be inside a ViewSwap.");
  const { previous, back, variant, tallest, time, panels, focused, gone } = shared;

  const ref = useRef<HTMLElement>(null);
  const shows = shared.value === value;
  const { mounted, motionProps } = useEnterExit(shows, ref, { onExited: () => gone(value) });
  // The view before the last goes at once: three of them over each other nobody can read.
  const visible = shows || (mounted && previous === value);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    panels.set(value, element);
    return () => {
      if (panels.get(value) === element) panels.delete(value);
    };
  });

  const own: Record<string, unknown> = {
    "data-view-swap-panel": "",
    "data-variant": variant,
    ...(visible && motionProps),
    // Both, for browsers that don't know inert. React 18 and 19 both write this word.
    inert: shows ? undefined : "inert",
    "aria-hidden": shows ? undefined : "true",
    // React tells of the focus in a list that opened from here too, wherever on the page that lies.
    onFocus: ({ target }: FocusEvent<HTMLElement>) => {
      focused.current = { view: value, element: target };
    },
    "data-tallest": tallest ? (visible ? "" : "held") : undefined,
    hidden: !visible && !tallest ? true : undefined,
    // Only so that the focus can be put here. A ring round a whole view would say nothing.
    tabIndex: -1,
    className: cn("glowyx col-start-1 row-start-1 min-w-0 outline-none", className),
    style: {
      "--glowyx-view-swap-way": back ? -1 : 1,
      "--glowyx-view-swap-time": time,
      ...style,
    } as CSSProperties,
  };

  return useRender({
    defaultTagName: "div",
    enabled: visible || keepMounted || tallest,
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(props, own),
  });
});

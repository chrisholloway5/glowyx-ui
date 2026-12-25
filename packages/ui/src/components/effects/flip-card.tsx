"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type PointerEvent,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  version,
} from "react";
import { flushSync } from "react-dom";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFrame } from "../../hooks/use-frame.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { cardClasses } from "../../lib/card-classes.js";
import { safeSeconds } from "../../lib/effect-numbers.js";
import { cobalt } from "../../lib/glow.js";
import { Button, type ButtonProps } from "../ui/button.js";

/** How long the pointer rests before it turns a card, in ms. Crossing a grid of them turns none. */
const rest = 120;
/** For how long after such a turn a press still means the side it was aimed at, in ms. */
const aimed = 600;
/** What answers a press itself. A slider is a group. A side has a tabindex once it had the focus. */
const controls =
  "a,button,input,select,textarea,label,summary,audio,video,[role=button],[role=group],[contenteditable],[tabindex]:not([data-flip-card-side])";
/** React 18 takes no boolean for it, and React 19 no text. */
const isInert = Number.parseInt(version, 10) < 19 ? "" : true;

// The turn goes from 0, the front, to 1, the back. Each side turns by itself, so a side may scroll or
// clip, which would flatten a 3D space that both shared. At rest there is no transform at all: some
// browsers blur text under one. A side's near edge is the one that leads.
const turn = "var(--glowyx-flip-card-turn)";
const lift = `4*${turn}*(1 - ${turn})`;
const side = "[data-flip-card-side]";
const ahead = "2px*(1 - 2*var(--glowyx-flip-card-back))";
const light = `color-mix(in oklab,${cobalt} calc(100%*var(--glow-dark,0)*${lift}),transparent)`;
const shadow = `0 calc(28px*${lift}) calc(48px*${lift}) calc(-16px*${lift}) oklch(0 0 0/.35)`;
const pose = (axis: "x" | "y", edge: string) =>
  `${side}[data-turning=${axis}]{box-shadow:inset ${edge} 0 0 ${light},${shadow};` +
  `transform:perspective(1200px) translateZ(calc(24px*${lift})) ` +
  `rotate${axis.toUpperCase()}(calc(180deg*(${turn} - var(--glowyx-flip-card-back))))}`;
const styles = [
  "[data-flip-card-side=down]{visibility:hidden}",
  `${side}{--glowyx-flip-card-back:0}`,
  `${side}[data-slot=flip-card-back]{--glowyx-flip-card-back:1}`,
  `${side}[data-turning]{visibility:visible;-webkit-backface-visibility:hidden;backface-visibility:hidden}`,
  pose("y", `calc(${ahead}) 0`),
  pose("x", `0 calc(-1*${ahead})`),
  // The side that goes stays until it has faded.
  `@media (prefers-reduced-motion:reduce){${side}{transition:opacity .15s}`,
  "[data-flip-card-side=down]{opacity:0;transition:opacity .15s,visibility .15s}}",
  // On paper nobody turns it: the back stands below the front.
  `@media print{${side}{position:static;grid-area:auto;overflow:visible;visibility:visible;`,
  "opacity:1;transform:none}}",
].join("");

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

export interface FlipCardChangeDetails {
  /** What turned it: a `FlipCardTrigger`, a press beside it with `pressAnywhere`, or the pointer. */
  reason: "trigger-press" | "card-press" | "hover";
  /** The browser's own event. */
  event: Event;
}

export interface FlipCardOwnProps {
  /** Whether the back is up, when you hold the state. */
  flipped?: boolean | undefined;
  /** Whether it begins with the back up. Default `false`. */
  defaultFlipped?: boolean | undefined;
  /** Called when the card is asked to turn, with what asked for it. */
  onFlippedChange?: ((flipped: boolean, details: FlipCardChangeDetails) => void) | undefined;
  /** `"y"` turns it sideways like a page, `"x"` over its top. Default `"y"`. */
  axis?: "x" | "y" | undefined;
  /** Seconds a turn takes. `0` changes the side at once. Default `0.5`. */
  duration?: number | undefined;
  /** `"hover"` also turns it while a mouse rests on it. The triggers work all the same. Default `"press"`. */
  flipOn?: "press" | "hover" | undefined;
  /**
   * Also turns it for a press on any free part, for people with a mouse or a finger. It still needs a
   * trigger on each side. Default `false`.
   */
  pressAnywhere?: boolean | undefined;
  /** `"tallest"` makes room for the taller side, `"front"` for the front: a longer back scrolls. Default `"tallest"`. */
  height?: "tallest" | "front" | undefined;
}

export type FlipCardProps = PartProps<"div"> & FlipCardOwnProps;

interface FlipCardContextValue {
  /** Which side can be seen. It changes in the middle of a turn. */
  up: "front" | "back";
  turning: "x" | "y" | undefined;
  height: "tallest" | "front";
  press: (side: "front" | "back" | null, event: MouseEvent) => void;
}

const FlipCardContext = createContext<FlipCardContextValue | null>(null);
const SideContext = createContext<"front" | "back" | null>(null);

function useFlipCard(part: string): FlipCardContextValue {
  const card = useContext(FlipCardContext);
  if (!card) throw new Error(`Glowyx UI: <${part}> has to be inside <FlipCard>.`);
  return card;
}

const sideOf = (root: HTMLElement, state: "up" | "down") =>
  root.querySelector<HTMLElement>(`[data-flip-card-side=${state}]`);

/** Takes the focus to the side that has come up, whose words are then read once. */
function focusSide(up: HTMLElement, scroll: boolean): void {
  const trigger = up.querySelector<HTMLElement>("[data-flip-card-trigger]:not(:disabled)");
  const options = { preventScroll: !scroll };
  // A side that scrolls begins at its top, where its trigger may be out of sight. It then has the
  // focus itself, and the arrow keys scroll it.
  if (!trigger || up.scrollHeight > up.clientHeight + 1) {
    up.tabIndex = -1;
    up.focus(options);
    return;
  }
  if (up.id && !trigger.hasAttribute("aria-describedby")) {
    trigger.setAttribute("aria-describedby", up.id);
    trigger.addEventListener("blur", () => trigger.removeAttribute("aria-describedby"), {
      once: true,
    });
  }
  trigger.focus(options);
}

/**
 * A card with two sides that turns over. It holds a `FlipCardFront` and a `FlipCardBack`, each with a
 * `FlipCardTrigger`. Don't put on the back alone what people need to decide or to act.
 */
export const FlipCard = forwardRef<HTMLElement, FlipCardProps>(function FlipCard(
  {
    flipped: flippedProp,
    defaultFlipped = false,
    onFlippedChange,
    axis = "y",
    duration = 0.5,
    flipOn = "press",
    pressAnywhere = false,
    height = "tallest",
    render,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const [flipped, setFlipped] = useControllableState<boolean, [FlipCardChangeDetails]>({
    value: flippedProp,
    defaultValue: defaultFlipped,
    onValueChange: onFlippedChange,
    name: "flipped",
  });
  const root = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const [isBackUp, setBackUp] = useState(flipped);
  const [turning, setTurning] = useState(false);
  /** How far the turn has come, before it is eased. A turn back begins from here. */
  const progress = useRef(flipped ? 1 : 0);
  /** Set by a trigger, until the side has changed. */
  const pressed = useRef(false);
  const hover = useRef({ timer: undefined as ReturnType<typeof setTimeout> | undefined, at: 0 });
  const time = safeSeconds(duration);
  const target = flipped ? 1 : 0;

  const draw = () => {
    const p = progress.current;
    root.current?.style.setProperty("--glowyx-flip-card-turn", `${p * p * (3 - 2 * p)}`);
  };
  useIsomorphicLayoutEffect(() => {
    if (progress.current === target) return;
    if (reducedMotion || !time) {
      progress.current = target;
      setTurning(false);
      setBackUp(target === 1);
      return;
    }
    draw();
    setTurning(true);
  }, [target, reducedMotion, time]);
  useFrame((delta) => {
    const step = delta / time;
    const p = progress.current;
    progress.current = target ? Math.min(1, p + step) : Math.max(0, p - step);
    draw();
    // At a right angle neither side can be seen, and they change places.
    if (progress.current !== 0.5) setBackUp(progress.current > 0.5);
    if (progress.current === target) setTurning(false);
  }, turning);

  const wasBackUp = useRef(isBackUp);
  useIsomorphicLayoutEffect(() => {
    const element = root.current;
    if (!element || wasBackUp.current === isBackUp) return;
    wasBackUp.current = isBackUp;
    const { activeElement } = element.getRootNode() as Document | ShadowRoot;
    const up = sideOf(element, "up");
    // The browser takes the focus out of what is inert only after this. Safari gives none to a button
    // that is clicked.
    const lost =
      sideOf(element, "down")?.contains(activeElement) ||
      (pressed.current && activeElement === element.ownerDocument.body);
    pressed.current = false;
    // Where it was left the last time is no place to begin reading.
    if (up) up.scrollTop = 0;
    if (up && lost) focusSide(up, activeElement?.matches(":focus-visible") ?? false);
  }, [isBackUp]);

  useEffect(() => {
    const { current } = hover;
    return () => clearTimeout(current.timer);
  }, []);
  /** Whether the pointer turned it, which it then also undoes. */
  const hovered = useRef(false);
  const onHover = (event: PointerEvent, over: boolean) => {
    clearTimeout(hover.current.timer);
    if (flipOn !== "hover" || event.pointerType === "touch") return;
    if (over ? flipped : !hovered.current) return;
    const { nativeEvent } = event;
    hover.current.timer = setTimeout(() => {
      // Somebody is at work on the back with the keyboard.
      if (!over && root.current?.querySelector(":focus-visible")) return;
      hovered.current = over;
      hover.current.at = performance.now();
      // Drawn at once. Until then `flipped` is still the last side, and a pointer that comes back to a
      // card that turns to its front would ask for nothing.
      flushSync(() => setFlipped(over, { reason: "hover", event: nativeEvent }));
    }, rest);
  };

  const context = useMemo<FlipCardContextValue>(
    () => ({
      up: isBackUp ? "back" : "front",
      turning: turning ? axis : undefined,
      height,
      press: (from, event) => {
        // The pointer got here first and turned it, under a press that wanted the same.
        if (event.detail && hovered.current && performance.now() - hover.current.at < aimed) return;
        hovered.current = false;
        clearTimeout(hover.current.timer);
        pressed.current = from !== null;
        setFlipped((now) => (from ? from === "front" : !now), {
          reason: event.currentTarget === root.current ? "card-press" : "trigger-press",
          event: event.nativeEvent,
        });
      },
    }),
    [isBackUp, turning, axis, height, setFlipped],
  );

  /** Where the press began. The click of one that ends elsewhere belongs to what holds both places. */
  const began = useRef<EventTarget | null>(null);
  const onClick = (event: MouseEvent) => {
    const { target: on, currentTarget: card } = event;
    const places = [on, began.current];
    began.current = null;
    if (!pressAnywhere || event.defaultPrevented) return;
    // Not in it is also a menu that is drawn elsewhere, and is a child for React only.
    if (!card.contains(on as Node)) return;
    const taken = (place: EventTarget | null) => {
      const control = place instanceof Element ? place.closest(controls) : null;
      return control !== card && card.contains(control);
    };
    if (places.some(taken)) return;
    const selection = card.ownerDocument.getSelection();
    if (selection && !selection.isCollapsed && card.contains(selection.anchorNode)) return;
    context.press(null, event);
  };

  const needsTriggers = flippedProp === undefined || pressAnywhere || flipOn === "hover";
  useEffect(() => {
    if (!inDevelopment() || !needsTriggers || !root.current) return;
    const sides = [sideOf(root.current, "up"), sideOf(root.current, "down")];
    const all = root.current.querySelectorAll("[data-flip-card-trigger]");
    const outside = [...all].some((trigger) => !sides.some((one) => one?.contains(trigger)));
    if (outside || sides.every((one) => one?.querySelector("[data-flip-card-trigger]"))) return;
    console.warn(
      "Glowyx UI: a side of <FlipCard> has no <FlipCardTrigger>, so people without a mouse can't turn it. Put one on each side.",
    );
  }, [needsTriggers]);

  const own: Record<string, unknown> = {
    "data-slot": "flip-card",
    "data-glowyx-flip-card": "",
    "data-flipped": flipped ? "" : undefined,
    className: cn(
      "relative grid min-w-0 grid-cols-[minmax(0,1fr)] print:gap-4",
      pressAnywhere && "cursor-(--glowyx-cursor-action,pointer)",
      className,
    ),
    // On the root, which doesn't turn: a side's edge would slip out from under the pointer.
    onPointerEnter: (event: PointerEvent) => onHover(event, true),
    onPointerLeave: (event: PointerEvent) => onHover(event, false),
    onPointerDown: (event: PointerEvent) => {
      began.current = event.target;
    },
    onClick,
    children: (
      <FlipCardContext.Provider value={context}>
        {children}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-flip-card", precedence: "default" }}>{styles}</style>
      </FlipCardContext.Provider>
    ),
  };
  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, root],
    // eslint-disable-next-line -- only its handlers read a ref, and nothing calls them while it renders
    props: mergeProps<"div">(own, props),
  });
});

function useSide(
  name: "front" | "back",
  props: PartProps<"div">,
  ref: ForwardedRef<HTMLElement>,
  part: string,
) {
  const { up, turning, height } = useFlipCard(part);
  const id = useId();
  const isUp = up === name;
  const scrolls = name === "back" && height === "front";
  const element = usePart(
    "div",
    `flip-card-${name}`,
    cn(
      cardClasses,
      "[grid-area:1/1] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      // Out of the row, so that the front alone says how tall that is.
      scrolls && "absolute inset-0 overflow-y-auto overscroll-contain",
    ),
    props,
    ref,
    {
      id,
      "data-flip-card-side": isUp ? "up" : "down",
      "data-turning": turning,
      inert: isUp ? undefined : isInert,
      "aria-hidden": isUp ? undefined : true,
    },
  );
  return <SideContext.Provider value={name}>{element}</SideContext.Provider>;
}

export type FlipCardFrontProps = PartProps<"div">;

/** The side one sees first. It looks like a Card and holds Card's parts. */
export const FlipCardFront = forwardRef<HTMLElement, FlipCardFrontProps>(
  function FlipCardFront(props, ref) {
    return useSide("front", props, ref, "FlipCardFront");
  },
);

export type FlipCardBackProps = PartProps<"div">;

/** The other side, a Card too. */
export const FlipCardBack = forwardRef<HTMLElement, FlipCardBackProps>(
  function FlipCardBack(props, ref) {
    return useSide("back", props, ref, "FlipCardBack");
  },
);

export type FlipCardTriggerProps = ButtonProps;

/**
 * A Button that turns the card: on the front it shows the back, on the back the front. The focus goes
 * with it, to the other side's trigger. Name what comes: "Show details", "Back to the front".
 */
export const FlipCardTrigger = forwardRef<HTMLElement, FlipCardTriggerProps>(
  function FlipCardTrigger({ onClick, onKeyDown, ...props }, ref) {
    const { press } = useFlipCard("FlipCardTrigger");
    const from = useContext(SideContext);
    return (
      <Button
        ref={ref}
        data-flip-card-trigger=""
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) press(from, event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          // A key that is held clicks over and over, and the card would never come to rest.
          if (event.repeat && event.key === "Enter") event.preventDefault();
        }}
      />
    );
  },
);

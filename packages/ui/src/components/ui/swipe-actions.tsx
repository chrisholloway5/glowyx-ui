"use client";

import { cn } from "cn";
import { EllipsisIcon } from "lucide-react";
import {
  Children,
  type CSSProperties,
  createContext,
  Fragment,
  forwardRef,
  isValidElement,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  version,
} from "react";
import { useClickOutside } from "../../hooks/use-click-outside.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { type DragGestureFrame, useDragGesture } from "../../hooks/use-drag-gesture.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { type Tone, toneSurfaces } from "../../lib/tone-styles.js";
import { Button } from "./button.js";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "./context-menu.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";

export type SwipeActionsSide = "start" | "end";

/** So close to the edge of the screen a finger goes back a page, which is the system's. In px. */
const EDGE = 24;
/** So fast a drag is a throw, in px a second. */
const THROW = 400;
/** The width of an action, in rem, and how much of the row all of a side may take. */
const WIDTH = 4.5;
const SHARE = 0.8;

// React 18 hands `inert` on as it is, and React 19 takes "" for false.
const inert = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

interface SwipeActionsOptions {
  /** Turns the swipe and both menus off, as while rows are being chosen. Default `false`. */
  disabled?: boolean | undefined;
  /**
   * How much of the actions has to show for them to stay open when the finger lifts, from 0 to 1. A
   * throw opens them sooner. Default `0.4`.
   */
  threshold?: number | undefined;
  /** Whether a swipe over most of the row runs the action with `full`. Default `true`. */
  fullSwipe?: boolean | undefined;
  /**
   * The same actions in a menu, for everybody who can't swipe. `true` is a button where there is a
   * mouse, and a menu under the right button and a long press. `"button"` is only the button, on every
   * screen, and leaves the right button to the browser. With `false` your row needs another way to
   * each action. Default `true`.
   */
  menu?: boolean | "button" | undefined;
  /** The name of the menu's button. Default `"Actions for Message from Ana Silva"`. */
  menuLabel?: ((label: string) => string) | undefined;
}

interface Group {
  options: SwipeActionsOptions;
  /** This row has opened, and closes the one before. */
  opened: (close: () => void) => () => void;
  /** Adds a row. The function it returns takes it out, and hands on the focus that was in it. */
  join: (row: HTMLElement, hasFocus: () => boolean) => () => void;
}

const GroupContext = createContext<Group | null>(null);

/** An action is drawn twice: behind the row, and as an entry of the menu. */
interface Place {
  inMenu: boolean;
  run: (action: () => void, removes: boolean) => void;
}

const PlaceContext = createContext<Place | null>(null);

/** How many actions there are, also inside fragments. A component of your own counts as one. */
function countOf(node: ReactNode): number {
  let count = 0;
  for (const child of Children.toArray(node)) {
    const inside = isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment;
    count += inside ? countOf(child.props.children) : 1;
  }
  return count;
}

/** How far the row is from its place, in px to the right, also while it is on its way. */
const shiftOf = (root: HTMLElement, row: HTMLElement) =>
  row.getBoundingClientRect().left -
  root.getBoundingClientRect().left -
  root.clientLeft -
  row.offsetLeft;

const isMirrored = (element: Element) => getComputedStyle(element).direction === "rtl";

const nameOf = (label: string) => `Actions for ${label}`;

export interface SwipeActionsOwnProps extends SwipeActionsOptions {
  /** What the row is, such as "Message from Ana Silva". The menu's button is named after it. */
  label: string;
  /** The actions that a swipe towards the end brings out: a SwipeAction, or some in a fragment. */
  start?: ReactNode | undefined;
  /** The actions that a swipe towards the start brings out. */
  end?: ReactNode | undefined;
  /** Which side is open, when you hold it yourself. */
  open?: SwipeActionsSide | null | undefined;
  /** Which side is open at first. Default `null`. */
  defaultOpen?: SwipeActionsSide | null | undefined;
  onOpenChange?: ((open: SwipeActionsSide | null) => void) | undefined;
  /** The row. */
  children?: ReactNode | undefined;
}

export type SwipeActionsProps = SwipeActionsOwnProps &
  Omit<PartProps<"div">, keyof SwipeActionsOwnProps>;

/** A row with actions behind it, which a swipe brings out. A menu has the same ones for everybody else. */
export const SwipeActions = forwardRef<HTMLElement, SwipeActionsProps>(function SwipeActions(
  {
    label,
    start,
    end,
    children,
    open,
    defaultOpen = null,
    onOpenChange,
    disabled: disabledProp,
    threshold: thresholdProp,
    fullSwipe: fullSwipeProp,
    menu: menuProp,
    menuLabel: menuLabelProp,
    ...props
  },
  ref,
) {
  const group = useContext(GroupContext);
  const options = group?.options ?? {};
  const disabled = disabledProp ?? options.disabled ?? false;
  const threshold = thresholdProp ?? options.threshold ?? 0.4;
  const fullSwipe = fullSwipeProp ?? options.fullSwipe ?? true;
  const menu = menuProp ?? options.menu ?? true;
  const name = (menuLabelProp ?? options.menuLabel ?? nameOf)(label);

  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(ref, root);
  const row = useRef<HTMLDivElement>(null);
  const sides = { start: useRef<HTMLDivElement>(null), end: useRef<HTMLDivElement>(null) };
  const button = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();

  const [side, setSide] = useControllableState<SwipeActionsSide | null>({
    value: open,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  /** The row is out of its place, or on its way back. */
  const [isAway, setAway] = useState(side !== null);
  /** The side whose full action runs if the finger lifts now. */
  const [armed, setArmed] = useState<SwipeActionsSide | null>(null);
  const [isMenuOpen, setMenuOpen] = useState(false);
  /** Counted up when the row is let go, also when no other side is open after that. */
  const [releases, setReleases] = useState(0);

  // Counted in the page after the first time: a component of yours may draw no action, or two.
  const guess = { start: countOf(start), end: countOf(end) };
  const [counted, setCounted] = useState(guess);
  const [guessed, setGuessed] = useState(guess);
  if (guess.start !== guessed.start || guess.end !== guessed.end) {
    setGuessed(guess);
    setCounted(guess);
  }
  useIsomorphicLayoutEffect(() => {
    const real = {
      start: sides.start.current?.childElementCount ?? 0,
      end: sides.end.current?.childElementCount ?? 0,
    };
    if (real.start !== counted.start || real.end !== counted.end) setCounted(real);
  });

  const close = useStableCallback(() => {
    setArmed(null);
    setSide(null);
    setReleases((count) => count + 1);
  });

  // An action that has gone back behind the row can't keep the focus. Only now, as the button can't take
  // it while the row is out at the start.
  useIsomorphicLayoutEffect(() => {
    const focused = root.current?.ownerDocument.activeElement;
    if (side || !focused?.closest("[data-slot=swipe-actions-side]")) return;
    if (root.current?.contains(focused)) button.current?.focus({ preventScroll: true });
  }, [side]);

  // ---- The drag.

  const press = useRef({ isFinger: false, isAtEdge: false });
  const drag = useRef<{
    from: number;
    mirror: 1 | -1;
    width: number;
    sizes: Record<SwipeActionsSide, number>;
    full: Record<SwipeActionsSide, HTMLElement | null>;
  } | null>(null);
  /** What the row is settling from. A drag in the meantime makes it another one. */
  const settling = useRef(0);

  const onStart = () => {
    const from = root.current;
    const moved = row.current;
    if (!from || !moved || press.current.isAtEdge) return;
    const width = moved.offsetWidth;
    // The same sum as in the CSS: at rest the actions aren't drawn, and have no size.
    const rem = Number.parseFloat(getComputedStyle(moved.ownerDocument.documentElement).fontSize);
    const sizeOf = (count: number) => Math.min(count * WIDTH * rem, width * SHARE);
    const fullOf = (which: SwipeActionsSide) =>
      fullSwipe
        ? (sides[which].current?.querySelector<HTMLElement>(":scope > [data-full]:enabled") ?? null)
        : null;
    const mirror = isMirrored(moved) ? -1 : 1;
    drag.current = {
      from: shiftOf(from, moved) * mirror,
      mirror,
      width,
      sizes: { start: sizeOf(counted.start), end: sizeOf(counted.end) },
      full: { start: fullOf("start"), end: fullOf("end") },
    };
    settling.current++;
    setAway(true);
  };

  /** Where the row goes for a finger there: towards the end is more than 0. */
  const placeAt = ({ dx }: DragGestureFrame) => {
    if (!drag.current) return { at: 0, armed: null };
    const { from, mirror, width, sizes, full } = drag.current;
    const wanted = from + dx * mirror;
    const to: SwipeActionsSide = wanted > 0 ? "start" : "end";
    const size = sizes[to];
    if (size === 0) return { at: 0, armed: null };
    const far = Math.abs(wanted);
    // Past the actions it gives way only a little, unless there is something to be had there.
    const at = full[to] ? Math.min(far, width) : Math.min(far, size + (far - size) / 5);
    // Most of the row, but no longer way than an arm on a wide screen.
    const mark = Math.min(Math.max(width * 0.6, size + 48), size + 240, width * 0.95);
    return { at: Math.sign(wanted) * at, armed: full[to] && far >= mark ? to : null };
  };

  const onMove = (frame: DragGestureFrame) => {
    if (!drag.current || !row.current) return;
    const { at, armed: next } = placeAt(frame);
    row.current.style.translate = `${at * drag.current.mirror}px`;
    if (next === armed) return;
    setArmed(next);
    if (next && press.current.isFinger) navigator.vibrate?.(10);
  };

  const onEnd = (frame: DragGestureFrame) => {
    const { current } = drag;
    if (!current) return;
    const { at, armed: ready } = placeAt(frame);
    drag.current = null;
    const { sizes, full, mirror } = current;
    const chosen = ready && !frame.canceled ? full[ready] : null;
    if (chosen) {
      // As a press on it, so that there is one way only for an action to run.
      chosen.click();
      return;
    }
    const to: SwipeActionsSide = at > 0 ? "start" : "end";
    const speed = frame.vx * mirror;
    // Going back from an open side counts the same way from there.
    const enough = side === to ? 1 - threshold : threshold;
    const stays =
      Math.abs(speed) >= THROW ? speed > 0 === at > 0 : Math.abs(at) >= enough * sizes[to];
    const next = at !== 0 && stays ? to : null;
    setArmed(null);
    if (!frame.canceled && next !== side) setSide(next);
    setReleases((count) => count + 1);
  };

  const hasActions = counted.start + counted.end > 0;
  useDragGesture(row, {
    threshold: 10,
    disabled: disabled || isMenuOpen || !hasActions,
    onStart,
    onMove,
    onEnd,
  });

  // From where the finger let go, the row goes to where it belongs by the transition in its classes.
  useIsomorphicLayoutEffect(() => {
    const moved = row.current;
    if (!moved || drag.current) return;
    moved.style.translate = "";
    const turn = ++settling.current;
    if (side) {
      setAway(true);
      return;
    }
    const running = moved.getAnimations?.() ?? [];
    if (running.length === 0) {
      setAway(false);
      return;
    }
    // One that is broken off says so by failing.
    void Promise.allSettled(running.map(({ finished }) => finished)).then(() => {
      if (turn === settling.current) setAway(false);
    });
  }, [side, releases]);

  // ---- What closes it.

  useClickOutside(root, close, { enabled: side !== null });
  useEffect(() => {
    const page = root.current?.ownerDocument;
    if (!side || !page) return undefined;
    const stop = new AbortController();
    const listen = { capture: true, signal: stop.signal };
    page.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape" || event.isComposing) return;
        event.preventDefault();
        // It closes the row, and not the dialog around it.
        event.stopPropagation();
        close();
      },
      listen,
    );
    page.addEventListener(
      "scroll",
      ({ target }) => {
        if ((target as Node).contains(root.current)) close();
      },
      listen,
    );
    return () => stop.abort();
  }, [side, close]);
  const { opened, join } = group ?? {};
  useEffect(() => (side && opened ? opened(close) : undefined), [side, opened, close]);

  // ---- An action.

  /** Runs the action of a row that is folding, once. */
  const leaving = useRef<(() => void) | null>(null);
  // The row may go before it has folded. What was asked for still counts.
  useEffect(() => () => leaving.current?.(), []);

  const run = useStableCallback((action: () => void, removes: boolean) => {
    const outer = root.current;
    const moved = row.current;
    // Pressed twice, a row goes once.
    if (leaving.current) return;
    const finish = () => {
      if (leaving.current !== finish) return;
      leaving.current = null;
      action();
      close();
    };
    leaving.current = finish;
    if (!removes || reduced || !outer?.animate || !moved) {
      finish();
      return;
    }
    settling.current++;
    setAway(true);
    const shift = shiftOf(outer, moved);
    const gap = Number.parseFloat(getComputedStyle(outer.parentElement ?? outer).rowGap) || 0;
    const motions: Animation[] = [];
    if (shift !== 0) {
      const out = `${Math.sign(shift) * moved.offsetWidth}px`;
      motions.push(
        moved.animate(
          { translate: [`${shift}px`, out] },
          { duration: 150, easing: "ease-out", fill: "forwards" },
        ),
      );
    }
    const fold = outer.animate(
      {
        height: [`${outer.offsetHeight}px`, "0px"],
        minHeight: "0px",
        paddingBlock: "0px",
        borderBlockWidth: "0px",
        marginBlock: `0px ${-gap}px`,
      },
      { delay: shift === 0 ? 0 : 100, duration: 200, easing: "ease-in-out", fill: "forwards" },
    );
    motions.push(fold);
    const over = () => {
      finish();
      // A row that is still there after all comes back.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          for (const motion of motions) motion.cancel();
        }),
      );
    };
    fold.finished.then(over, over);
  });

  // ---- The focus of a row that goes.

  /** From when the menu opens until the focus is back from it. */
  const menuHadFocus = useRef(false);
  const back = useRef<AbortController | null>(null);
  useIsomorphicLayoutEffect(() => {
    const element = root.current;
    if (!element || !join) return undefined;
    return join(
      element,
      () => menuHadFocus.current || element.contains(element.ownerDocument.activeElement),
    );
  }, [join]);
  const menuProps = {
    onOpenChange: (isOpen: boolean) => {
      setMenuOpen(isOpen);
      if (isOpen) {
        back.current?.abort();
        menuHadFocus.current = true;
        if (side) close();
      }
    },
    onOpenChangeComplete: (isOpen: boolean) => {
      const page = root.current?.ownerDocument;
      if (isOpen || !page) return;
      const stop = new AbortController();
      back.current = stop;
      const over = () => {
        menuHadFocus.current = false;
        stop.abort();
      };
      // The button gets it a moment after the menu is gone. A row that goes in that moment had it, too.
      const { activeElement, body } = page;
      if (activeElement === body || activeElement?.closest("[role=menu]")) {
        page.addEventListener("focusin", over, { signal: stop.signal });
      } else over();
    },
  };

  // ---- Drawn.

  const behind = useMemo<Place>(() => ({ inMenu: false, run }), [run]);
  const listed = useMemo<Place>(() => ({ inMenu: true, run }), [run]);
  const entries = (
    <PlaceContext.Provider value={listed}>
      {start}
      {end}
    </PlaceContext.Provider>
  );
  const drawSide = (which: SwipeActionsSide, actions: ReactNode) => (
    <div
      ref={sides[which]}
      data-slot="swipe-actions-side"
      data-side={which}
      data-armed={armed === which ? "" : undefined}
      className={cn(
        "group/side absolute inset-y-0 w-full print:hidden",
        which === "start" ? "end-full justify-end" : "start-full",
        isAway && "flex",
      )}
      // Out of sight they would still make the page wider.
      hidden={!isAway}
      style={
        {
          "--swipe-action": `min(${WIDTH}rem, ${SHARE * 100}% / ${Math.max(1, counted[which])})`,
        } as CSSProperties
      }
      {...(side === which ? undefined : inert)}
    >
      <PlaceContext.Provider value={behind}>{actions}</PlaceContext.Provider>
    </div>
  );
  const rowProps = {
    "data-slot": "swipe-actions-row",
    className: cn(
      "relative flex flex-auto items-center transition-[translate] duration-200 ease-out data-dragging:transition-none motion-reduce:transition-none",
      side === "start" && "translate-x-(--swipe-start) rtl:-translate-x-(--swipe-start)",
      side === "end" && "-translate-x-(--swipe-end) rtl:translate-x-(--swipe-end)",
      // A long press opens the menu, and would mark a word as well.
      menu === true && !disabled && "pointer-coarse:select-none",
    ),
    style: {
      "--swipe-start": `min(${counted.start * WIDTH}rem, ${SHARE * 100}%)`,
      "--swipe-end": `min(${counted.end * WIDTH}rem, ${SHARE * 100}%)`,
    } as CSSProperties,
    children: (
      <>
        {drawSide("start", start)}
        <div
          data-slot="swipe-actions-content"
          className="min-w-0 flex-1"
          onClickCapture={(event) => {
            // A key on a link in the row has no count, and opens it as ever.
            if (!side || event.detail === 0) return;
            event.preventDefault();
            event.stopPropagation();
            close();
          }}
        >
          {children}
        </div>
        {menu !== false && hasActions && (
          <Menu disabled={disabled} {...menuProps}>
            <MenuTrigger
              ref={button}
              aria-label={name}
              onClick={(event) => event.stopPropagation()}
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  data-slot="swipe-actions-menu"
                  className={cn(
                    "me-2 shrink-0 text-muted-foreground print:hidden",
                    // Where there are only fingers a long press opens it. The button is still there for
                    // screen readers and keyboards.
                    menu === true && "not-any-pointer-fine:not-focus-visible:sr-only",
                    // Then it is past the other end, where nobody would see the focus on it.
                    side === "start" && "invisible transition-[visibility] duration-200",
                  )}
                />
              }
            >
              <EllipsisIcon aria-hidden="true" />
            </MenuTrigger>
            <MenuContent align="end" aria-label={name}>
              {entries}
            </MenuContent>
          </Menu>
        )}
        {drawSide("end", end)}
      </>
    ),
  };

  return usePart(
    "div",
    "swipe-actions",
    cn("relative flex flex-col", isAway && "overflow-clip"),
    {
      ...props,
      children:
        menu === true ? (
          <ContextMenu disabled={disabled || !hasActions} {...menuProps}>
            <ContextMenuTrigger ref={row} {...rowProps} />
            <ContextMenuContent aria-label={name}>{entries}</ContextMenuContent>
          </ContextMenu>
        ) : (
          <div ref={row} {...rowProps} />
        ),
    },
    merged,
    {
      "data-open": side ?? undefined,
      onPointerDownCapture: ({ pointerType, clientX }: PointerEvent<HTMLElement>) => {
        const isFinger = pointerType === "touch";
        const isAtEdge = clientX < EDGE || clientX > window.innerWidth - EDGE;
        press.current = { isFinger, isAtEdge: isFinger && isAtEdge };
      },
    },
  );
});

export interface SwipeActionOwnProps {
  /** One or two short words, such as "Archive". */
  label: string;
  /** An icon beside them. */
  icon?: ReactNode | undefined;
  /** Default `"default"`. The menu shows only `"error"`, in red. */
  tone?: Tone | undefined;
  /** Called once, whichever way it was chosen. */
  onAction?: (() => void) | undefined;
  /** A swipe over most of the row runs it. For one action on each side. Default `false`. */
  full?: boolean | undefined;
  /**
   * The row goes with it: it slides out and folds first, in 300ms, and then `onAction` is called, which
   * has to take the row out at once. Default `false`.
   */
  removes?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
}

export type SwipeActionProps = SwipeActionOwnProps &
  Omit<PartProps<"button">, keyof SwipeActionOwnProps | "children">;

/** One action, behind the row and in its menu. A ref and other props go to the button behind the row. */
export const SwipeAction = forwardRef<HTMLElement, SwipeActionProps>(function SwipeAction(
  { label, icon, tone = "default", onAction, full = false, removes = false, disabled, ...props },
  ref,
) {
  const place = useContext(PlaceContext);
  if (!place) {
    throw new Error("Glowyx UI: a SwipeAction goes in `start` or `end` of SwipeActions.");
  }
  const onClick = (event: MouseEvent) => {
    // The row may open something when it is pressed.
    event.stopPropagation();
    place.run(() => onAction?.(), removes);
  };
  const block = usePart(
    "button",
    "swipe-action",
    cn(
      "relative box-border flex w-(--swipe-action) shrink-0 cursor-(--glowyx-cursor-action,pointer) select-none flex-col items-center justify-center gap-1 rounded-none p-1 font-medium text-xs transition-[width,padding] duration-150 motion-reduce:transition-none",
      toneSurfaces.solid[tone],
      "not-first:border-s-current/20",
      "focus-visible:z-1 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-current focus-visible:ring-inset",
      "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:[&>*]:opacity-50",
      // The outermost one fills what a longer swipe leaves open.
      "after:absolute after:-inset-y-px after:hidden after:w-screen after:bg-inherit after:content-['']",
      "group-data-[side=start]/side:after:end-full group-data-[side=end]/side:after:start-full",
      "group-data-[side=start]/side:first:after:block group-data-[side=end]/side:last:after:block",
      // Past the mark the full one stands alone at the row's edge.
      full
        ? "group-data-armed/side:after:block"
        : "group-data-armed/side:w-0 group-data-armed/side:overflow-hidden group-data-armed/side:border-0 group-data-armed/side:p-0 group-data-armed/side:after:hidden!",
    ),
    {
      ...props,
      children: (
        <>
          {icon && (
            <span
              data-slot="swipe-action-icon"
              aria-hidden="true"
              className={cn(
                "transition-[scale] duration-150 motion-reduce:transition-none [&_svg:not([class*='size-'])]:size-5",
                full && "group-data-armed/side:scale-125",
              )}
            >
              {icon}
            </span>
          )}
          <span
            data-slot="swipe-action-label"
            className="wrap-anywhere line-clamp-2 max-w-full leading-tight"
          >
            {label}
          </span>
        </>
      ),
    },
    ref,
    { type: "button", disabled, "data-tone": tone, "data-full": full ? "" : undefined, onClick },
  );
  if (!place.inMenu) return block;
  return (
    <MenuItem
      variant={tone === "error" ? "destructive" : "default"}
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
      {label}
    </MenuItem>
  );
});

export interface SwipeActionsGroupProps extends SwipeActionsOptions {
  /** The list, with the rows somewhere in it. */
  children?: ReactNode | undefined;
}

/**
 * Keeps one row open at a time, takes the settings for all of them, and hands the focus of a row that
 * goes to the next one. Draws nothing.
 */
export function SwipeActionsGroup({
  children,
  disabled,
  threshold,
  fullSwipe,
  menu,
  menuLabel,
}: SwipeActionsGroupProps): ReactElement {
  const closeLast = useRef<(() => void) | null>(null);
  const opened = useCallback((close: () => void) => {
    if (closeLast.current !== close) closeLast.current?.();
    closeLast.current = close;
    return () => {
      if (closeLast.current === close) closeLast.current = null;
    };
  }, []);

  const rows = useRef(new Set<HTMLElement>());
  const join = useCallback((row: HTMLElement, hasFocus: () => boolean) => {
    rows.current.add(row);
    return () => {
      // The row is still in the page here, and gone in a moment.
      const hadFocus = hasFocus();
      const all = hadFocus ? [...rows.current] : [];
      rows.current.delete(row);
      if (!hadFocus) return;
      all.sort((a, b) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      );
      const at = all.indexOf(row);
      const others = [...all.slice(at + 1), ...all.slice(0, at).reverse()];
      const page = row.ownerDocument;
      queueMicrotask(() => {
        const { activeElement, body } = page;
        if (row.isConnected || (activeElement && activeElement !== body)) return;
        const next = others.find((other) => other.isConnected);
        const button = next?.querySelector<HTMLElement>("[data-slot=swipe-actions-menu]");
        (button ?? (next && tabbableIn(next)[0]))?.focus();
      });
    };
  }, []);

  const value = useMemo<Group>(
    () => ({ options: { disabled, threshold, fullSwipe, menu, menuLabel }, opened, join }),
    [disabled, threshold, fullSwipe, menu, menuLabel, opened, join],
  );
  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>;
}

"use client";

import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type FocusEvent as ReactFocusEvent,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDismissed } from "../../hooks/use-dismissed.js";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useInView } from "../../hooks/use-in-view.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { isEditable } from "../../lib/hotkey.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { isFocusable } from "../../lib/tabbable.js";
import { Button, type ButtonProps } from "./button.js";

/** What a FloatingCard waits for. With several, the first that comes true. */
export interface FloatingCardMoment {
  /** So many seconds after the card is in the page. */
  seconds?: number | undefined;
  /** How far the page has been scrolled, from 0 to 1. A page that doesn't scroll has been seen whole. */
  scrolled?: number | undefined;
  /** An element that has come into view, such as the end of an article. */
  element?: RefObject<Element | null> | undefined;
}

export interface FloatingCardDetails {
  /** `moment`: it came by itself. The others say how somebody closed it. */
  reason: "moment" | "close-press" | "escape-key" | "action-press";
  /** The browser's event, when there was one. */
  event: Event | undefined;
}

export interface FloatingCardOwnProps {
  /** The corner or the edge it stands at. Default `"bottom-end"`. */
  position?: "bottom-end" | "bottom-start" | "bottom-center" | "top-end" | "top-start" | undefined;
  /**
   * The picture above the text, or small at its start. On a phone it is always small. Default
   * `"stacked"`.
   */
  layout?: "stacked" | "inline" | undefined;
  /** 18 or 22rem wide. A phone's width is filled with either. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /**
   * `fixed` in the window, or `absolute` in the corner of a positioned box around it, where it takes no
   * notice of other cards and bars. Default `"fixed"`.
   */
  strategy?: "fixed" | "absolute" | undefined;
  /** Whether it is open, when you decide that. It then waits for nothing. */
  open?: boolean | undefined;
  /** `true` shows it from the start, `false` never by itself. Without it, it waits for its moment. */
  defaultOpen?: boolean | undefined;
  /** Called when it comes and when somebody closes it, with the reason. */
  onOpenChange?: ((open: boolean, details: FloatingCardDetails) => void) | undefined;
  /** What it waits for. Never less than until the page is 3 seconds old. Default: only that. */
  showAfter?: FloatingCardMoment | undefined;
  /**
   * The key under which this browser remembers that it was closed. Without it, it comes again on the
   * next page.
   */
  rememberAs?: string | undefined;
  /** With another version it comes again, also to those who closed the last one. */
  version?: string | number | undefined;
  /** After so many days it comes again. Default: never. */
  days?: number | undefined;
  /** Whether a press on a button or link in FloatingCardActions closes it. Default `false`. */
  closeOnAction?: boolean | undefined;
  /** Names it for screen readers when it has no FloatingCardTitle. */
  label?: string | undefined;
}

export type FloatingCardProps = FloatingCardOwnProps & PartProps<"section">;

interface Card {
  layout: "stacked" | "inline";
  closeOnAction: boolean;
  titleId: string;
  setTitleId: (id: string) => void;
  close: (reason: FloatingCardDetails["reason"], event: Event) => void;
}

const CardContext = createContext<Card | null>(null);

function useCard(part: string): Card {
  const card = useContext(CardContext);
  if (!card) throw new Error(`Glowyx UI: ${part} must be inside a FloatingCard.`);
  return card;
}

/** The youngest a page may be, in milliseconds. Before that people don't know yet where they are. */
const SETTLED = 3000;
/** How often a waiting card looks whether its moment has come. */
const LOOK = 500;

/** The cards that have been on the screen since their page was opened. */
const seen = new Set<string>();

/** Whether nobody writes, has a question to answer, or is away in another tab. */
function isCalm(): boolean {
  if (document.visibilityState === "hidden" || isEditable(document.activeElement)) return false;
  return ![...document.querySelectorAll("[role=dialog],[role=alertdialog],dialog[open]")].some(
    (dialog) =>
      dialog.getAttribute("aria-hidden") !== "true" &&
      // Many wait in the page unseen, such as a cookie banner that was answered. Safari 17.3 can't tell.
      (dialog.checkVisibility?.({ visibilityProperty: true }) ?? !dialog.closest("[hidden]")),
  );
}

function scrolledShare(): number {
  const page = document.scrollingElement ?? document.documentElement;
  const room = page.scrollHeight - window.innerHeight;
  // A pixel more: a zoomed page may stop a part of one before its end.
  return room > 0 ? (page.scrollTop + 1) / room : 1;
}

/** How much of the window a phone's keyboard covers while somebody writes, in pixels. */
function useKeyboard(active: boolean): number {
  const [covered, setCovered] = useState(0);
  useEffect(() => {
    const view = window.visualViewport;
    if (!active || !view) return;
    const look = () => {
      // The scale is that of pinching, which makes the view smaller too.
      const isUp = view.height * view.scale < window.innerHeight * 0.75;
      const under = window.innerHeight - view.offsetTop - view.height;
      setCovered(isUp && isEditable(document.activeElement) ? Math.max(1, Math.round(under)) : 0);
    };
    look();
    const events = ["resize", "scroll"] as const;
    for (const name of events) view.addEventListener(name, look);
    document.addEventListener("focusin", look);
    return () => {
      for (const name of events) view.removeEventListener(name, look);
      document.removeEventListener("focusin", look);
    };
  }, [active]);
  return active ? covered : 0;
}

const baseClasses = cn(
  "z-40 grid grid-cols-1 content-start overflow-y-auto overscroll-contain rounded-(--glowyx-floating-card-radius,--theme(--radius-lg)) border border-border bg-popover p-(--glowyx-floating-card-pad,--spacing(4)) text-popover-foreground text-sm wrap-break-word",
  popupClasses.shadow,
  // A hairline of light along the top, in dark mode only.
  "inset-shadow-[0_1px_0_color-mix(in_oklab,var(--foreground)_calc(var(--glow-dark,0)*16%),transparent)]",
  // What gets the focus by keyboard stops clear of the edge, with its ring.
  "scroll-py-4 [scrollbar-color:var(--input)_transparent]",
  "[&:has(>[data-slot=floating-card-close])>[data-slot=floating-card-title]]:pe-9",
  "transition-[opacity,translate] duration-150 ease-out starting:opacity-0 data-ending-style:opacity-0",
  "motion-reduce:starting:translate-y-0 motion-reduce:data-ending-style:translate-y-0",
  "data-ending-style:pointer-events-none",
  // At most a third of a phone's screen, which is for the page.
  "my-4 max-h-[calc(100dvh-2rem)] max-sm:inset-x-2 max-sm:my-2 max-sm:max-h-[33dvh] sm:max-w-[calc(100%-2rem)]",
);

const sideClasses = {
  top: "starting:translate-x-0 starting:-translate-y-2 data-ending-style:-translate-y-2",
  bottom: "starting:translate-x-0 starting:translate-y-2 data-ending-style:translate-y-2",
};

const strategyClasses = {
  // The larger one: a bar at the edge covers the strip that a phone keeps for itself.
  fixed: {
    top: "fixed top-[max(var(--glowyx-inset-before,0px),env(safe-area-inset-top,0px))]",
    bottom:
      "fixed bottom-[max(var(--glowyx-inset-before,0px),env(safe-area-inset-bottom,0px),var(--glowyx-floating-card-keyboard,0px))]",
  },
  absolute: { top: "absolute top-0", bottom: "absolute bottom-0" },
};

const alignClasses = {
  start: "sm:start-0 sm:mx-4",
  end: "sm:end-0 sm:mx-4",
  center: "sm:inset-x-0 sm:mx-auto",
};

const sizeClasses = {
  sm: "sm:w-(--glowyx-floating-card-width,--spacing(72))",
  md: "sm:w-(--glowyx-floating-card-width,--spacing(88))",
};

/** The text goes beside a picture. The cross is left out: a place in the grid would hold it there. */
const besidePicture = {
  inline:
    "has-[>[data-slot=floating-card-media]]:grid-cols-[auto_minmax(0,1fr)] has-[>[data-slot=floating-card-media]]:[&>:not([data-slot=floating-card-media],[data-slot=floating-card-close])]:col-start-2",
  stacked:
    "max-sm:has-[>[data-slot=floating-card-media]]:grid-cols-[auto_minmax(0,1fr)] max-sm:has-[>[data-slot=floating-card-media]]:[&>:not([data-slot=floating-card-media],[data-slot=floating-card-close])]:col-start-2",
};

/**
 * A small card in a corner, for news or a question. It leaves the page in use: the focus stays where it
 * is, and it waits until nobody is writing or answering a dialog. Of several only one comes. Put it at
 * the end of the page, where the Tab key reaches it last.
 */
export const FloatingCard = forwardRef<HTMLElement, FloatingCardProps>(function FloatingCard(
  {
    position = "bottom-end",
    layout = "stacked",
    size = "md",
    strategy = "fixed",
    open: openProp,
    defaultOpen,
    onOpenChange,
    showAfter = {},
    rememberAs,
    version,
    days,
    closeOnAction = false,
    label,
    ...props
  },
  ref,
) {
  const id = useId();
  const [titleId, setTitleId] = useState(id);
  const [side, align] = position.split("-") as ["top" | "bottom", "start" | "end" | "center"];
  const isFixed = strategy === "fixed";

  const { dismissed, known, dismiss } = useDismissed(rememberAs, { version, days });
  const [wanted, setOpen] = useControllableState<boolean, [FloatingCardDetails]>({
    value: openProp,
    defaultValue: defaultOpen ?? false,
    onValueChange: onOpenChange,
    name: "open",
  });
  const isOpen = wanted && known && !dismissed;

  // It comes by itself once at most, and not at all when the app has said how it stands.
  const [isOver, setIsOver] = useState(openProp !== undefined || defaultOpen !== undefined);
  const nowhere = useRef<Element | null>(null);
  const { seconds, scrolled, element } = showAfter;
  const reached = useInView(element ?? nowhere, { once: true }) && element !== undefined;
  const asksNothing = seconds === undefined && scrolled === undefined && element === undefined;
  const waits = !isOver && known && !dismissed;
  const since = useRef<number | undefined>(undefined);

  const come = useStableCallback(() => {
    setIsOver(true);
    // Another one was here first. This one waits for the next page, not for that one to close.
    if (isFixed && seen.size > 0) return;
    if (isFixed) seen.add(id);
    setOpen(true, { reason: "moment", event: undefined });
  });
  useEffect(() => {
    if (!waits) return;
    since.current ??= performance.now();
    const start = since.current;
    // One clock instead of a listener for each thing it waits for, and for each that holds it back.
    const timer = setInterval(() => {
      const now = performance.now();
      const isDue =
        asksNothing ||
        reached ||
        (seconds !== undefined && now - start >= seconds * 1000) ||
        (scrolled !== undefined && scrolledShare() >= scrolled);
      if (isDue && now >= SETTLED && isCalm()) come();
    }, LOOK);
    return () => clearInterval(timer);
  }, [waits, asksNothing, reached, seconds, scrolled, come]);

  useEffect(() => {
    if (isOpen && isFixed) seen.add(id);
  }, [isOpen, isFixed, id]);
  useEffect(() => () => void seen.delete(id), [id]);

  const [phase, setPhase] = useState<"closed" | "open" | "closing">(isOpen ? "open" : "closed");
  if (isOpen && phase !== "open") setPhase("open");
  if (!isOpen && phase === "open") setPhase("closing");
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    if (phase !== "closing") return;
    let isCurrent = true;
    const moving = card.current?.getAnimations?.() ?? [];
    Promise.allSettled(moving.map(({ finished }) => finished)).then(() => {
      if (isCurrent) setPhase("closed");
    });
    return () => {
      isCurrent = false;
    };
  }, [phase]);

  /** What had the focus before it came into the card. */
  const cameFrom = useRef<HTMLElement | null>(null);
  // Before the card leaves the page: the focus in it would be nowhere after that.
  useIsomorphicLayoutEffect(() => {
    const box = card.current;
    const active = box && (box.getRootNode() as Document | ShadowRoot).activeElement;
    if (isOpen || !active || !box.contains(active)) return;
    const from = cameFrom.current;
    if (from?.isConnected && isFocusable(from)) from.focus({ preventScroll: true });
    else (active as HTMLElement).blur();
  }, [isOpen]);

  const { announce, region } = useAnnounce();
  const wasOpen = useRef(isOpen);
  useEffect(() => {
    if (wasOpen.current === isOpen) return;
    wasOpen.current = isOpen;
    const title = card.current?.querySelector("[data-slot=floating-card-title]");
    announce(isOpen ? (label ?? title?.textContent ?? "") : "");
  }, [isOpen, label, announce]);

  const close = useStableCallback((reason: FloatingCardDetails["reason"], event: Event) => {
    setOpen(false, { reason, event });
    if (rememberAs) dismiss();
  });
  const context = useMemo(
    () => ({ layout, closeOnAction, titleId, setTitleId, close }),
    [layout, closeOnAction, titleId, close],
  );

  const keyboard = useKeyboard(isOpen && isFixed);
  const [hasFocus, setHasFocus] = useState(false);
  const isAway = keyboard > 0 && !hasFocus;
  // Above the bars of the page, which have lower numbers.
  const inset = useEdgeInset(side, { active: isOpen && isFixed, order: 10 });
  const setCard = useMergedRefs<HTMLElement>(ref, card, inset);

  const { style, ...rest } = props;
  const drawn = usePart(
    "section",
    "floating-card",
    cn(
      baseClasses,
      sideClasses[side],
      strategyClasses[strategy][side],
      // On paper it would lie over each page.
      isFixed && "print:hidden",
      alignClasses[align],
      sizeClasses[size],
      besidePicture[layout],
      // Out of the way while a phone's keyboard leaves half of the screen.
      isAway && "hidden",
    ),
    {
      ...rest,
      style:
        keyboard > 0 && hasFocus
          ? { ...style, ["--glowyx-floating-card-keyboard" as string]: `${keyboard}px` }
          : style,
    },
    setCard,
    {
      "data-position": position,
      "data-layout": layout,
      "data-size": size,
      "data-ending-style": phase === "closing" ? "" : undefined,
      "aria-label": label,
      "aria-labelledby": label === undefined ? titleId : undefined,
      onFocus(event: ReactFocusEvent<HTMLElement>) {
        setHasFocus(true);
        const from = event.relatedTarget;
        if (from instanceof HTMLElement && !event.currentTarget.contains(from)) {
          cameFrom.current = from;
        }
      },
      onBlur(event: ReactFocusEvent<HTMLElement>) {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
      },
      onKeyDown(event: KeyboardEvent<HTMLElement>) {
        if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) {
          return;
        }
        // React also hands on the keys of a menu that was opened from here, and stands elsewhere.
        if (!event.currentTarget.contains(event.target as Node)) return;
        event.preventDefault();
        // It closes the card, not the dialog around it.
        event.stopPropagation();
        close("escape-key", event.nativeEvent);
      },
    },
  );

  return (
    <CardContext.Provider value={context}>
      {phase !== "closed" && drawn}
      {/* Always there, or what is said as the card comes would be missed. */}
      <span data-slot="floating-card-voice" className="fixed size-0 overflow-hidden">
        {region}
      </span>
    </CardContext.Provider>
  );
});

export type FloatingCardMediaProps = PartProps<"div">;

const smallPicture =
  "size-16 self-start overflow-hidden rounded-[calc(var(--radius)*0.6)] [grid-row:1/span_20]";

const mediaClasses = {
  inline: `${smallPicture} me-3`,
  stacked: cn(
    "overflow-hidden sm:-mx-4 sm:-mt-4 sm:mb-3.5 sm:aspect-video",
    "max-sm:me-3 max-sm:size-16 max-sm:self-start max-sm:rounded-[calc(var(--radius)*0.6)] max-sm:[grid-row:1/span_20]",
  ),
};

/** A picture or a video, which fills it. It is left out where the window is very low. */
export const FloatingCardMedia = forwardRef<HTMLDivElement, FloatingCardMediaProps>(
  function FloatingCardMedia(props, ref) {
    const { layout } = useCard("FloatingCardMedia");
    return usePart(
      "div",
      "floating-card-media",
      cn(
        "[&>*]:size-full [&>*]:rounded-none! [&_:is(img,video)]:size-full [&_:is(img,video)]:object-cover [@media(max-height:400px)]:hidden",
        mediaClasses[layout],
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type FloatingCardTitleProps = PartProps<"div">;

/** Names the card, and is said when it comes. Pass `render={<h2 />}` to put it in the page's outline. */
export const FloatingCardTitle = forwardRef<HTMLDivElement, FloatingCardTitleProps>(
  function FloatingCardTitle({ id, ...props }, ref) {
    const { titleId, setTitleId } = useCard("FloatingCardTitle");
    useIsomorphicLayoutEffect(() => {
      if (id !== undefined) setTitleId(id);
    }, [id, setTitleId]);
    return usePart(
      "div",
      "floating-card-title",
      "font-medium text-sm leading-5",
      { ...props, id: id ?? titleId },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type FloatingCardDescriptionProps = PartProps<"div">;

/** A line or two. */
export const FloatingCardDescription = forwardRef<HTMLDivElement, FloatingCardDescriptionProps>(
  function FloatingCardDescription(props, ref) {
    return usePart(
      "div",
      "floating-card-description",
      "mt-1 text-muted-foreground text-sm",
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type FloatingCardActionsProps = PartProps<"div">;

/** A row for one or two small Buttons or links. */
export const FloatingCardActions = forwardRef<HTMLDivElement, FloatingCardActionsProps>(
  function FloatingCardActions(props, ref) {
    const { closeOnAction, close } = useCard("FloatingCardActions");
    return usePart(
      "div",
      "floating-card-actions",
      "mt-3 flex flex-wrap items-center gap-2 empty:hidden",
      props,
      ref as ForwardedRef<HTMLElement>,
      {
        onClick(event: MouseEvent<HTMLElement>) {
          const pressed = (event.target as Element).closest("a,button");
          // A button that is loading takes the press, and does nothing.
          if (!closeOnAction || !pressed || pressed.getAttribute("aria-disabled") === "true")
            return;
          close("action-press", event.nativeEvent);
        },
      },
    );
  },
);

export interface FloatingCardCloseOwnProps {
  /** What the button does, for screen readers. Default `"Dismiss"`. */
  label?: string | undefined;
}

export type FloatingCardCloseProps = FloatingCardCloseOwnProps &
  Omit<ButtonProps, "aria-label" | "children">;

/** On a picture the cross brings a ground of its own. */
const onPicture = cn(
  "sm:[[data-slot=floating-card]:has(>[data-slot=floating-card-media])>&]:bg-popover",
  "sm:[[data-slot=floating-card]:has(>[data-slot=floating-card-media])>&]:text-popover-foreground",
  "sm:[[data-slot=floating-card]:has(>[data-slot=floating-card-media])>&]:shadow-sm",
  // Its ground is the card's own there.
  "forced-colors:sm:[[data-slot=floating-card]:has(>[data-slot=floating-card-media])>&]:border",
);

/** The cross in the corner. Put it last. */
export const FloatingCardClose = forwardRef<HTMLElement, FloatingCardCloseProps>(
  function FloatingCardClose({ label = "Dismiss", className, onClick, ...props }, ref) {
    const { close, layout } = useCard("FloatingCardClose");
    return (
      <Button
        ref={ref}
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        data-slot="floating-card-close"
        className={mergeClassName(
          cn(
            "absolute end-2.5 top-2.5 text-muted-foreground hover:text-foreground",
            layout === "stacked" && onPicture,
          ),
          className,
        )}
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) close("close-press", event.nativeEvent);
        }}
      >
        <XIcon aria-hidden="true" />
      </Button>
    );
  },
);

"use client";

import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  forwardRef,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDismissed } from "../../hooks/use-dismissed.js";
import { useEnterExit } from "../../hooks/use-enter-exit.js";
import { useFocusTrap } from "../../hooks/use-focus-trap.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { useSteps } from "../../hooks/use-steps.js";
import { type RectTarget, useTargetRect } from "../../hooks/use-target-rect.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { scrollToElement } from "../../lib/scroll-to.js";
import { Button, type ButtonProps } from "./button.js";
import {
  Popover,
  PopoverContent,
  type PopoverContentProps,
  PopoverDescription,
  PopoverTitle,
} from "./popover.js";
import { PopoverFooter, PopoverHeader } from "./popover-layout.js";

export interface TourStep {
  /** Its name, which stays the same when steps are put in or taken out. */
  id: string;
  /** What the light falls on: a selector, a ref, or a function that finds it. Without one the card is in the centre. */
  target?: RectTarget | undefined;
  title: ReactNode;
  content?: ReactNode | undefined;
  /** The side of the target that the card stands on, while there is room. Default "bottom". */
  side?: PopoverContentProps["side"] | undefined;
  /** Default "center". */
  align?: PopoverContentProps["align"] | undefined;
  /** The room between the target and the edge of the light, in px. Default 6. */
  padding?: number | undefined;
  /** The corners of the light, in px. Default: the target's own. */
  radius?: number | undefined;
  /** Whether the target can be used. Default `false`, or `true` with `advanceOn`. */
  interactive?: boolean | undefined;
  /** Goes on as soon as the person has pressed the target, or has changed what is in it. */
  advanceOn?: "click" | "change" | undefined;
  /** What has to happen first, such as a menu that opens or a change of the page. A promise is waited for. */
  before?: (() => unknown) | undefined;
}

export interface TourLabels {
  /** Default "Next". */
  next: string;
  /** Default "Back". */
  back: string;
  /** Next, on the last step. Default "Done". */
  done: string;
  /** Default "Skip the tour". */
  skip: string;
  /** What the card says while a step takes its time. Default "One moment". */
  wait: string;
  /** Read out with every title. Default "Step 2 of 5". */
  step: (number: number, count: number) => string;
}

export interface TourProps {
  steps: readonly TourStep[];
  /** The parts of a card of your own: a TourSpotlight and a TourContent. Default: the standard card. */
  children?: ReactNode | undefined;
  open?: boolean | undefined;
  /** Whether it begins by itself. With `rememberAs`, only for those who haven't seen it. Default `false`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** The id of the step it is at. */
  step?: string | undefined;
  /** Default: the first. */
  defaultStep?: string | undefined;
  onStepChange?: ((step: string) => void) | undefined;
  /** Called when somebody has gone through to the end. */
  onFinish?: (() => void) | undefined;
  /** Called with the id of the step at which somebody left. */
  onSkip?: ((step: string) => void) | undefined;
  /** Called for a step whose target never came. The tour goes on without it. */
  onStepMissing?: ((step: string) => void) | undefined;
  /** How long it waits for a target, in ms. Default 3000. */
  timeout?: number | undefined;
  /** The name under which the browser keeps that somebody has finished or skipped it. */
  rememberAs?: string | undefined;
  /** Another one shows the tour again to those who have seen the last. */
  version?: string | number | undefined;
  /** "dim" darkens the rest of the page and closes it off. "none" leaves the page usable. Default "dim". */
  overlay?: "dim" | "none" | undefined;
  /** Default "dots", and above ten steps "count". */
  progress?: "dots" | "count" | "bar" | "none" | undefined;
  /** How wide the card is: 16 or 20rem. Default "md". */
  size?: "sm" | "md" | undefined;
  labels?: Partial<TourLabels> | undefined;
}

const words: TourLabels = {
  next: "Next",
  back: "Back",
  done: "Done",
  skip: "Skip the tour",
  wait: "One moment",
  step: (number, count) => `Step ${number} of ${count}`,
};

export interface UseTourReturn {
  /** The step that is shown. */
  step: TourStep;
  /** Its place, from 0. */
  index: number;
  count: number;
  /** Whether the next one takes its time. */
  isPending: boolean;
  /** Goes on, and from the last step to the end. */
  next: () => void;
  back: () => void;
  skip: () => void;
  goTo: (step: string) => void;
}

interface Running extends UseTourReturn {
  open: boolean;
  /** The first step has been reached. */
  isShown: boolean;
  /** Nothing is shown yet, and the first step takes its time. */
  isStarting: boolean;
  overlay: "dim" | "none";
  progress: "dots" | "count" | "bar" | "none";
  size: "sm" | "md";
  labels: TourLabels;
  /** The target, and the lit room around it. */
  element: Element | null;
  light: DOMRect | null;
  spotlight: RefObject<HTMLDivElement | null>;
  motion: ReturnType<typeof useEnterExit>["motionProps"];
}

const TourContext = createContext<Running | null>(null);

function useRunning(part: string): Running {
  const running = useContext(TourContext);
  if (!running) throw new Error(`Glowyx UI: ${part} must be inside a Tour.`);
  return running;
}

/** For the parts of a card of your own: where the tour is, and what moves it. */
export function useTour(): UseTourReturn {
  const { step, index, count, isPending, next, back, skip, goTo } = useRunning("useTour");
  return { step, index, count, isPending, next, back, skip, goTo };
}

/** What a target names, as it is now. */
function find(target: RectTarget): Element | null {
  if (typeof target === "string") return document.querySelector(target);
  return typeof target === "function" ? target() : (target?.current ?? null);
}

/** Whether something modal is open that the tour isn't a part of. */
function isBehind(element: Element): boolean {
  if (element.closest("[inert],[aria-hidden=true]")) return true;
  const dialogs = element.ownerDocument.querySelectorAll<HTMLDialogElement>("dialog[open]");
  return [...dialogs].some((dialog) => {
    // Not in the selector: older browsers don't know the word, and would throw.
    const isModal = getComputedStyle(dialog).position === "fixed";
    return isModal && !dialog.contains(element);
  });
}

/** Turns `true` once nothing modal lies over the page any more. */
function useFreePage(mark: RefObject<Element | null>, wanted: boolean): boolean {
  const [isFree, setIsFree] = useState(false);
  useEffect(() => {
    if (!wanted) return;
    const look = () => {
      if (!mark.current || isBehind(mark.current)) return;
      changes.disconnect();
      setIsFree(true);
    };
    const changes = new MutationObserver(look);
    // In the next frame: a dialog that is open from the start needs a moment to cover the page.
    const frame = requestAnimationFrame(() => {
      changes.observe(document, {
        subtree: true,
        childList: true,
        attributeFilter: ["inert", "aria-hidden", "open"],
      });
      look();
    });
    return () => {
      cancelAnimationFrame(frame);
      changes.disconnect();
      setIsFree(false);
    };
  }, [mark, wanted]);
  return wanted && isFree;
}

/**
 * Leads people through a page, one step after the other, with a light on what it is about. Put it
 * anywhere in the part of the app that stays while the tour runs.
 */
export function Tour({
  open,
  defaultOpen = false,
  onOpenChange,
  rememberAs,
  version,
  ...props
}: TourProps) {
  const isHydrated = useHydrated();
  const seen = useDismissed(rememberAs, { version });
  const [isOpen, setIsOpen] = useControllableState({
    value: open,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  // Whoever opens it with `open` means it. Only what begins by itself asks whether it has been seen.
  const isNew = open !== undefined || !rememberAs || (seen.known && !seen.dismissed);
  const mark = useRef<HTMLSpanElement>(null);
  const isFree = useFreePage(mark, isHydrated && isOpen && isNew);
  const spotlight = useRef<HTMLDivElement>(null);
  const { mounted, motionProps } = useEnterExit(isFree, spotlight, { initial: true });
  return (
    <>
      <span ref={mark} hidden data-slot="tour" />
      {mounted && (
        <Run
          {...props}
          open={isFree}
          spotlight={spotlight}
          motion={motionProps}
          onEnd={(wasShown) => {
            if (wasShown && rememberAs) seen.dismiss();
            setIsOpen(false);
          }}
        />
      )}
    </>
  );
}

interface RunProps
  extends Omit<TourProps, "open" | "defaultOpen" | "onOpenChange" | "rememberAs" | "version">,
    Pick<Running, "open" | "spotlight" | "motion"> {
  onEnd: (wasShown: boolean) => void;
}

/** Room for a card beside the target, in px. With less on every side it would be squashed. */
const ROOM = { high: 180, wide: 300 };

/** Brings the whole target into view, clear of the bars that stick, and leaves it alone if it is. */
async function bringIntoView(element: Element): Promise<void> {
  const { top, bottom } = element.getBoundingClientRect();
  const { clientHeight } = document.documentElement;
  const isTall = bottom - top > clientHeight * 0.8;
  const isInView = top >= 0 && bottom <= clientHeight;
  await scrollToElement(element, { block: isInView ? "nearest" : isTall ? "start" : "center" });
  // The way there is only up and down. What is all in view already doesn't move.
  element.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: "instant" });
}

/** One time through. It goes with its end, so that the next one begins anew. */
function Run({
  steps,
  children,
  step: wantedStep,
  defaultStep,
  onStepChange,
  onFinish,
  onSkip,
  onStepMissing,
  timeout = 3000,
  overlay = "dim",
  progress = "dots",
  size = "md",
  labels,
  onEnd,
  open,
  spotlight,
  motion,
}: RunProps) {
  const place = useSteps({
    steps: steps.map(({ id }) => id),
    value: wantedStep,
    defaultValue: defaultStep,
    onValueChange: onStepChange,
  });
  const wanted = steps[place.index];
  /** What the card shows: the last step, until the next one's target is there and in view. */
  const [shown, setShown] = useState<{ step: TourStep; element: Element | null } | null>(null);
  const [prepared, setPrepared] = useState<string | null>(null);
  const shownId = shown?.step.id;
  const isPending = open && wanted !== undefined && wanted.id !== shownId;

  const end = (wasShown = true) => onEnd(wasShown);
  const finish = () => {
    onFinish?.();
    end();
  };
  /** Without this step: on, or back if that is where the person was going. */
  const pass = useStableCallback((id: string) => {
    onStepMissing?.(id);
    const from = steps.findIndex((each) => each.id === shownId);
    if (place.index >= from) {
      if (!place.isLast) place.next();
      else if (shown) finish();
      // Nobody has seen anything of it.
      else end(false);
    } else if (place.index > 0) place.previous();
    else if (shownId !== undefined) place.goTo(shownId);
  });

  // First what the step asks for …
  const started = useRef<string | null>(null);
  const prepare = useStableCallback(async () => {
    if (!wanted || started.current === wanted.id) return;
    const { id, before } = wanted;
    started.current = id;
    try {
      await before?.();
      if (started.current === id) setPrepared(id);
    } catch (error) {
      reportError(error);
      if (started.current === id) pass(id);
    }
  });
  const wantedId = isPending ? wanted?.id : undefined;
  useEffect(() => {
    if (wantedId === undefined) started.current = null;
    else void prepare();
  }, [wantedId, prepare]);

  // … then its target …
  const isReady = isPending && prepared === wantedId;
  const search = useTargetRect(isReady ? (wanted?.target ?? null) : null, { timeout });
  const { status, element: found } = search;
  // … then the way there. Only then does the light move.
  const arrive = useStableCallback((element: Element | null) => {
    if (!wanted) return;
    setPrepared(null);
    setShown({ step: wanted, element });
  });
  const miss = useStableCallback(() => wanted && pass(wanted.id));
  const hasTarget = !!wanted?.target;
  useEffect(() => {
    if (!isReady) return;
    if (!hasTarget) return arrive(null);
    if (status === "missing") return miss();
    if (!found) return;
    let isStale = false;
    void bringIntoView(found).then(() => {
      if (!isStale) arrive(found);
    });
    return () => {
      isStale = true;
    };
  }, [isReady, hasTarget, status, found, arrive, miss]);

  // A target that React draws anew is another element with the same name.
  const follow = () => {
    if (!shown?.element) return null;
    return shown.element.isConnected ? shown.element : find(shown.step.target ?? null);
  };
  const lit = useTargetRect(shown?.element ? follow : null, {
    timeout,
    padding: shown?.step.padding ?? 6,
  });
  // It went away while the light was on it. Right after a step "missing" may still be said of the target before
  // this one, so only one that has been lit is lost, or one that is nowhere.
  const wasLit = useRef<typeof shown>(null);
  const lose = useStableCallback(() => {
    if (wasLit.current === shown || !follow()) miss();
  });
  const isLost = open && !isPending && lit.status === "missing";
  useEffect(() => {
    if (lit.status === "found") wasLit.current = shown;
    else if (isLost) lose();
  }, [lit.status, shown, isLost, lose]);

  // As the app has it now: its words may change while they are read.
  const step = shown ? (steps.find(({ id }) => id === shownId) ?? shown.step) : wanted;
  const index = step ? steps.indexOf(step) : -1;
  const isSlow = useSteadyPending(isPending);
  const next = useStableCallback(() => {
    if (isPending) return;
    if (place.isLast) finish();
    else place.next();
  });
  const skip = useStableCallback(() => {
    if (step) onSkip?.(step.id);
    end();
  });

  const { element } = lit;
  const advanceOn = isPending ? undefined : step?.advanceOn;
  useEffect(() => {
    if (!open || !element || !advanceOn) return;
    element.addEventListener(advanceOn, next);
    return () => element.removeEventListener(advanceOn, next);
  }, [open, element, advanceOn, next]);

  if (!step) return null;
  const running: Running = {
    step,
    index,
    count: steps.length,
    isPending: isSlow && isPending,
    next,
    back: () => isPending || place.previous(),
    skip,
    goTo: place.goTo,
    open,
    isShown: shown !== null,
    isStarting: !shown && isSlow,
    overlay,
    progress: progress === "dots" && steps.length > 10 ? "count" : progress,
    size,
    labels: { ...words, ...labels },
    element,
    light: lit.rect,
    spotlight,
    motion,
  };
  return (
    <TourContext.Provider value={running}>
      {children ?? (
        <>
          <TourSpotlight />
          <TourContent />
        </>
      )}
    </TourContext.Provider>
  );
}

/** The corners of the light: the target's own, wider by the room around it. */
function cornersOf(element: Element, { radius, padding = 6 }: TourStep): string {
  if (radius !== undefined) return `${radius}px`;
  const style = getComputedStyle(element);
  return [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ]
    .map((corner) =>
      corner?.endsWith("%") ? corner : `${(Number.parseFloat(corner) || 0) + padding}px`,
    )
    .join(" ");
}

export type TourSpotlightProps = Omit<PartProps<"div">, "children">;

/** Darkens the page but for the target of the step, and draws a ring round that. Put it before the card. */
export const TourSpotlight = forwardRef<HTMLElement, TourSpotlightProps>(function TourSpotlight(
  { style, ...props },
  ref,
) {
  const { step, element, light, open, isShown, overlay, spotlight, motion } =
    useRunning("TourSpotlight");
  // It glides from step to step only: while people scroll it has to stay on the target.
  const [at, setAt] = useState(step.id);
  const [isGliding, setIsGliding] = useState(false);
  if (at !== step.id) {
    setAt(step.id);
    setIsGliding(isShown);
  }
  useEffect(() => {
    if (!isGliding) return;
    const timer = setTimeout(() => setIsGliding(false), 300);
    return () => clearTimeout(timer);
  }, [isGliding]);

  const drawing = usePart(
    "div",
    "tour-spotlight",
    cn(
      "pointer-events-none fixed z-50 rounded-(--glowyx-tour-light-radius,--theme(--radius-lg)) opacity-0 outline-2 outline-transparent transition-opacity duration-200 ease-out data-lit:outline-primary data-shown:opacity-100 data-ending-style:opacity-0 motion-reduce:transition-none print:hidden forced-colors:data-lit:outline-[Highlight]",
      isGliding &&
        "transition-[opacity,left,top,width,height,border-radius,outline-color] duration-250 ease-in-out",
      // One shadow as wide as any screen is the veil, and has the hole's own round corners.
      overlay === "dim"
        ? "shadow-[0_0_1.5rem_0.25rem_color-mix(in_oklab,var(--primary)_calc(45%*var(--glow-dark,0)),transparent),0_0_0_200vmax_var(--overlay,oklch(0.18_0.02_265_/_0.22))]"
        : "data-lit:shadow-[0_0_0_6px_color-mix(in_oklab,var(--primary)_22%,transparent)]",
    ),
    {
      ...props,
      style: {
        ...(light
          ? { left: light.left, top: light.top, width: light.width, height: light.height }
          : { left: "50%", top: "50%", width: 0, height: 0 }),
        borderRadius: element && light ? cornersOf(element, step) : 0,
        ...style,
      },
    },
    useMergedRefs(ref, spotlight as RefObject<HTMLElement | null>),
    {
      "aria-hidden": true,
      "data-shown": open && isShown ? "" : undefined,
      "data-lit": light ? "" : undefined,
      ...motion,
    },
  );
  return createPortal(<div className={useThemeScope()}>{drawing}</div>, document.body);
});

const centre = { getBoundingClientRect: () => new DOMRect(innerWidth / 2, innerHeight / 2) };
const lowerEdge = { getBoundingClientRect: () => new DOMRect(innerWidth / 2, innerHeight - 8) };
/** By half its height, so that its middle stands on the middle. */
const halfUp = ({ positioner }: { positioner: { height: number } }) => -positioner.height / 2;

export type TourContentProps = Omit<
  PopoverContentProps,
  "side" | "align" | "anchor" | "size" | "initialFocus" | "finalFocus"
>;

/** The card, beside the target or in the centre. */
export const TourContent = forwardRef<HTMLDivElement, TourContentProps>(function TourContent(
  { children, className, sideOffset = 8, ...props },
  ref,
) {
  const tour = useRunning("TourContent");
  const { step, element, light, open, isShown, isStarting, size, skip } = tour;
  const popup = useRef<HTMLDivElement>(null);

  // A target as large as the screen leaves the card no room beside it.
  const isCrowded =
    light !== null &&
    Math.max(light.top, innerHeight - light.bottom) < ROOM.high &&
    Math.max(light.left, innerWidth - light.right) < ROOM.wide;
  const place: Partial<PopoverContentProps> = !element
    ? { anchor: centre, side: "bottom", sideOffset: halfUp, collisionAvoidance: { side: "none" } }
    : isCrowded
      ? { anchor: lowerEdge, side: "top" }
      : {
          anchor: element,
          side: step.side ?? "bottom",
          align: step.align ?? "center",
          sideOffset:
            typeof sideOffset === "number" ? sideOffset + (step.padding ?? 6) : sideOffset,
        };

  return (
    <Popover
      open={open && (isShown || isStarting)}
      onOpenChange={(_, { reason }) => {
        // The page is there to be used, so a press or a focus elsewhere doesn't end the tour.
        if (reason !== "escape-key") return;
        const { activeElement } = document;
        // A list that is open takes the first Escape.
        if (activeElement?.getAttribute("aria-expanded") === "true") return;
        if (isAt(activeElement, popup.current, element)) skip();
      }}
    >
      <PopoverContent
        ref={useMergedRefs(ref, popup)}
        data-slot="tour-content"
        collisionPadding={8}
        {...props}
        {...place}
        size={size === "sm" ? "sm" : "md"}
        // Hold does both, for every step.
        initialFocus={false}
        finalFocus={false}
        className={(state) =>
          cn(
            size === "md" && "w-(--glowyx-tour-width,--spacing(80))",
            !element && "max-h-[calc(100dvh-1rem)]",
            typeof className === "function" ? className(state) : className,
          )
        }
      >
        <Hold popup={popup} />
        {children ?? (
          <>
            <TourHeader />
            <TourActions />
            <TourSkip />
          </>
        )}
      </PopoverContent>
    </Popover>
  );
});

/** Whether the focus is in the tour, or nowhere. */
const isAt = (focused: Element | null, popup: Element | null, target: Element | null) =>
  !focused ||
  focused === document.body ||
  popup?.contains(focused) ||
  target?.contains(focused) ||
  false;

/** Keeps the focus in the card, and in the target if it can be used. In the card, so that it is there when that is. */
function Hold({ popup }: { popup: RefObject<HTMLDivElement | null> }) {
  const { step, element, open, overlay, isShown } = useRunning("TourContent");
  const isUsable = step.interactive ?? step.advanceOn !== undefined;
  const [keep, setKeep] = useState<string>();
  const id = useId();
  const turn = useRef(0);
  useIsomorphicLayoutEffect(() => {
    if (!element || !isUsable) return;
    // Another name for each target, or nothing would tell that it is another one.
    turn.current += 1;
    const name = `${id}${turn.current}`;
    element.setAttribute("data-glowyx-tour-target", name);
    setKeep(`[data-glowyx-tour-target="${name}"]`);
    return () => {
      element.removeAttribute("data-glowyx-tour-target");
      setKeep(undefined);
    };
  }, [element, isUsable, id]);
  useFocusTrap(popup, {
    enabled: open && overlay === "dim",
    initialFocus: false,
    returnFocus: false,
    keep,
  });

  const opener = useRef<Element | null>(null);
  // The title, so that a screen reader begins each step with it.
  const read = step.id + isShown;
  useEffect(() => {
    if (!open || !read) return;
    opener.current ??= document.activeElement;
    const title = popup.current?.querySelector<HTMLElement>("[data-slot=tour-title]");
    (title ?? popup.current)?.focus({ preventScroll: true });
  }, [open, read, popup]);
  useEffect(() => {
    if (open) return;
    if (isAt(document.activeElement, popup.current, null)) {
      (opener.current as HTMLElement | null)?.focus({ preventScroll: true });
    }
  }, [open, popup]);
  return null;
}

export type TourHeaderProps = PartProps<"div">;

/** The title and the text of the step. */
export const TourHeader = forwardRef<HTMLElement, TourHeaderProps>(function TourHeader(
  { children, className, ...props },
  ref,
) {
  return (
    <PopoverHeader ref={ref} data-slot="tour-header" className={cn("pe-6", className)} {...props}>
      {children ?? (
        <>
          <TourTitle />
          <TourDescription />
        </>
      )}
    </PopoverHeader>
  );
});

/** What is new in a step fades in. */
const fade =
  "transition-opacity duration-200 ease-out motion-reduce:transition-none starting:opacity-0";

export type TourTitleProps = ComponentProps<typeof PopoverTitle>;

/** Names the card, and has the focus at the start of each step. Its words are the step's own. */
export const TourTitle = forwardRef<HTMLHeadingElement, TourTitleProps>(function TourTitle(
  { children, className, ...props },
  ref,
) {
  const { step, index, count, isStarting, labels } = useRunning("TourTitle");
  return (
    <PopoverTitle
      key={`${step.id} ${isStarting}`}
      ref={ref}
      data-slot="tour-title"
      tabIndex={-1}
      className={mergeClassName(cn(fade, "outline-none"), className)}
      {...props}
    >
      {children ?? (isStarting ? labels.wait : step.title)}{" "}
      {count > 1 && !isStarting && (
        <span data-slot="tour-place" className="sr-only">
          {labels.step(index + 1, count)}
        </span>
      )}
    </PopoverTitle>
  );
});

export type TourDescriptionProps = ComponentProps<typeof PopoverDescription>;

/** The text of the step. */
export const TourDescription = forwardRef<HTMLParagraphElement, TourDescriptionProps>(
  function TourDescription({ children, className, ...props }, ref) {
    const { step, isStarting } = useRunning("TourDescription");
    const text = children ?? step.content;
    if (isStarting || !text) return null;
    return (
      <PopoverDescription
        key={step.id}
        ref={ref}
        data-slot="tour-description"
        // It may hold a list or a picture.
        render={<div />}
        className={mergeClassName(fade, className)}
        {...props}
      >
        {text}
      </PopoverDescription>
    );
  },
);

export type TourProgressProps = Omit<PartProps<"div">, "children">;

/** How far one is, for the eye: the title says it to a screen reader. Nothing for a tour of one step. */
export const TourProgress = forwardRef<HTMLElement, TourProgressProps>(
  function TourProgress(props, ref) {
    const { index, count, progress, labels } = useRunning("TourProgress");
    const drawn = {
      dots: Array.from({ length: count }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a dot is its place
          key={i}
          data-slot="tour-dot"
          data-active={i === index ? "" : undefined}
          className="size-1.5 rounded-full bg-input transition-[width,background-color] duration-200 data-active:w-4 data-active:bg-(--glowyx-tour-fill,--theme(--color-primary)) motion-reduce:transition-none forced-colors:bg-[GrayText] forced-colors:data-active:bg-[Highlight]"
        />
      )),
      count: labels.step(index + 1, count),
      bar: (
        <span
          data-slot="tour-bar"
          style={{ width: `${((index + 1) / count) * 100}%` }}
          className="h-full rounded-full bg-(--glowyx-tour-fill,--theme(--color-primary)) transition-[width] duration-200 motion-reduce:transition-none forced-colors:bg-[Highlight]"
        />
      ),
      none: null,
    }[progress];
    const part = usePart(
      "div",
      "tour-progress",
      cn(
        "me-auto flex items-center gap-1.5 text-muted-foreground text-xs tabular-nums",
        progress === "bar" &&
          "h-1 min-w-12 max-w-24 flex-1 rounded-full bg-muted forced-colors:bg-[GrayText]",
      ),
      { ...props, children: drawn },
      ref,
      { "aria-hidden": true, "data-variant": progress },
    );
    return count > 1 && drawn ? part : null;
  },
);

export type TourActionsProps = PartProps<"div">;

/** The progress, Back and Next. */
export const TourActions = forwardRef<HTMLElement, TourActionsProps>(function TourActions(
  { children, ...props },
  ref,
) {
  const { step, index, count, isPending, isStarting, next, back, labels } =
    useRunning("TourActions");
  if (isStarting) return null;
  return (
    <PopoverFooter ref={ref} data-slot="tour-actions" {...props}>
      {children ?? (
        <>
          <TourProgress />
          {index > 0 && (
            <Button size="sm" variant="ghost" onClick={back}>
              {labels.back}
            </Button>
          )}
          <Button
            size="sm"
            // Where the person does it, the button is only the way round it.
            variant={step.advanceOn ? "outline" : "default"}
            loading={isPending}
            onClick={next}
          >
            {index === count - 1 ? labels.done : labels.next}
          </Button>
        </>
      )}
    </PopoverFooter>
  );
});

export type TourSkipProps = ButtonProps;

/** Ends the tour. A cross in the corner of the card, or a button with the words you put in it. */
export const TourSkip = forwardRef<HTMLElement, TourSkipProps>(function TourSkip(
  { children, className, onClick, ...props },
  ref,
) {
  const { skip, labels } = useRunning("TourSkip");
  return (
    <Button
      ref={ref}
      data-slot="tour-skip"
      variant="ghost"
      size={children ? "sm" : "icon-sm"}
      aria-label={children ? undefined : labels.skip}
      className={mergeClassName(
        children ? "" : "absolute end-2 top-2 text-muted-foreground hover:text-foreground",
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) skip();
      }}
      {...props}
    >
      {children ?? <XIcon aria-hidden="true" />}
    </Button>
  );
});

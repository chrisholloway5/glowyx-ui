"use client";

import { cn } from "cn";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  PauseIcon,
  PlayIcon,
} from "lucide-react";
import {
  Children,
  type CSSProperties,
  createContext,
  type FocusEvent,
  Fragment,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  memo,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type UseAutoAdvanceReturn, useAutoAdvance } from "../../hooks/use-auto-advance.js";
import { type CarouselReading, useCarouselScroll } from "../../hooks/use-carousel-scroll.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDragGesture } from "../../hooks/use-drag-gesture.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { restsOf, stepFrom, stopOf, stopsOf } from "../../lib/carousel-stops.js";
import {
  layoutWriter,
  type RespondTo,
  type Responsive,
  type Space,
  spaceSteps,
  stepsOf,
} from "../../lib/layout-props.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { PageDots } from "./page-dots.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

function warnOnce(message: string): void {
  try {
    if (warned.has(message) || process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  warned.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

/** The words it says, for another language. `at` counts from 1. */
export interface CarouselLabels {
  /** What a screen reader calls the whole of it, after its name. Default "carousel". */
  carousel: string;
  /** What it calls each slide. Default "slide". */
  slide: string;
  /** The part that holds the slides. Default "Slides". */
  slides: string;
  /** A slide without a name of its own, and the count. Default: "3 of 8". */
  position: (at: number, count: number) => string;
  /** Default "Previous slide". */
  previous: string;
  /** Default "Next slide". */
  next: string;
  /** The dots, bars or thumbnails together. Default "Choose a slide". */
  choose: string;
  /** One of the dots or bars. Default: "Go to 3 of 8". */
  goTo: (at: number, count: number) => string;
  /** The button that starts the rotation. Default "Start rotation". */
  start: string;
  /** The same button while it rotates. Default "Stop rotation". */
  stop: string;
}

const defaultLabels: CarouselLabels = {
  carousel: "carousel",
  slide: "slide",
  slides: "Slides",
  position: (at, count) => `${at} of ${count}`,
  previous: "Previous slide",
  next: "Next slide",
  choose: "Choose a slide",
  goTo: (at, count) => `Go to ${at} of ${count}`,
  start: "Start rotation",
  stop: "Stop rotation",
};

export interface CarouselOwnProps {
  /** What the slides are about, such as "Rooms". A screen reader says it on the way in. */
  label: string;
  /** The slide that shows, counted from 0, when you hold it yourself. With several in view, the first. */
  index?: number | undefined;
  /** The slide it begins with. Default 0. */
  defaultIndex?: number | undefined;
  /** Called with the slide that shows now, after a swipe too. */
  onIndexChange?: ((index: number) => void) | undefined;
  /** Default "horizontal". A vertical one is 24rem high, or as high as you make its viewport. */
  orientation?: "horizontal" | "vertical" | undefined;
  /** Where a slide comes to rest. Default "start". */
  align?: "start" | "center" | undefined;
  /** How many slides are in view. With 1.2 the next one peeps in. Default 1. */
  perView?: Responsive<number> | undefined;
  /** The room between the slides. A number counts quarter rems. Default 4. */
  gap?: Responsive<Space> | undefined;
  /** What the widths in the other props are widths of. Default "screen". */
  respondTo?: RespondTo | undefined;
  /** How many slides one press goes on by. "page" is all that are wholly in view. Default 1. */
  perMove?: number | "page" | undefined;
  /** Goes on with the first one after the last, and back. Default false. */
  loop?: boolean | undefined;
  /** "fade" lays the slides on each other, always one at a time. Default "slide". */
  transition?: "slide" | "fade" | undefined;
  /** Whether a swipe ends with a slide in its place. Default true. */
  snap?: boolean | undefined;
  /** Makes it as high as the slide that shows, in place of the highest one. Default false. */
  autoHeight?: boolean | undefined;
  /**
   * Where the two buttons are: over the ends of the slides, or in a line below them, which for vertical
   * ones is a column beside them. "below" is also for buttons that you put into an element of your own.
   * Default "overlay".
   */
  controls?: "overlay" | "below" | undefined;
  /**
   * How long each slide stays, in ms, for slides that move on by themselves: one round, and never with
   * reduced motion. It needs a CarouselRotation.
   */
  interval?: number | undefined;
  /** The words it says, for another language. */
  labels?: Partial<CarouselLabels> | undefined;
}
export type CarouselProps = CarouselOwnProps & PartProps<"section">;

export interface UseCarouselReturn {
  /** The slide that shows, counted from 0. With several in view, the first of them. */
  index: number;
  /** How many slides there are. */
  count: number;
  /** The slides at which it stops. With three of eight in view these are six. */
  stops: readonly number[];
  canPrevious: boolean;
  canNext: boolean;
  /** Shows a slide, on the way there or at once. It ends the rotation, as somebody has chosen. */
  goTo: (index: number, options?: { instant?: boolean | undefined }) => void;
  previous: () => void;
  next: () => void;
}

type Way = "previous" | "next";

/** What the parts around the slides know. It is another one at each move. */
interface Deck extends UseCarouselReturn {
  viewport: RefObject<HTMLElement | null>;
  rotation: RefObject<HTMLElement | null>;
  /** The line that shows how far along it is. */
  line: RefObject<HTMLElement | null>;
  words: CarouselLabels;
  /** The place of the slide among the stops. */
  at: number;
  /** Whether the stops are certain: a server may not know how many slides are in view. */
  isKnown: boolean;
  isAlone: boolean;
  settled: number;
  /** How much of the row has been in view at first, from 0 to 1. */
  share: number;
  isVertical: boolean;
  isFade: boolean;
  controls: "overlay" | "below";
  snap: boolean;
  autoHeight: boolean;
  advance: UseAutoAdvanceReturn;
  tell: (count: number) => void;
}
const DeckContext = createContext<Deck | null>(null);

function useDeck(part: string): Deck {
  const deck = useContext(DeckContext);
  if (!deck) throw new Error(`${part} goes inside a <Carousel>.`);
  return deck;
}

/** The slides of the Carousel around it, for a control of your own. */
export function useCarousel(): UseCarouselReturn {
  const { index, count, stops, canPrevious, canNext, goTo, previous, next } =
    useDeck("What calls useCarousel");
  return { index, count, stops, canPrevious, canNext, goTo, previous, next };
}

/** What a slide knows. It stays the same while the slides move. */
interface Frame {
  viewport: RefObject<HTMLElement | null>;
  count: number;
  words: CarouselLabels;
  isFade: boolean;
  autoHeight: boolean;
  className: string;
  isHere: (slide: Element) => boolean;
}
const FrameContext = createContext<Frame | null>(null);

/*
 * The number of a slide, and after the comma what it does. A text, so that a move draws only the slides
 * that it changes, and not a thousand others.
 */
const SlideContext = createContext("0,");
const [CURRENT, HIDDEN] = ["c", "h"];

/** The slides, out of their fragments. In each of those the keys begin anew, so that of its own goes before. */
function slidesIn(children: ReactNode, around = ""): { key: string; slide: ReactNode }[] {
  return Children.toArray(children).flatMap((child, at) => {
    const element = unwrapElement(child);
    if (!isValidElement<{ children?: ReactNode }>(element)) {
      return { key: `${around}${at}`, slide: child };
    }
    const key = `${around}${element.key}`;
    return element.type === Fragment
      ? slidesIn(element.props.children, key)
      : { key, slide: child };
  });
}

/** How many slides there are, where the viewport is in plain sight: a server can't look further. */
function countIn(children: ReactNode): number | undefined {
  for (const child of Children.toArray(children)) {
    const element = unwrapElement(child);
    if (!isValidElement<{ children?: ReactNode }>(element)) continue;
    const type = typeOf(element);
    if (type === CarouselViewport) return slidesIn(element.props.children).length;
    const isAround = type === Fragment || typeof type === "string";
    const found = isAround ? countIn(element.props.children) : undefined;
    if (found !== undefined) return found;
  }
  return undefined;
}

/*
 * The room before the buttons beside or below the slides. No gap of the grid, which would be there without
 * them too, and not on the buttons, which may stand in an element of somebody's own.
 */
const apart = {
  horizontal:
    "[&>:is([data-slot=carousel-previous],[data-slot=carousel-rotation])]:ms-4 [&>[data-slot=carousel-next]]:ms-2",
  vertical:
    "[&>:is([data-slot=carousel-previous],[data-slot=carousel-next],[data-slot=carousel-rotation])]:ms-3",
};

/** What a server can say when as many slides are in view at every width: in a room of 1000. */
function planOf(
  count: number,
  perView: number,
  align: "start" | "center",
  perMove: number | "page",
): CarouselReading {
  const size = 1000 / perView;
  const spots = Array.from({ length: count }, (_, at) => ({ start: at * size, size }));
  const room = { room: 1000, max: Math.max(0, count * size - 1000) };
  return {
    stops: stopsOf(spots, restsOf(spots, room, align), room, perMove),
    isAlone: perView <= 1,
  };
}

const isNumber = (value: unknown): value is number => Number.isFinite(value) && Number(value) > 0;

/** How long the height takes to follow the slide, in ms. */
const GROW = 250;
/** How far a finger goes for the next slide where nothing scrolls: a share of the width, or px a second. */
const FAR = 0.2;
const FAST = 400;

/**
 * A row of slides to swipe, press or key through, one or several at a time. Put a `CarouselViewport` with
 * `CarouselSlide`s in it, and the controls you want beside that. What else stands before the viewport is
 * shown above it.
 */
export const Carousel = forwardRef<HTMLElement, CarouselProps>(function Carousel(
  {
    label,
    index: ownIndex,
    defaultIndex = 0,
    onIndexChange,
    orientation = "horizontal",
    align = "start",
    perView: ownPerView,
    gap,
    respondTo,
    perMove = 1,
    loop = false,
    transition = "slide",
    snap = true,
    autoHeight: hasAutoHeight = false,
    controls = "overlay",
    interval,
    labels,
    style: ownStyle,
    children,
    ...props
  },
  ref,
) {
  const isVertical = orientation === "vertical";
  const isFade = transition === "fade";
  const autoHeight = hasAutoHeight && !isVertical;
  const perView = isFade ? 1 : ownPerView;
  const words = useMemo(() => ({ ...defaultLabels, ...labels }), [labels]);
  const isStill = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLElement>(null);
  const rotation = useRef<HTMLElement>(null);
  const line = useRef<HTMLElement>(null);
  const height = useRef(0);

  const [value, setValue] = useControllableState({
    value: ownIndex,
    defaultValue: defaultIndex,
    onValueChange: onIndexChange,
    name: "index",
  });
  /** Whether the next number is one to jump to. */
  const isJump = useRef(false);
  const [told, setTold] = useState<number>();
  const inSight = useMemo(() => countIn(children), [children]);
  const found = inSight ?? told;
  const count = found ?? 0;
  const index = Math.min(Math.max(0, Math.floor(value) || 0), Math.max(0, count - 1));

  const { reading, settled, bring, isHere } = useCarouselScroll({
    ref: viewport,
    index,
    isInstant() {
      const jumps = isJump.current;
      // Only this once: the next number may come from whoever keeps it, and glides again.
      isJump.current = false;
      return jumps;
    },
    onIndexChange: setValue,
    onProgress(share) {
      const [view, fill] = [viewport.current, line.current];
      // The last height before another slide has come to rest.
      if (autoHeight && view) height.current = view.offsetHeight;
      const seen = isFade ? (index + 1) / count : share;
      if (fill) fill.style.transform = `scale${isVertical ? "Y" : "X"}(${seen})`;
    },
    axis: isVertical ? "y" : "x",
    align,
    perMove,
  });

  /** How many are in view, where it is the same number at every width. */
  const each = typeof perView === "object" ? undefined : isNumber(perView) ? perView : 1;
  const plan = useMemo(
    () =>
      each === undefined
        ? { ...planOf(count, 1, "start", 1), isAlone: false }
        : planOf(count, each, align, perMove),
    [count, each, align, perMove],
  );
  const { stops, isAlone } = (isFade ? undefined : reading) ?? plan;
  const isKnown = found !== undefined && (reading !== undefined || each !== undefined);
  const before = stepFrom(stops, index, -1, loop);
  const after = stepFrom(stops, index, 1, loop);
  const at = stopOf(stops, index);

  const go = (to: number, atOnce: boolean) => {
    if (to === index) {
      bring(to, atOnce);
      return;
    }
    isJump.current = atOnce;
    setValue(to);
  };
  const advance = useAutoAdvance({
    count: stops.length,
    value: at,
    onValueChange: (to) => go(stops[to] ?? 0, false),
    ref: root,
    interval,
    enabled: interval !== undefined,
  });
  const { playing, canPlay, stop } = advance;
  const { announce, region } = useAnnounce();

  const goTo: Deck["goTo"] = useStableCallback((to, { instant = false } = {}) => {
    const goal = Math.min(Math.max(0, Math.floor(to) || 0), Math.max(0, count - 1));
    stop();
    go(goal, instant);
    // Where one slide takes the place of another, that one is read out. Here nothing is, so it says the
    // name that the slide and its dot have.
    if (!isAlone) announce(words.position(goal + 1, count));
  });
  const previous = useStableCallback(() => {
    if (before !== undefined) goTo(before);
  });
  const next = useStableCallback(() => {
    if (after !== undefined) goTo(after);
  });
  const tell = useStableCallback((slides: number) => {
    if (inSight === undefined) setTold(slides);
  });

  // Slides that lie on each other don't scroll, so nobody but us reads the swipe.
  useDragGesture(viewport, {
    disabled: !isFade || stops.length < 2,
    onMove() {},
    onEnd({ dx, vx, canceled }) {
      const view = viewport.current;
      if (!view || canceled) return;
      if (Math.abs(dx) < view.clientWidth * FAR && Math.abs(vx) < FAST) return;
      if (dx > 0 === (getComputedStyle(view).direction === "rtl")) next();
      else previous();
    },
  });

  useIsomorphicLayoutEffect(() => {
    const view = viewport.current;
    if (!autoHeight || !view) return;
    const [from, to] = [height.current, view.offsetHeight];
    height.current = to;
    if (from === 0 || from === to || isStill) return;
    view.animate?.(
      { height: [`${from}px`, `${to}px`] },
      { duration: GROW, easing: "cubic-bezier(0.2, 0, 0, 1)" },
    );
  }, [settled]);

  useEffect(() => {
    if (canPlay && !rotation.current) {
      warnOnce(
        "a Carousel with an `interval` needs a <CarouselRotation>, the button that stops it. What moves by itself has to have one (WCAG 2.2.2).",
      );
    }
  }, [canPlay]);

  const { classes, style, write } = layoutWriter(respondTo);
  const hasGap = write("carousel-gap", "", spaceSteps(gap), "1rem");
  const sizes = stepsOf(perView, (number) =>
    isNumber(number)
      ? // As many gaps are in view as there are slides after the first, a cut one too.
        `calc((100% - var(--glowyx-carousel-gap) * ${Math.max(0, Math.ceil(number) - 1)}) / ${number})`
      : undefined,
  );
  const hasSize = write("carousel-slide", "", sizes, "100%");
  // All of them may fit at one width and not at another. Until the page has been measured, only the
  // stylesheet knows, and nothing jumps when the controls go.
  if (!isKnown) {
    const shows = stepsOf(perView, (number) => (count > number ? "flex" : "none"));
    write("carousel-controls", "", shows, "flex");
  }

  const deck: Deck = {
    index,
    count,
    stops,
    canPrevious: stops.length > 1 && before !== undefined,
    canNext: stops.length > 1 && after !== undefined,
    goTo,
    previous,
    next,
    viewport,
    rotation,
    line,
    words,
    at,
    isKnown,
    isAlone,
    settled,
    share: Math.min(1, (index + (each ?? 1)) / Math.max(1, count)),
    isVertical,
    isFade,
    controls,
    snap,
    autoHeight,
    advance,
    tell,
  };
  const frame = useMemo<Frame>(
    () => ({
      viewport,
      count,
      words,
      isFade,
      autoHeight,
      className: isFade
        ? "[grid-area:1/1] transition-[opacity,visibility] duration-500 motion-reduce:transition-none print:visible print:opacity-100 print:[grid-area:auto]"
        : cn(
            "shrink-0 basis-(--glowyx-carousel-slide)",
            snap && (align === "center" ? "snap-center" : "snap-start"),
          ),
      isHere,
    }),
    [count, words, isFade, autoHeight, snap, align, isHere],
  );

  return usePart(
    "section",
    "carousel",
    cn(
      // Beside something higher its rows stay together.
      "isolate grid min-w-0 content-start items-center gap-y-4",
      isVertical ? "grid-cols-[minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto_auto_auto]",
      controls === "below" && apart[orientation],
      // The slides, and what is over them, are in one row, and what is below them in the next. What
      // stands before the slides in the source moves both down.
      "[--glowyx-carousel-bar:2] [--glowyx-carousel-row:1] [:where(&)>*]:col-span-full",
      "[&:has(>:not([data-slot^=carousel-])~[data-slot=carousel-viewport])]:[--glowyx-carousel-bar:3] [&:has(>:not([data-slot^=carousel-])~[data-slot=carousel-viewport])]:[--glowyx-carousel-row:2]",
      // In a slide of another carousel, what that one says isn't for this one.
      !hasGap && "[--glowyx-carousel-gap:1rem]",
      !hasSize && "[--glowyx-carousel-slide:100%]",
      classes,
    ),
    {
      ...props,
      style: { ...style, ...ownStyle } as CSSProperties,
      children: (
        <DeckContext.Provider value={deck}>
          <FrameContext.Provider value={frame}>{children}</FrameContext.Provider>
          {region}
        </DeckContext.Provider>
      ),
    },
    useMergedRefs<HTMLElement>(root, ref),
    {
      "aria-roledescription": words.carousel,
      "aria-label": label,
      "data-orientation": orientation,
      "data-align": align,
      "data-controls": controls,
      "data-transition": transition,
      // For good, and not only while the focus or the finger is there: somebody is reading.
      onFocus({ target }: FocusEvent<HTMLElement>) {
        if (playing && !rotation.current?.contains(target) && target.matches(":focus-visible")) {
          stop();
        }
      },
      onPointerDown({ target }: PointerEvent<HTMLElement>) {
        if (playing && !rotation.current?.contains(target as Element)) stop();
      },
    },
  );
});

export type CarouselViewportProps = PartProps<"div">;

/** Takes the room for the rings and shadows of what is in it, which a box that scrolls cuts off. */
const bleed =
  "m-[calc(-1*var(--glowyx-carousel-bleed))] p-(--glowyx-carousel-bleed) [--glowyx-carousel-bleed:min(0.375rem,var(--glowyx-carousel-gap))]";

const scrollers = {
  horizontal:
    "overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-px-(--glowyx-carousel-bleed)",
  vertical: "h-96 flex-col overflow-x-hidden overflow-y-auto scroll-py-(--glowyx-carousel-bleed)",
};

/** The part that moves. Its children are `CarouselSlide`s, also in fragments. */
export const CarouselViewport = forwardRef<HTMLElement, CarouselViewportProps>(
  function CarouselViewport({ children, ...props }, ref) {
    const deck = useDeck("A CarouselViewport");
    const { viewport, stops, isAlone, isFade, isVertical, snap, autoHeight, words, tell } = deck;
    const slides = useMemo(() => slidesIn(children), [children]);
    const count = slides.length;

    useIsomorphicLayoutEffect(() => tell(count), [tell, count]);
    useEffect(() => {
      if (viewport.current && viewport.current.children.length !== count) {
        warnOnce(
          "a CarouselViewport counts what stands in it, so each child has to be one slide. Put the CarouselSlides right into it, or into a fragment, and not into a component that draws several of them or none.",
        );
      }
    }, [viewport, count]);

    const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
      const { key, currentTarget: view } = event;
      // What is typed in a slide is for what has the focus there.
      if (event.target !== view || event.defaultPrevented) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const isTurned = !isVertical && getComputedStyle(view).direction === "rtl";
      const [back, on] = isVertical ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
      const last = stops.at(-1) ?? 0;
      if (key === (isTurned ? back : on) && deck.canNext) deck.next();
      else if (key === (isTurned ? on : back) && deck.canPrevious) deck.previous();
      else if (key === "Home" && stops.length > 1) deck.goTo(0);
      else if (key === "End" && stops.length > 1) deck.goTo(last);
      // At an end the page may have the key.
      else return;
      event.preventDefault();
    };

    return usePart(
      "div",
      "carousel-viewport",
      cn(
        // A stacking context, so that nothing in a slide gets over the controls.
        "relative z-0 row-(--glowyx-carousel-row) box-border min-w-0 self-stretch",
        isVertical ? "col-1" : "col-span-full",
        bleed,
        isFade
          ? cn("grid", isVertical && "h-96", autoHeight && "items-start overflow-clip")
          : cn(
              "flex gap-(--glowyx-carousel-gap) [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
              scrollers[isVertical ? "vertical" : "horizontal"],
              snap && (isVertical ? "snap-y snap-mandatory" : "snap-x snap-mandatory"),
              autoHeight && "items-start",
              "print:h-auto print:flex-wrap print:overflow-visible",
            ),
        // An outline and not a ring: a ring inside the edge lies below what the box holds.
        "outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:-outline-offset-[3px]",
      ),
      {
        ...props,
        children: slides.map(({ key, slide }, at) => {
          const isCurrent = at === deck.index ? CURRENT : "";
          const isHidden = isAlone && at !== deck.settled ? HIDDEN : "";
          return (
            <SlideContext.Provider key={key} value={`${at},${isCurrent}${isHidden}`}>
              {slide}
            </SlideContext.Provider>
          );
        }),
      },
      useMergedRefs<HTMLElement>(viewport as RefObject<HTMLElement>, ref),
      {
        role: "group",
        "aria-label": words.slides,
        // With several in view nothing changes that could be read out.
        "aria-live": isAlone ? (deck.advance.playing ? "off" : "polite") : undefined,
        tabIndex: stops.length > 1 ? 0 : undefined,
        // Base UI's drawers and toasts leave a swipe along it alone.
        "data-base-ui-swipe-ignore": isVertical && !isFade ? "y" : "x",
        onKeyDown,
      },
    );
  },
);

export type CarouselSlideProps = PartProps<"div">;

/**
 * One slide, called "3 of 8" unless you name it with `aria-label` or `aria-labelledby`. A class such as
 * `basis-1/2` gives it a width of its own.
 */
export const CarouselSlide = forwardRef<HTMLElement, CarouselSlideProps>(
  function CarouselSlide(props, ref) {
    const frame = useContext(FrameContext);
    if (!frame) throw new Error("A CarouselSlide goes inside a <CarouselViewport>.");
    const [place, state = ""] = useContext(SlideContext).split(",");
    const { viewport, count, words, isFade, autoHeight, className, isHere } = frame;
    const element = useRef<HTMLElement>(null);
    const isCurrent = state.includes(CURRENT);
    const isHidden = state.includes(HIDDEN);

    // On the element and not as a prop, which React 18 and 19 write in different ways. A server leaves
    // it out: without a script all slides can be reached.
    useIsomorphicLayoutEffect(() => {
      const slide = element.current;
      // Others have come before it, and its new number is only on its way.
      if (!slide || (isHidden && isHere(slide))) return;
      if (isHidden && slide.contains(slide.ownerDocument.activeElement)) {
        viewport.current?.focus({ preventScroll: true });
      }
      slide.toggleAttribute("inert", isHidden);
    }, [isHidden, isHere, viewport]);

    return usePart(
      "div",
      "carousel-slide",
      cn(
        "box-border min-w-0 wrap-break-word",
        className,
        isFade && (isCurrent ? "ease-out" : "invisible opacity-0 ease-in"),
        autoHeight && isHidden && "h-0 print:h-auto",
      ),
      props,
      useMergedRefs<HTMLElement>(element, ref),
      {
        role: "group",
        "aria-roledescription": words.slide,
        "aria-label": words.position(Number(place) + 1, count),
        "data-current": isCurrent ? "" : undefined,
      },
    );
  },
);

const over = "z-1 bg-background/85 shadow-md backdrop-blur-sm";
const places = {
  horizontal: {
    overlay: {
      previous:
        "col-span-full row-(--glowyx-carousel-row) ms-(--glowyx-carousel-inset,--spacing(3)) justify-self-start",
      next: "col-span-full row-(--glowyx-carousel-row) me-(--glowyx-carousel-inset,--spacing(3)) justify-self-end",
    },
    below: {
      previous: "col-3 row-(--glowyx-carousel-bar)",
      next: "col-4 row-(--glowyx-carousel-bar)",
    },
  },
  vertical: {
    overlay: {
      previous:
        "col-1 row-(--glowyx-carousel-row) mt-(--glowyx-carousel-inset,--spacing(3)) self-start justify-self-center",
      next: "col-1 row-(--glowyx-carousel-row) mb-(--glowyx-carousel-inset,--spacing(3)) self-end justify-self-center",
    },
    below: {
      previous: "col-2 row-(--glowyx-carousel-row) self-start justify-self-center",
      next: "col-2 row-(--glowyx-carousel-row) self-end justify-self-center",
    },
  },
};

/** Until the page has been measured, the stylesheet decides whether there are any controls. */
const unsure = "[display:var(--glowyx-carousel-controls,none)]";

interface ArrowProps extends PartProps<"button"> {
  way: Way;
}

const Arrow = forwardRef<HTMLElement, ArrowProps>(function Arrow({ way, children, ...props }, ref) {
  const deck = useDeck(way === "next" ? "A CarouselNext" : "A CarouselPrevious");
  const { isVertical, controls, isKnown, words, stops } = deck;
  const isOff = !(way === "next" ? deck.canNext : deck.canPrevious);
  const [Back, On] = isVertical
    ? [ChevronUpIcon, ChevronDownIcon]
    : [ChevronLeftIcon, ChevronRightIcon];
  const Icon = way === "next" ? On : Back;
  const button = usePart(
    "button",
    `carousel-${way}`,
    cn(
      buttonVariants({ variant: "outline", size: "icon" }),
      "pointer-coarse:size-11",
      controls === "overlay" && over,
      places[isVertical ? "vertical" : "horizontal"][controls][way],
      isOff &&
        "cursor-default hover:bg-background not-forced-colors:[&>svg]:opacity-40 forced-colors:text-[GrayText]",
      !isKnown && unsure,
    ),
    {
      ...props,
      children: children ?? (
        <Icon data-slot={`carousel-${way}-icon`} className={cn(!isVertical && "rtl:rotate-180")} />
      ),
    },
    ref,
    {
      type: "button",
      "aria-label": words[way],
      // Not `disabled`, which would throw the focus back to the start of the page.
      "aria-disabled": isOff ? "true" : undefined,
      onClick: deck[way],
    },
  );
  return isKnown && stops.length < 2 ? null : button;
});

export type CarouselPreviousProps = PartProps<"button">;

/** The button back. It goes when all slides are in view. */
export const CarouselPrevious = forwardRef<HTMLElement, CarouselPreviousProps>(
  function CarouselPrevious(props, ref) {
    return <Arrow {...props} way="previous" ref={ref} />;
  },
);

export type CarouselNextProps = PartProps<"button">;

/** The button on. It goes when all slides are in view. */
export const CarouselNext = forwardRef<HTMLElement, CarouselNextProps>(
  function CarouselNext(props, ref) {
    return <Arrow {...props} way="next" ref={ref} />;
  },
);

export type CarouselRotationProps = PartProps<"button">;

/**
 * Stops the slides that move on by themselves, and starts them again. Put it first in the Carousel, so
 * that it is the first stop of the Tab key. It is there only while there is something to stop.
 */
export const CarouselRotation = forwardRef<HTMLElement, CarouselRotationProps>(
  function CarouselRotation({ children, ...props }, ref) {
    const { rotation, advance, words, controls, isVertical } = useDeck("A CarouselRotation");
    const button = usePart(
      "button",
      "carousel-rotation",
      cn(
        buttonVariants({ variant: "outline", size: "icon-sm" }),
        "pointer-coarse:size-11",
        controls === "overlay"
          ? cn(
              over,
              "row-(--glowyx-carousel-row) me-(--glowyx-carousel-inset,--spacing(3)) mt-(--glowyx-carousel-inset,--spacing(3)) self-start justify-self-end",
              isVertical ? "col-1" : "col-span-full",
            )
          : cn("col-2 row-(--glowyx-carousel-bar)", isVertical && "justify-self-center"),
      ),
      { ...props, children: children ?? (advance.playing ? <PauseIcon /> : <PlayIcon />) },
      useMergedRefs<HTMLElement>(rotation as RefObject<HTMLElement>, ref),
      {
        type: "button",
        // What a press does, and so no aria-pressed beside it.
        "aria-label": advance.playing ? words.stop : words.start,
        onClick: advance.toggle,
      },
    );
    return advance.canPlay ? button : null;
  },
);

export interface CarouselIndicatorOwnProps {
  /**
   * "dots" and "bars" lead to the places at which it stops, "thumbnails" to each slide, "count" says "3 of
   * 8", and "progress" is a thin line. Default "dots".
   */
  variant?: "dots" | "bars" | "thumbnails" | "count" | "progress" | undefined;
  /** "over" lays it on the lower edge of the slides, light with a dark edge for any picture. Default "below". */
  placement?: "below" | "over" | undefined;
  /** The picture for the slide with this number, counted from 0. Its `alt` is the name of the button. */
  renderThumbnail?: ((index: number) => ReactNode) | undefined;
}
export type CarouselIndicatorProps = CarouselIndicatorOwnProps &
  Omit<PartProps<"div">, "children" | "defaultValue">;

/** An element for the looks that are drawn here. */
const Look = forwardRef<HTMLElement, PartProps<"div">>(function Look(props, ref) {
  return usePart("div", "carousel-indicator", "box-border", props, ref);
});

interface ThumbnailProps {
  at: number;
  isCurrent: boolean;
  isOver: boolean;
  /** Its name, when there is no picture. */
  name: string;
  renderThumbnail: CarouselIndicatorOwnProps["renderThumbnail"];
  goTo: Deck["goTo"];
}

/** Drawn again only when it is, or was, the current one. */
const Thumbnail = memo(function Thumbnail({
  at,
  isCurrent,
  isOver,
  name,
  renderThumbnail,
  goTo,
}: ThumbnailProps) {
  return (
    <button
      type="button"
      data-slot="carousel-thumbnail"
      aria-label={renderThumbnail ? undefined : name}
      aria-current={isCurrent ? "true" : undefined}
      aria-disabled={isCurrent ? "true" : undefined}
      onClick={() => goTo(at)}
      className={cn(
        "box-border size-16 shrink-0 cursor-(--glowyx-cursor-action,pointer) overflow-clip rounded-(--glowyx-carousel-thumbnail-radius,--theme(--radius-md)) border-0 bg-muted p-0 text-foreground text-sm *:size-full *:object-cover focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        isCurrent
          ? "cursor-default outline-2 outline-offset-2 outline-primary"
          : "focus-visible:outline-hidden",
        isOver && "shadow-[0_0_0_1px_rgb(0_0_0/0.5)]",
        isOver && isCurrent && "outline-white",
      )}
    >
      {renderThumbnail ? renderThumbnail(at) : at + 1}
    </button>
  );
});

interface ThumbnailsProps extends PartProps<"div"> {
  isOver: boolean;
  renderThumbnail: CarouselIndicatorOwnProps["renderThumbnail"];
}

const Thumbnails = forwardRef<HTMLElement, ThumbnailsProps>(function Thumbnails(
  { isOver, renderThumbnail, className, ...props },
  ref,
) {
  const { index, count, words, goTo, isVertical } = useDeck("A CarouselIndicator");
  const strip = useRef<HTMLElement>(null);
  const isStill = useReducedMotion();
  const wasStill = useRef(true);

  // In its own row, and never with scrollIntoView, which moves the page as well.
  useEffect(() => {
    const row = strip.current;
    const current = row?.children[index] as HTMLElement | undefined;
    if (!row || !current) return;
    row.scrollTo?.({
      left: current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2,
      top: current.offsetTop - (row.clientHeight - current.offsetHeight) / 2,
      behavior: isStill || wasStill.current ? "instant" : "smooth",
    });
    wasStill.current = false;
  }, [index, isStill]);

  return (
    <Look
      role="group"
      aria-label={words.choose}
      {...props}
      ref={useMergedRefs<HTMLElement>(strip, ref)}
      className={cn(
        // As high as the slides and no higher, whatever it holds.
        isVertical ? "w-18 flex-col self-stretch [contain:size]" : "max-w-full",
        "relative flex gap-2 overflow-auto overscroll-contain p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      {Array.from({ length: count }, (_, at) => (
        <Thumbnail
          // biome-ignore lint/suspicious/noArrayIndexKey: they are never put in another order
          key={at}
          at={at}
          isCurrent={at === index}
          isOver={isOver}
          name={words.goTo(at + 1, count)}
          renderThumbnail={renderThumbnail}
          goTo={goTo}
        />
      ))}
    </Look>
  );
});

/** Says which slide shows, and leads to the others. It goes when all of them are in view. */
export const CarouselIndicator = forwardRef<HTMLElement, CarouselIndicatorProps>(
  function CarouselIndicator(
    { variant = "dots", placement = "below", renderThumbnail, className, ...props },
    ref,
  ) {
    const deck = useDeck("A CarouselIndicator");
    const { count, stops, at, words, advance, line, isVertical, controls, isKnown } = deck;
    const isOver = placement === "over";
    const isBeside = controls === "below";
    /** Whether it is as long as the slides are. */
    const isWide = variant === "bars" || variant === "progress";
    const position = words.position(at + 1, stops.length);
    /** Afterwards the line is moved without drawing anything again. */
    const [first] = useState(`scale${isVertical ? "Y" : "X"}(${deck.share})`);

    const own = {
      ...props,
      ref,
      "data-slot": "carousel-indicator",
      "data-variant": variant,
      "data-placement": placement,
      className: cn(
        isOver
          ? [
              "z-1 row-(--glowyx-carousel-row)",
              isVertical
                ? "col-1 my-(--glowyx-carousel-inset,--spacing(3)) me-(--glowyx-carousel-inset,--spacing(3)) justify-self-end"
                : "col-span-full mb-(--glowyx-carousel-inset,--spacing(3)) max-w-[calc(100%-2*var(--glowyx-carousel-inset,--spacing(3)))] self-end justify-self-center",
            ]
          : isVertical
            ? [
                "col-2 row-(--glowyx-carousel-row) ms-3 justify-self-center",
                // Between the two buttons.
                isBeside && "my-14",
              ]
            : [
                "row-(--glowyx-carousel-bar) max-w-full",
                isBeside ? "col-1" : ["col-span-full", !isWide && "justify-self-center"],
              ],
        variant === "count" &&
          (isOver
            ? "rounded-full bg-black/65 px-2.5 py-1 text-white text-xs forced-colors:border"
            : "text-muted-foreground text-sm"),
        variant === "count" && "whitespace-nowrap tabular-nums",
        // Not `h-full`, which would take no notice of the margins.
        isVertical && isWide && "h-auto self-stretch",
        variant === "progress" && [
          "overflow-clip rounded-full forced-colors:border",
          // The border alone is as thick as the line, and would leave the fill no room.
          isVertical ? "w-0.5 forced-colors:w-1" : "h-0.5 w-full forced-colors:h-1",
          isOver ? "bg-white/40" : "bg-border",
        ],
        !isKnown && [unsure, "invisible"],
        className,
      ),
    };

    if (isKnown && stops.length < 2) return null;
    if (variant === "count") return <Look {...own}>{position}</Look>;
    if (variant === "thumbnails") {
      return <Thumbnails {...own} isOver={isOver} renderThumbnail={renderThumbnail} />;
    }
    if (variant === "progress") {
      return (
        <Look role="img" aria-label={position} {...own}>
          <span
            ref={line as RefObject<HTMLSpanElement>}
            data-slot="carousel-progress"
            style={{ transform: first }}
            className={cn(
              "block size-full forced-colors:bg-[Highlight]",
              isVertical ? "origin-top" : "origin-left rtl:origin-right",
              isOver ? "bg-white" : "bg-primary",
            )}
          />
        </Look>
      );
    }
    return (
      <PageDots
        {...own}
        variant={variant === "dots" ? "dots" : "line"}
        orientation={isVertical ? "vertical" : "horizontal"}
        tone={isOver ? "on-image" : "default"}
        count={stops.length}
        value={at}
        onValueChange={(to) => deck.goTo(stops[to] ?? 0)}
        progress={advance.playing ? advance.progress : undefined}
        label={words.choose}
        labels={{ item: (to) => words.goTo((stops[to - 1] ?? 0) + 1, count) }}
      />
    );
  },
);

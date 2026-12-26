"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  type RefObject,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useFocusInSight } from "../../hooks/use-focus-in-sight.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useScrollAnimation } from "../../hooks/use-scroll-animation.js";
import { useScrollProgress } from "../../hooks/use-scroll-progress.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { within } from "../../lib/effect-numbers.js";
import { cobalt } from "../../lib/glow.js";
import { mediaStore } from "../../lib/media-store.js";
import { findScroller, pageOf, placeInView } from "../../lib/scroll-range.js";
import {
  cutsOf,
  descentsOf,
  type PiledCard,
  pileCards,
  sticksOut,
} from "../../lib/sticky-cards-layout.js";

const own = (name: string) => `--glowyx-sticky-cards-${name}`;
const card = "[data-sticky-cards-card]";
const face = "[data-sticky-cards-face]";
const light = `var(${own("rim")},color-mix(in oklab,${cobalt} calc(40% + 30%*var(--glow-dark,0)),transparent))`;

const styles = [
  // In a column the second space means nothing. The script reads all three there, in px.
  `[data-glowyx-sticky-cards]{gap:var(${own("gap")},3rem) var(${own("peek")},1rem)}`,
  `${card}{${own("from")}:calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px)) + var(${own("top")},1.5rem));scroll-margin-top:var(${own("from")})}`,
  `${card},${face}{display:grid;grid-template-columns:minmax(0,1fr)}`,
  `${face}{position:relative;transform-origin:50% 0}`,
  "[data-sticky-cards-edge],[data-sticky-cards-shade]{position:absolute;inset:0;pointer-events:none;border-radius:var(--glowyx-sticky-cards-radius)}",
  // A line of light on its upper edge, and the shadow that it throws on the card behind it.
  `[data-sticky-cards-edge]{box-shadow:inset 0 1px 0 ${light},0 -.5rem 1.25rem -.75rem rgb(0 0 0/.2)}`,
  "[data-sticky-cards-shade]{background:oklch(.2 .05 265);opacity:0}",
  "@media screen{",
  // Counted from the bars in CSS, so a card goes along with one that comes later, or leaves.
  `${card}[data-held]{position:sticky;top:calc(var(${own("from")}) + var(${own("at")}));margin-block:var(${own("above")}) var(${own("below")})}`,
  `${card}[data-held] ${face}{clip-path:var(${own("cut")})}}`,
  "@media print,(forced-colors:active){[data-sticky-cards-edge],[data-sticky-cards-shade]{display:none}}",
].join("");

/** A window that is lower than this keeps its room for reading: the cards stay a plain list. */
const roomy = "(min-height:480px)";

interface Pile {
  ids: string[];
  cards: PiledCard[];
  /** The round corners of what each card holds, as CSS writes them, and the largest of them in px. */
  corners: string[];
  radius: number;
  view: number;
  /** The whole way of the list, from the lower edge of the view to the upper one. */
  way: number;
  /** Where the first card is held. */
  from: number;
}

interface PileContextValue {
  list: RefObject<HTMLElement | null>;
  pile: Pile | null;
  recede: NonNullable<StickyCardsOwnProps["recede"]>;
}
const PileContext = createContext<PileContextValue | null>(null);

const px = (value: number) => `${Math.round(value * 100) / 100}px`;
const read = (value: string) => Number.parseFloat(value) || 0;

const cardsOf = (list: Element) =>
  [...list.children].filter(
    (child): child is HTMLElement =>
      child.hasAttribute("data-sticky-cards-card") && child.getClientRects().length > 0,
  );

/** What sticks holds on to the nearest box that could scroll, even to one that only cuts off. */
function holdsOnTo(list: Element): Element | null {
  const { body, documentElement } = list.ownerDocument;
  for (let box = list.parentElement; box && box !== documentElement; box = box.parentElement) {
    // The body's overflow is the page's, unless the html element has one too.
    if (box === body && getComputedStyle(documentElement).overflowY === "visible") break;
    if (!/^(visible|clip|)$/.test(getComputedStyle(box).overflowY)) return box;
  }
  return null;
}

/** Measures the list and says where its cards are held, or `null` when they aren't. */
function pileOf(list: HTMLElement): Pile | null {
  const scroller = findScroller(list, "y");
  const found = cardsOf(list);
  if (found.length < 2 || holdsOnTo(list) !== scroller) return null;
  if (!scroller && !mediaStore(roomy).matches()) return null;

  const view = (scroller ?? pageOf(list)).clientHeight;
  const style = getComputedStyle(list);
  const styles = found.map((card) => getComputedStyle(card));
  // Things stick below the padding of a box that scrolls.
  const from =
    (scroller ? read(getComputedStyle(scroller).paddingTop) : 0) +
    read(styles[0]?.scrollMarginTop ?? "");
  const corners = found.map((card) => {
    const held = card.firstElementChild?.firstElementChild;
    return (held && getComputedStyle(held).borderRadius) || "0px";
  });
  return {
    ids: found.map((card) => card.dataset.stickyCardsCard ?? ""),
    cards: pileCards(
      // The styles' height has its fractions, and nobody's transform.
      styles.map(({ height }) => read(height)),
      {
        view,
        top: from,
        peek: read(style.columnGap),
        gap: read(style.rowGap),
        before: read(style.borderTopWidth) + read(style.paddingTop),
      },
    ),
    corners,
    radius: Math.max(...corners.map(read)),
    view,
    way: view + read(style.height),
    from,
  };
}

export interface StickyCardsOwnProps {
  /**
   * Where the first card is held: so many px below the top of the window, or of the box that scrolls,
   * and below the bars that stick there and say so, as App Shell's do. Default `24`.
   */
  top?: number | undefined;
  /** How much of each card stays in sight above the next one, in px. Less when there are many. Default `16`. */
  peek?: number | undefined;
  /** What the cards below do: get a little smaller with each card on top of them, darker as well, or neither. Default `"shrink"`. */
  recede?: "none" | "shrink" | "shrink-dim" | undefined;
  /** The space between two cards before they are held, in px. Default `48`. */
  gap?: number | undefined;
}

export type StickyCardsProps = Omit<
  useRender.ComponentProps<"ul">,
  "ref" | keyof StickyCardsOwnProps
> &
  StickyCardsOwnProps;

/**
 * A list whose cards are held at the top while people scroll, so that each slides over the one before
 * and they pile up. The page scrolls by itself, at its own speed. A card that is higher than the
 * window goes on to its lower edge first. On paper, without a script and in a low window it is a
 * plain list.
 */
export const StickyCards = forwardRef<HTMLElement, StickyCardsProps>(function StickyCards(
  { top, peek, recede = "shrink", gap, render, className, style, children, ...props },
  forwardedRef,
) {
  const list = useRef<HTMLElement>(null);
  const sizes = useRef<{ observer: ResizeObserver; watched: Set<Element> } | null>(null);
  const [pile, setPile] = useState<Pile | null>(null);
  const known = useRef("null");

  const measure = useStableCallback(() => {
    const element = list.current;
    // In a closed tab nothing has a size.
    if (!element || element.getClientRects().length === 0) return;
    for (const card of cardsOf(element)) {
      if (!sizes.current || sizes.current.watched.has(card)) continue;
      sizes.current.watched.add(card);
      sizes.current.observer.observe(card);
    }
    const next = pileOf(element);
    const written = JSON.stringify(next);
    if (written === known.current) return;
    known.current = written;
    setPile(next);
  });
  // Before the paint, after every render: another card, or another order, changes no size of the list.
  useIsomorphicLayoutEffect(measure);

  const watch = useCallback(
    (element: HTMLElement) => {
      const view = element.ownerDocument.defaultView;
      view?.addEventListener("resize", measure);
      if (typeof ResizeObserver !== "undefined") {
        const observer = new ResizeObserver(measure);
        sizes.current = { observer, watched: new Set() };
        observer.observe(element);
        const scroller = findScroller(element, "y");
        if (scroller) observer.observe(scroller);
        measure();
      }
      return () => {
        view?.removeEventListener("resize", measure);
        sizes.current?.observer.disconnect();
        sizes.current = null;
      };
    },
    [measure],
  );
  useAttach(list, watch);

  /** How far the list has gone past the edge of the view, and the scroll position. */
  const look = () => {
    const element = list.current;
    const place = element && placeInView(element, findScroller(element, "y"), "y");
    return place && { ...place, gone: place.view.start - place.box.start };
  };

  const cut = useStableCallback((gone: number) => {
    if (!list.current) return;
    const cuts = pile ? cutsOf(pile.cards, gone, pile.view, pile.radius) : [];
    cardsOf(list.current).forEach((card, i) => {
      const { top: above = 0, bottom: below = 0 } = cuts[i] ?? {};
      const shape =
        above > 0
          ? `inset(${px(above)} 0 ${px(below)} 0 round var(${own("radius")}))`
          : below > 0
            ? // Its own shadow at the sides stays.
              `inset(-100vh -100vw ${px(below)} -100vw)`
            : "none";
      if (card.style.getPropertyValue(own("cut")) !== shape) {
        card.style.setProperty(own("cut"), shape);
      }
    });
  });
  const cuts = pile !== null && sticksOut(pile.cards);
  useIsomorphicLayoutEffect(() => {
    cut(look()?.gone ?? 0);
  }, [cut, pile]);
  useScrollProgress(list, (progress) => pile && cut(progress * pile.way - pile.view), {
    disabled: !cuts,
  });

  useFocusInSight(list, (target) => {
    const now = pile && look();
    const all = now && list.current ? cardsOf(list.current) : [];
    const index = all.findIndex((card) => card.contains(target));
    const [first] = pile?.cards ?? [];
    const card = pile?.cards[index];
    if (!pile || !now || !first || !card) return null;
    const box = target.getBoundingClientRect();
    const inCard = box.top - (all[index]?.getBoundingClientRect().top ?? 0);
    const next = all[index + 1]?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;
    const wiped = cutsOf(pile.cards, now.gone, pile.view, pile.radius)[index]?.top ?? 0;
    if (box.top >= now.view.start && box.bottom <= next + 1 && inCard >= wiped) return null;
    // Where nothing lies on its card yet. In a high one further back, until it is in the window.
    const gone = card.tall
      ? Math.min(card.held, card.held + card.top + inCard - first.top)
      : card.held;
    return now.offset + gone - now.gone;
  });

  const size = (value = Number.NaN) =>
    Number.isNaN(value) ? undefined : `${within(value, 0, 10_000, 0)}px`;
  const value = useMemo(() => ({ list, pile, recede }), [pile, recede]);
  const ownProps: Record<string, unknown> = {
    "data-glowyx-sticky-cards": "",
    className: cn(
      "glowyx relative isolate m-0 box-border flex min-w-0 list-none flex-col p-0",
      className,
    ),
    style: {
      [own("top")]: size(top),
      [own("peek")]: size(peek),
      [own("gap")]: size(gap),
      ...style,
    } as CSSProperties,
    children: (
      <PileContext.Provider value={value}>
        {children}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-sticky-cards", precedence: "default" }}>{styles}</style>
      </PileContext.Provider>
    ),
  };
  return useRender({
    defaultTagName: "ul",
    render,
    ref: [forwardedRef, list],
    // Safari takes a list without markers for no list.
    props: mergeProps<"ul">({ role: "list" }, props, ownProps),
  });
});

export type StickyCardProps = Omit<useRender.ComponentProps<"li">, "ref">;

/** One place in the pile. It draws nothing itself: put a Card in it, or a panel of your own. */
export const StickyCard = forwardRef<HTMLElement, StickyCardProps>(function StickyCard(
  { render, className, style, children, ...props },
  forwardedRef,
) {
  const nothing = useRef<HTMLElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLSpanElement>(null);
  const id = useId();
  const { list = nothing, pile = null, recede = "none" } = useContext(PileContext) ?? {};
  const index = pile ? pile.ids.indexOf(id) : -1;
  const card = pile?.cards[index];

  const steps =
    pile && card && !card.tall && recede !== "none" ? descentsOf(pile.cards, index) : [];
  /** Its looks on the list's way through the window, from the lower edge to the upper one. */
  const frames = (look: (depth: number) => Keyframe): Keyframe[] => {
    if (!pile) return [];
    const at = (gone: number) =>
      Math.round(within((pile.view + gone) / pile.way, 0, 1, 0) * 1e5) / 1e5;
    return [
      { offset: 0, ...look(0) },
      ...steps.flatMap(({ from, to, depth }) => [
        { offset: at(from), ...look(depth - 1) },
        { offset: at(to), ...look(depth) },
      ]),
      { offset: 1, ...look(steps.length) },
    ];
  };
  const options = { subject: list, disabled: steps.length === 0 };
  useScrollAnimation(
    surface,
    frames((depth) => ({ transform: `scale(${1 - depth * 0.03})` })),
    options,
  );
  useScrollAnimation(
    shade,
    // A fifth at most: text that can still be seen keeps its contrast.
    frames((depth) => ({ opacity: 0.2 * (1 - (1 - depth / 5) ** 2) })),
    options,
  );

  const ownProps: Record<string, unknown> = {
    "data-sticky-cards-card": id,
    "data-held": card ? "" : undefined,
    className: cn("glowyx relative box-border min-w-0 flex-none", className),
    style: {
      ...(pile &&
        card && {
          [own("at")]: px(card.top - pile.from),
          [own("above")]: px(-(pile.cards[index - 1]?.below ?? 0)),
          [own("below")]: px(card.below),
          [own("radius")]: pile.corners[index],
        }),
      ...style,
    } as CSSProperties,
    children: (
      <div ref={surface} data-sticky-cards-face="">
        {children}
        {card && recede === "shrink-dim" && (
          <span ref={shade} data-sticky-cards-shade="" aria-hidden="true" />
        )}
        {card && <span data-sticky-cards-edge="" aria-hidden="true" />}
      </div>
    ),
  };
  return useRender({
    defaultTagName: "li",
    render,
    ref: forwardedRef,
    props: mergeProps<"li">(props, ownProps),
  });
});

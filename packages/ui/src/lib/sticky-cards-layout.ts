import { mediaStore } from "./media-store.js";
import { findScroller, pageOf } from "./scroll-range.js";

/** One card of a pile. All lengths are in px, and places are counted from the upper edge of the view. */
export interface PiledCard {
  /** Where its upper edge is held. */
  top: number;
  height: number;
  /** How far the list has gone past the edge of the view when the card arrives there. */
  held: number;
  /** It is higher than the room, so it goes on until its lower edge can be read. */
  tall: boolean;
  /** The room below it that lets it go in the same moment as the last one. It can be less than none. */
  below: number;
}

export interface PileSizes {
  /** The height of the window, or of the box that scrolls. */
  view: number;
  /** Where the first card is held. */
  top: number;
  /** How much of each card the next one leaves free. */
  peek: number;
  /** The space between two cards before they are held. */
  gap: number;
  /** What the list has above each card besides that space: its padding, and other things that stand in it. */
  before: readonly number[];
}

/** What stays free below a card that is higher than the room. */
const FOOT = 24;
/** How many cards on top make one smaller and darker. Nobody can tell more of them. */
const DEEPEST = 5;

const footOf = ({ top, height }: PiledCard) => top + height;

/** Where each card is held, given their heights in order. */
export function pileCards(
  heights: readonly number[],
  { view, top, peek, gap, before }: PileSizes,
): PiledCard[] {
  // Many edges would leave no room for the last card.
  const step = Math.min(peek, view / 3 / Math.max(1, heights.length - 1));
  let start = 0;
  let place = top;
  const cards = heights.map((height, i): PiledCard => {
    start += before[i] ?? 0;
    const tall = place + height > view;
    const at = tall ? view - FOOT - height : place;
    const held = start - at;
    start += height + gap;
    // In the end nothing is left of a high one, so it takes no place from the next.
    if (!tall) place += step;
    return { top: at, height, held, tall, below: 0 };
  });
  const last = cards.at(-1);
  for (const card of cards) if (last) card.below = footOf(last) - footOf(card);
  return cards;
}

/** One more card on top: `depth` of them, once the list has gone from `from` to `to`. */
export interface Descent {
  from: number;
  to: number;
  depth: number;
}

/** When the cards after it slide over one that is held, each from the lower edge of the one before. */
export function descentsOf(cards: readonly PiledCard[], index: number): Descent[] {
  return cards.slice(index + 1, index + 1 + DEEPEST).map(({ top, held }, i) => {
    const before = cards[index + i];
    // A card that is lower than what stays free of it is never covered.
    const way = before ? Math.max(0, footOf(before) - top) : 0;
    return { from: held - way, to: held, depth: i + 1 };
  });
}

/** Whether one of them ever sticks out from under the others. Cards of one height that fit never do. */
export function sticksOut(cards: readonly PiledCard[]): boolean {
  let highest = Number.POSITIVE_INFINITY;
  for (let i = cards.length - 1; i >= 0; i--) {
    const card = cards[i] as PiledCard;
    if (i < cards.length - 1 && (card.tall || footOf(card) > highest + 0.5)) return true;
    highest = Math.min(highest, footOf(card));
  }
  return false;
}

/** What is cut off a card, from its upper and from its lower edge. */
export interface Cut {
  top: number;
  bottom: number;
}

/**
 * What the ones on top of each card don't hide of it, when the list has gone `gone` past the edge.
 *
 * Its foot, where a lower card lies on it: well behind that card, so nobody sees the line, also when it
 * comes a frame late. And of one that is higher than the room all that would stand above the next:
 * down from the edge of the view, while the next one comes, until the line is behind that one's round
 * corners, which are `radius` high.
 */
export function cutsOf(
  cards: readonly PiledCard[],
  gone: number,
  view: number,
  radius: number,
): Cut[] {
  // Once the last one is held they leave together, and nothing changes between them.
  const now = Math.min(gone, cards.at(-1)?.held ?? 0);
  const topOf = ({ top, held }: PiledCard) => top + Math.max(0, held - now);
  const from = view / 2;
  const cuts: Cut[] = [];
  let line = Number.POSITIVE_INFINITY;
  let highest = Number.POSITIVE_INFINITY;
  for (let i = cards.length - 1; i >= 0; i--) {
    const card = cards[i] as PiledCard;
    const next = cards[i + 1];
    const top = topOf(card);
    const cut = { top: 0, bottom: 0 };
    if (footOf(card) > highest) cut.bottom = Math.max(0, top + card.height - line);
    if (card.tall && next && next.top + radius > 0) {
      const share = Math.min(1, (from - topOf(next)) / Math.max(1, from - next.top));
      if (share > 0) cut.top = Math.max(0, share * (next.top + radius) - top);
    }
    cuts[i] = cut;
    line = Math.min(line, top + card.height - Math.min(card.height, from) / 2);
    highest = Math.min(highest, footOf(card));
  }
  return cuts;
}

/** A list whose cards are held, as it was measured. */
export interface Pile {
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

/** A window that is lower than this keeps its room for reading: the cards stay a plain list. */
export const roomy = mediaStore("(min-height:480px)");

const read = (value: string) => Number.parseFloat(value) || 0;

/** The cards of a list that are drawn, in order. */
export const cardsOf = (list: Element) =>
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

/** What stands above each card besides the space between two: the first one's is the list's own padding. */
function roomsAbove(list: Element, cards: readonly Element[], padding: number, gap: number) {
  const rooms: number[] = [];
  let above = padding;
  for (const child of list.children) {
    if (cards.includes(child)) {
      rooms.push(above);
      above = 0;
      continue;
    }
    // Such as a heading before them.
    const { position, marginTop, marginBottom } = getComputedStyle(child);
    if (child.getClientRects().length === 0 || /absolute|fixed/.test(position)) continue;
    above += (child as HTMLElement).offsetHeight + read(marginTop) + read(marginBottom) + gap;
  }
  return rooms;
}

/** Measures the list and says where its cards are held, or `null` when they aren't. */
export function pileOf(list: HTMLElement): Pile | null {
  const scroller = findScroller(list, "y");
  const found = cardsOf(list);
  if (found.length < 2 || holdsOnTo(list) !== scroller) return null;
  if (!scroller && !roomy.matches()) return null;

  const view = (scroller ?? pageOf(list)).clientHeight;
  const style = getComputedStyle(list);
  const styles = found.map((card) => getComputedStyle(card));
  // Things stick below the padding of a box that scrolls.
  const from =
    (scroller ? read(getComputedStyle(scroller).paddingTop) : 0) +
    read(styles[0]?.scrollMarginTop ?? "");
  const gap = read(style.rowGap);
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
        gap,
        before: roomsAbove(list, found, read(style.borderTopWidth) + read(style.paddingTop), gap),
      },
    ),
    corners,
    radius: Math.max(...corners.map(read)),
    view,
    way: view + read(style.height),
    from,
  };
}

/**
 * How far the list has to go past the edge of the view, which stands at `start`, until nothing lies on
 * `target` any more. `null` when nothing does now, while it has gone `gone`.
 */
export function freeAt(
  { cards, view, radius, from }: Pile,
  list: Element,
  target: Element,
  gone: number,
  start: number,
): number | null {
  const all = cardsOf(list);
  const index = all.findIndex((card) => card.contains(target));
  const card = cards[index];
  if (!card) return null;
  const box = target.getBoundingClientRect();
  const inCard = box.top - (all[index]?.getBoundingClientRect().top ?? 0);
  const next = all[index + 1]?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;
  const wiped = cutsOf(cards, gone, view, radius)[index]?.top ?? 0;
  if (box.top >= start && box.bottom <= next + 1 && inCard >= wiped) return null;
  // Where it is held, and nothing has come yet. A high one further back, until this part is in the view.
  return card.tall ? Math.min(card.held, card.held + card.top + inCard - from) : card.held;
}

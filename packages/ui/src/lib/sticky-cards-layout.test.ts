import { describe, expect, it } from "vitest";
import {
  cutsOf,
  descentsOf,
  type PiledCard,
  type PileSizes,
  pileCards,
  sticksOut,
} from "./sticky-cards-layout.js";

const sizes: PileSizes = { view: 800, top: 24, peek: 16, gap: 48, before: 0 };
const pile = (heights: readonly number[], other?: Partial<PileSizes>) =>
  pileCards(heights, { ...sizes, ...other });
const at = (cards: readonly PiledCard[], index: number) => {
  const card = cards[index];
  if (!card) throw new Error("No such card");
  return card;
};
const foot = ({ top, height }: PiledCard) => top + height;

describe("pileCards", () => {
  it("holds each card a little below the one before", () => {
    const cards = pile([300, 300, 300]);
    expect(cards.map(({ top }) => top)).toEqual([24, 40, 56]);
    // Their places in the list are 0, 348 and 696.
    expect(cards.map(({ held }) => held)).toEqual([-24, 308, 640]);
  });

  it("counts what the list has above the first one", () => {
    expect(pile([300, 300], { before: 20 }).map(({ held }) => held)).toEqual([-4, 328]);
  });

  it("leaves each the room to go with the last one", () => {
    const cards = pile([300, 500, 200, 900, 300]);
    const last = at(cards, 4);
    for (const card of cards) expect(foot(card) + card.below).toBe(foot(last));
    expect(last.below).toBe(0);
  });

  it("shows less of each when there are many, and never a third of the view", () => {
    const cards = pile(Array.from({ length: 30 }, () => 300));
    expect(at(cards, 29).top - 24).toBeCloseTo(800 / 3);
    expect(at(cards, 1).top).toBeGreaterThan(24);
    expect(at(pile(Array.from({ length: 1000 }, () => 300)), 999).top).toBeLessThan(300);
  });

  it("lets a card that is higher than the room go on to its lower edge", () => {
    const cards = pile([300, 1200, 300]);
    expect(at(cards, 1)).toMatchObject({ top: 800 - 24 - 1200, tall: true });
    // The next one is held where the high one would have been.
    expect(at(cards, 2).top).toBe(40);
    // Exactly as high as the room is not too high.
    expect(at(pile([776, 10]), 0)).toMatchObject({ top: 24, tall: false });
    expect(at(pile([777, 10]), 0)).toMatchObject({ top: -1, tall: true });
  });

  it("is content with one card, and with none", () => {
    expect(pile([])).toEqual([]);
    expect(pile([300])).toEqual([{ top: 24, height: 300, held: -24, tall: false, below: 0 }]);
  });
});

describe("descentsOf", () => {
  it("goes down by one while the next card slides over the one before it", () => {
    const cards = pile([300, 300, 300]);
    // The second one touches the first when its upper edge is at 324, which is 48 after the first was held.
    expect(descentsOf(cards, 0)).toEqual([
      { from: 24, to: 308, depth: 1 },
      { from: 356, to: 640, depth: 2 },
    ]);
    expect(descentsOf(cards, 2)).toEqual([]);
  });

  it("ends at five, and comes in order for any heights", () => {
    const cards = pile([300, 4, 900, 120, 300, 8, 700, 300, 300]);
    for (const [i] of cards.entries()) {
      const steps = descentsOf(cards, i);
      expect(steps.length).toBeLessThanOrEqual(5);
      const moments = steps.flatMap(({ from, to }) => [from, to]);
      expect(moments).toEqual([...moments].sort((a, b) => a - b));
    }
  });
});

describe("sticksOut", () => {
  it("is false for cards of one height that fit", () => {
    expect(sticksOut(pile([300, 300, 300]))).toBe(false);
    expect(sticksOut(pile([200, 300, 400]))).toBe(false);
    expect(sticksOut(pile([]))).toBe(false);
  });

  it("is true where a lower card comes later, and after one that is too high", () => {
    expect(sticksOut(pile([300, 400, 200]))).toBe(true);
    expect(sticksOut(pile([1200, 1200]))).toBe(true);
    // Nothing comes after it.
    expect(sticksOut(pile([300, 1200]))).toBe(false);
  });
});

describe("cutsOf", () => {
  const radius = 16;
  const heights = [
    [480, 200, 1400, 240, 360, 160],
    [300, 300, 300],
    [1200, 1100, 200],
    [700, 60, 700, 60, 1500, 60],
    [120, 900],
  ];

  it.each(heights.map((list) => [list]))("hides what sticks out, and the cut: %j", (list) => {
    const cards = pile(list);
    const end = at(cards, cards.length - 1).held;
    for (let gone = -800; gone < end + 400; gone += 7) {
      const now = Math.min(gone, end);
      const cuts = cutsOf(cards, gone, 800, radius);
      const seen = cards.map((card, i) => {
        const top = card.top + Math.max(0, card.held - now);
        const { top: above = 0, bottom: below = 0 } = cuts[i] ?? {};
        return { from: top + above, to: top + card.height - below, foot: top + card.height };
      });
      for (const [i, card] of seen.entries()) {
        const later = seen.slice(i + 1);
        const [next] = later;
        // Nothing of it is below a card that lies on it.
        for (const other of later) {
          if (other.foot < card.foot) expect(card.to).toBeLessThanOrEqual(other.foot);
        }
        // The line is behind one, and stays so when that has gone on for 30 px more.
        if (card.to < card.foot && next) {
          const covers = later.some(
            ({ from, to }) => from + radius <= card.to && to >= card.to + 30,
          );
          expect(covers || card.to <= next.from + radius).toBe(true);
        }
      }
    }
  });

  it("leaves nothing of a high card above the next one", () => {
    const cards = pile([300, 1200, 300]);
    const high = at(cards, 1);
    const next = at(cards, 2);
    // While it goes on, and while the next one is in the lower half, all of it stays.
    expect(cutsOf(cards, high.held, 800, radius)[1]).toEqual({ top: 0, bottom: 0 });
    expect(cutsOf(cards, next.held - 360, 800, radius)[1]?.top).toBe(0);
    // Behind the round corners of the next one.
    expect((cutsOf(cards, next.held, 800, radius)[1]?.top ?? 0) + high.top).toBe(next.top + radius);
    // And no more after that, when both leave.
    expect(cutsOf(cards, next.held + 500, 800, radius)).toEqual(
      cutsOf(cards, next.held, 800, radius),
    );
  });

  it("cuts nothing where nothing sticks out", () => {
    const cards = pile([300, 300, 400]);
    for (const gone of [-100, 0, 400, 900]) {
      expect(cutsOf(cards, gone, 800, radius)).toEqual(cards.map(() => ({ top: 0, bottom: 0 })));
    }
    expect(cutsOf([], 0, 800, radius)).toEqual([]);
  });
});

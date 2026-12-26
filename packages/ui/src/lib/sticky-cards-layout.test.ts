import { describe, expect, it } from "vitest";
import {
  cutsOf,
  descentsOf,
  freeAt,
  type Pile,
  type PiledCard,
  type PileSizes,
  pileCards,
  sticksOut,
} from "./sticky-cards-layout.js";

const sizes: PileSizes = { view: 800, top: 24, peek: 16, gap: 48, before: [] };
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
    expect(pile([300, 300], { before: [20] }).map(({ held }) => held)).toEqual([-4, 328]);
  });

  it("counts what stands between two of them", () => {
    expect(pile([300, 300, 300], { before: [20, 0, 148] }).map(({ held }) => held)).toEqual([
      -4, 328, 808,
    ]);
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

describe("freeAt", () => {
  /** A list whose cards stand at the given places, each with a button `down` px further. */
  function draw(tops: readonly number[], down: number) {
    const list = document.createElement("ul");
    const buttons = tops.map((top) => {
      const card = document.createElement("li");
      const button = document.createElement("button");
      card.setAttribute("data-sticky-cards-card", "");
      card.getClientRects = () => [new DOMRect()] as unknown as DOMRectList;
      card.getBoundingClientRect = () => new DOMRect(0, top, 100, 300);
      button.getBoundingClientRect = () => new DOMRect(0, top + down, 50, 30);
      card.append(button);
      list.append(card);
      return button;
    });
    return { list, buttons };
  }
  const measured = (heights: readonly number[]): Pile => ({
    ids: [],
    cards: pile(heights),
    corners: [],
    radius: 16,
    view: 800,
    way: 2000,
    from: 24,
  });
  const ask = (heights: readonly number[], tops: readonly number[], down: number, gone: number) => {
    const { list, buttons } = draw(tops, down);
    return buttons.map((button) => freeAt(measured(heights), list, button, gone, 0));
  };

  it("says when the card of a covered control is held, and nothing for one that is free", () => {
    const heights = [300, 300, 300];
    // All are held: at 24, 40 and 56.
    expect(ask(heights, [24, 40, 56], 100, 640)).toEqual([-24, 308, null]);
    // The first strip is 16 high, which is too little for a button.
    expect(ask(heights, [24, 40, 56], 2, 640)).toEqual([-24, 308, null]);
    // None is held yet.
    expect(ask(heights, [200, 548, 896], 100, -200)).toEqual([null, null, null]);
    // The pile has left the view, and even the last one is above it.
    expect(ask(heights, [-300, -284, -268], 100, 964)).toEqual([-24, 308, 640]);
  });

  it("goes back in a high card until the control is in the view", () => {
    const heights = [1200, 300];
    const [high] = measured(heights).cards;
    const held = high?.held ?? 0;
    expect(held).toBe(1200 + 24 - 800);
    // Near its end: where it is held, everything down there can be seen.
    expect(ask(heights, [-424, 24], 1000, 1224)[0]).toBe(held);
    // At its beginning: so far back that it stands where a card is held.
    expect(ask(heights, [-424, 24], 10, 1224)[0]).toBe(held - 424 + 10 - 24);
  });

  it("knows nothing about what isn't in a card", () => {
    const { list } = draw([24, 40], 0);
    expect(freeAt(measured([300, 300]), list, document.body, 0, 0)).toBeNull();
  });
});

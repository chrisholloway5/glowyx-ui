import { describe, expect, it } from "vitest";
import { type KanbanPlace, moveCard } from "./kanban-moves.js";

const cards = [
  { id: "a", column: "todo", title: "A" },
  { id: "x", column: "done", title: "X" },
  { id: "b", column: "todo", title: "B" },
  { id: "c", column: "todo", title: "C" },
  { id: "y", column: "done", title: "Y" },
];
/** The ids of each column after a card has gone to a place. */
const after = (id: string, to: KanbanPlace, all = cards) => {
  const next = moveCard(all, { card: { id }, to });
  const of = (column: string) =>
    next
      .filter((card) => card.column === column)
      .map((card) => card.id)
      .join("");
  return [of("todo"), of("done"), of("review")];
};

describe("moveCard", () => {
  it("puts a card at a place in its own column or in another one", () => {
    expect(after("a", { column: "todo", index: 1 })).toEqual(["bac", "xy", ""]);
    expect(after("a", { column: "todo", index: 2 })).toEqual(["bca", "xy", ""]);
    expect(after("c", { column: "todo", index: 0 })).toEqual(["cab", "xy", ""]);
    expect(after("b", { column: "done", index: 0 })).toEqual(["ac", "bxy", ""]);
    expect(after("b", { column: "done", index: 1 })).toEqual(["ac", "xby", ""]);
    expect(after("b", { column: "done", index: 2 })).toEqual(["ac", "xyb", ""]);
    expect(after("b", { column: "review", index: 0 })).toEqual(["ac", "xy", "b"]);
  });

  it("goes to the end for a place that is too far down, and to the top for one below 0", () => {
    expect(after("b", { column: "done", index: 9 })).toEqual(["ac", "xyb", ""]);
    expect(after("b", { column: "done", index: -1 })).toEqual(["ac", "bxy", ""]);
  });

  it("goes by the card above before it goes by the index, for a board that shows only some", () => {
    // Somebody sees a and c, and drops y between the two.
    expect(after("y", { column: "todo", index: 1, after: "a" })).toEqual(["aybc", "x", ""]);
    expect(after("y", { column: "todo", index: 2, after: "c" })).toEqual(["abcy", "x", ""]);
    expect(after("y", { column: "todo", index: 1, after: null })).toEqual(["yabc", "x", ""]);
    // The card above has gone meanwhile, or is elsewhere now.
    expect(after("y", { column: "todo", index: 1, after: "gone" })).toEqual(["aybc", "x", ""]);
    expect(after("y", { column: "todo", index: 1, after: "x" })).toEqual(["aybc", "x", ""]);
  });

  it("changes the column and the lane, and leaves the rest and the old list alone", () => {
    const before = structuredClone(cards);
    const next = moveCard(cards, {
      card: { id: "a" },
      to: { column: "done", lane: "home", index: 0 },
    });
    expect(next.find(({ id }) => id === "a")).toEqual({
      ...{ id: "a", column: "done", lane: "home", title: "A" },
    });
    expect(cards).toEqual(before);
    expect(next).not.toBe(cards);
    expect(moveCard(cards, { card: { id: "a" }, to: { column: "done", index: 0 } })).toContainEqual(
      {
        ...{ id: "a", column: "done", title: "A" },
      },
    );
  });

  it("counts only the cards of the lane it goes to", () => {
    const lanes = [
      { id: "a", column: "todo", lane: "one" },
      { id: "b", column: "todo", lane: "two" },
      { id: "c", column: "todo", lane: "two" },
      { id: "d", column: "todo", lane: "one" },
    ];
    const next = moveCard(lanes, {
      card: { id: "a" },
      to: { column: "todo", lane: "two", index: 1 },
    });
    expect(next.map(({ id }) => id).join("")).toBe("bacd");
  });

  it("gives the same cards back for one that is gone", () => {
    expect(moveCard(cards, { card: { id: "gone" }, to: { column: "done", index: 0 } })).toEqual(
      cards,
    );
  });

  it("takes a move back when its two places are swapped", () => {
    const from = { column: "todo", index: 1, after: "a" };
    const to = { column: "done", index: 2, after: "y" };
    const there = moveCard(cards, { card: { id: "b" }, to });
    expect(after("b", from, there)).toEqual(["abc", "xy", ""]);
  });
});

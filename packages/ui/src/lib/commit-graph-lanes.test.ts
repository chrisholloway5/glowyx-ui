import { describe, expect, it } from "vitest";
import { type CommitLane, commitLanes } from "./commit-graph-lanes.js";

/** "c a b" is the change c with the parents a and b. */
const history = (...lines: string[]) =>
  lines.map((line) => {
    const [id = "", ...parents] = line.split(" ");
    return { id, parents };
  });
const lanesOf = (rows: readonly CommitLane[]) => rows.map(({ lane }) => lane);
const write = ({ links }: CommitLane) =>
  links.map(({ from, to, part, shared }) => `${part} ${from}>${to}${shared ? " shared" : ""}`);

describe("commitLanes", () => {
  it("keeps a straight history in one lane, open at neither end", () => {
    const rows = commitLanes(history("c b", "b a", "a"));
    expect(lanesOf(rows)).toEqual([0, 0, 0]);
    expect(rows.map(write)).toEqual([["out 0>0"], ["in 0>0", "out 0>0"], ["in 0>0"]]);
  });

  it("opens a lane for a merge and joins it where the branch began", () => {
    const rows = commitLanes(history("m b f", "f a", "b a", "a"));
    expect(lanesOf(rows)).toEqual([0, 1, 0, 0]);
    expect(rows.map(write)).toEqual([
      ["out 0>0", "out 0>1"],
      ["through 0>0", "in 1>1", "out 1>1"],
      ["through 1>1", "in 0>0", "out 0>0"],
      ["in 0>0", "in 1>0"],
    ]);
  });

  it("uses free lanes again, however many branches there were", () => {
    const lines = Array.from({ length: 200 }, (_, i) => {
      const n = 200 - i;
      return [`m${n} m${n - 1} f${n}`, `f${n} m${n - 1}`];
    }).flat();
    const rows = commitLanes(history(...lines, "m0"));
    expect(Math.max(...rows.flatMap(({ links }) => links.map(({ to }) => to)))).toBe(1);
  });

  it("lets a parent that isn't in the list run out at the bottom", () => {
    const rows = commitLanes(history("c gone", "b a", "a"));
    expect(lanesOf(rows)).toEqual([0, 1, 1]);
    expect(rows.map((row) => write(row)[0])).toEqual(["out 0>0", "through 0>0", "through 0>0"]);
  });

  it("moves no lane when older changes join at the end", () => {
    const all = history("m b f", "f e", "t s", "b a", "e a", "s a", "a z", "z");
    for (let n = 1; n < all.length; n++) {
      expect(commitLanes(all.slice(0, n))).toEqual(commitLanes(all).slice(0, n));
    }
  });

  it("draws a wrong order without a line upwards, and never hangs", () => {
    const rows = commitLanes(history("a", "b a", "c c", "d e", "e d"));
    expect(rows).toHaveLength(5);
    expect(write(rows[1] as CommitLane)).toEqual([]);
    expect(write(rows[2] as CommitLane)).toEqual([]);
    expect(write(rows[4] as CommitLane)).toEqual(["in 0>0"]);
  });

  it("draws a parent that is named twice once", () => {
    expect(write(commitLanes(history("c b b"))[0] as CommitLane)).toEqual(["out 0>0"]);
  });

  it("joins a lane that already waits for a second parent", () => {
    const rows = commitLanes(history("x a", "m b a", "b a", "a"));
    expect(write(rows[1] as CommitLane)).toEqual(["through 0>0", "out 1>1", "out 1>0"]);
  });

  it("puts all lanes past the last one into it, once for each row", () => {
    const rows = commitLanes(history("a z", "b z", "c z", "d z", "e z", "z"), { maxLanes: 3 });
    expect(lanesOf(rows)).toEqual([0, 1, 2, 2, 2, 0]);
    expect(rows.map(({ shared }) => shared)).toEqual([false, false, false, true, true, false]);
    expect(write(rows[4] as CommitLane)).toEqual([
      "through 0>0",
      "through 1>1",
      "through 2>2",
      "through 2>2 shared",
      "out 2>2 shared",
    ]);
    expect(write(rows[5] as CommitLane)).toEqual(["in 0>0", "in 1>0", "in 2>0", "in 2>0 shared"]);
  });

  it("takes nothing, and a limit that makes no sense", () => {
    expect(commitLanes([])).toEqual([]);
    expect(lanesOf(commitLanes(history("a z", "b z"), { maxLanes: 0 }))).toEqual([0, 0]);
    expect(lanesOf(commitLanes(history("a z", "b z"), { maxLanes: Number.NaN }))).toEqual([0, 1]);
  });
});

import { describe, expect, it } from "vitest";
import {
  isNote,
  isSameSupport,
  runsOf,
  type SupportTableRow,
  supportCell,
  supportColumns,
  supportShare,
} from "./support-table-rows.js";

const row = (cells: SupportTableRow["cells"]): SupportTableRow => ({ id: "a", label: "A", cells });

describe("supportCell", () => {
  it("takes a state alone or with more to say", () => {
    expect(supportCell(row({ x: "yes" }), "x")).toEqual({ state: "yes" });
    const cell = { state: "partly", note: "Only once.", since: "3" } as const;
    expect(supportCell(row({ x: cell }), "x")).toBe(cell);
  });

  it("doesn't know what is left out, or what is no state", () => {
    expect(supportCell(row({}), "x").state).toBe("unknown");
    expect(supportCell(row({ x: undefined }), "x").state).toBe("unknown");
    expect(supportCell(row({ x: "maybe" as "yes" }), "x").state).toBe("unknown");
    // What every object has isn't a cell.
    expect(supportCell(row({}), "constructor").state).toBe("unknown");
    expect(supportCell(row({}), "toString").state).toBe("unknown");
  });
});

describe("isSameSupport", () => {
  it("compares the states alone", () => {
    const since = (since: string) => ({ state: "yes", since }) as const;
    expect(isSameSupport(row({ x: since("1"), y: since("2") }), ["x", "y"])).toBe(true);
    expect(isSameSupport(row({ x: "yes", y: "no" }), ["x", "y"])).toBe(false);
  });

  it("tells what isn't known from a no", () => {
    expect(isSameSupport(row({ x: "no", y: "unknown" }), ["x", "y"])).toBe(false);
    expect(isSameSupport(row({ x: "no" }), ["x", "y"])).toBe(false);
    expect(isSameSupport(row({}), ["x", "y"])).toBe(true);
  });
});

describe("supportShare", () => {
  it("adds up what has it, and what has a part of it apart", () => {
    const cells = { x: "yes", y: { state: "partly", note: "…" }, z: "no" } as const;
    expect(supportShare(row(cells), { x: 50, y: 20, z: 10, other: 5 })).toEqual({
      yes: 50,
      partly: 20,
    });
    expect(supportShare(row({ x: "yes" }), { x: Number.NaN })).toEqual({ yes: 0, partly: 0 });
  });
});

describe("the columns and their groups", () => {
  it("puts pinned ones first and leaves the order alone otherwise", () => {
    const columns = [
      { id: "a" },
      { id: "b", pinned: true },
      { id: "c" },
      { id: "d", pinned: true },
    ];
    const sorted = supportColumns(columns.map((each) => ({ ...each, label: each.id })));
    expect(sorted.map(({ id }) => id)).toEqual(["b", "d", "a", "c"]);
  });

  it("puts neighbours of a group together, and no others", () => {
    const items = [{ group: "x" }, { group: "x" }, {}, { group: "x" }];
    expect(runsOf(items).map(({ group, items }) => [group, items.length])).toEqual([
      ["x", 2],
      [undefined, 1],
      ["x", 1],
    ]);
    expect(runsOf([])).toEqual([]);
  });
});

it("a note has something to say", () => {
  expect(["Yes.", 0].every(isNote)).toBe(true);
  expect([" ", "", null, undefined, false, true].some(isNote)).toBe(false);
});

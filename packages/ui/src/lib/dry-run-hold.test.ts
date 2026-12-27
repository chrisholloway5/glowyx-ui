import { describe, expect, it } from "vitest";
import type { DryRunPlan } from "../components/ui/dry-run.js";
import { holdOf, isNumberTyped, isSamePlan } from "./dry-run-hold.js";
import { dryRunWords } from "./dry-run-words.js";

const plan = (counts: Partial<DryRunPlan["counts"]>, ids: string[] = []): DryRunPlan => ({
  counts: { add: 0, change: 0, remove: 0, skip: 0, ...counts },
  items: ids.map((id) => ({ id, kind: "add", title: id })),
});
const text = (n: number) => new Intl.NumberFormat("en-US").format(n);

describe("isSamePlan", () => {
  it("takes one with more of its records for the same", () => {
    const before = plan({ add: 3 }, ["a", "b"]);
    expect(isSamePlan(before, plan({ add: 3 }, ["a", "b"]))).toBe(true);
    expect(isSamePlan(before, plan({ add: 3 }, ["a", "c", "b"]))).toBe(true);
    expect(isSamePlan(before, { ...before, more: true })).toBe(true);
    expect(isSamePlan(null, null)).toBe(true);
  });

  it("takes other records or another number of any kind for another plan", () => {
    const before = plan({ add: 3 }, ["a", "b"]);
    expect(isSamePlan(before, plan({ add: 3 }, ["a", "c"]))).toBe(false);
    expect(isSamePlan(before, null)).toBe(false);
    expect(isSamePlan(null, before)).toBe(false);
    for (const kind of ["add", "change", "remove", "skip"] as const) {
      expect(isSamePlan(before, plan({ add: 3, [kind]: 4 }, ["a", "b"]))).toBe(false);
    }
  });
});

describe("holdOf", () => {
  const hold = (counts: Partial<DryRunPlan["counts"]>, limits: Parameters<typeof holdOf>[1]) =>
    holdOf(plan(counts), limits, text, dryRunWords);

  it("says how many there are and what the limit is", () => {
    expect(hold({ remove: 3 }, { stopAt: { remove: 3 } })).toEqual({
      number: 3,
      reason: "Removes 3 records, and 3 is the limit",
    });
    expect(hold({ change: 1200 }, { stopAt: { change: 300 } })?.reason).toBe(
      "Changes 1,200 records, and 300 is the limit",
    );
    expect(hold({ add: 1, change: 1, remove: 1 }, { total: 4, stopAt: { share: 0.75 } })).toEqual({
      number: 3,
      reason: "Touches 3 of 4 records",
    });
    expect(hold({ add: 3 }, { expected: 2 })?.reason).toBe(
      "Touches 3 records, and 2 were expected",
    );
  });

  it("writes one record as one", () => {
    expect(hold({ remove: 1 }, { stopAt: { remove: 1 } })?.reason).toMatch(/^Removes 1 record,/);
    expect(hold({ change: 1 }, { stopAt: { change: 1 } })?.reason).toMatch(/^Changes 1 record,/);
    expect(hold({ add: 1 }, { expected: 0 })?.reason).toMatch(/^Touches 1 record,/);
  });

  it("holds nothing below a limit, without one, or where nothing of the kind happens", () => {
    expect(hold({ remove: 2 }, { stopAt: { remove: 3 } })).toBeNull();
    expect(hold({ change: 299 }, { stopAt: { change: 300 } })).toBeNull();
    expect(hold({ add: 2 }, { total: 4, stopAt: { share: 0.75 } })).toBeNull();
    expect(hold({ add: 2 }, { expected: 2 })).toBeNull();
    expect(hold({ add: 9 }, {})).toBeNull();
    expect(hold({ skip: 9 }, { total: 9, stopAt: { remove: 0, change: 0, share: 0 } })).toBeNull();
  });
});

describe("isNumberTyped", () => {
  it.each(["1200", "1,200", "1.200", "1 200", "1\u00a0200", "1\u202f200", "1'200", "1’200"])(
    "takes %s for 1200",
    (typed) => expect(isNumberTyped(typed, 1200, text)).toBe(true),
  );

  it("takes the digits of the reader's language", () => {
    const arabic = (n: number) => new Intl.NumberFormat("ar-EG").format(n);
    expect(isNumberTyped("١٬٢٠٠", 1200, arabic)).toBe(true);
    expect(isNumberTyped("1200", 1200, arabic)).toBe(true);
  });

  it.each(["", "120", "12000", "-1200", "1200 records"])("doesn't take %j", (typed) =>
    expect(isNumberTyped(typed, 1200, text)).toBe(false),
  );
});

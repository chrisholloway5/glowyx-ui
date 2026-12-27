import { describe, expect, it } from "vitest";
import type { BulkOutcome } from "../components/ui/bulk-result.js";
import { bulkGroupsOf } from "./bulk-result-groups.js";

const say = { skipped: "Left out", noCause: "No reason given" };
const failed = (id: string, cause?: string, causeId?: string): BulkOutcome => ({
  id,
  title: id,
  status: "failed",
  cause,
  causeId,
});
const short = (outcomes: BulkOutcome[]) =>
  bulkGroupsOf(outcomes, say).map(({ cause, records }) => [cause, records.length]);

describe("bulkGroupsOf", () => {
  it("puts the biggest first and those left out at the end", () => {
    const left = (id: string): BulkOutcome => ({ id, title: id, status: "skipped" });
    expect(
      short([
        left("1"),
        left("2"),
        left("3"),
        failed("4", "A"),
        failed("5", "B"),
        failed("6", "B"),
      ]),
    ).toEqual([
      ["B", 2],
      ["A", 1],
      ["Left out", 3],
    ]);
  });

  it("goes by causeId before the words, and by the words before nothing", () => {
    expect(short([failed("1", "Hall A", "full"), failed("2", "Hall B", "full")])).toEqual([
      ["Hall A", 2],
    ]);
    expect(short([failed("1"), failed("2", "")])).toEqual([["No reason given", 2]]);
  });

  it("has no group for what is done", () => {
    expect(short([{ id: "1", title: "1", status: "done" }])).toEqual([]);
  });
});

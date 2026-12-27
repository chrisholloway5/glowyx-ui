import { describe, expect, it } from "vitest";
import type { DeletionReport } from "../components/ui/deletion-check.js";
import { attempt, dayText, isAhead, verdictOf, wayOf, waysOf } from "./deletion-check-verdict.js";

const zone = "America/New_York";
const at = (iso: string) => Date.parse(iso);

describe("isAhead", () => {
  it("holds what nobody can compare", () => {
    expect(isAhead("2031-05-03", Number.NaN, zone)).toBe(true);
    expect(isAhead("soon", at("2040-01-01"), zone)).toBe(true);
  });

  it("lets a day begin where the reader is", () => {
    expect(isAhead("2031-05-03", at("2031-05-03T03:59:59Z"), zone)).toBe(true);
    expect(isAhead("2031-05-03", at("2031-05-03T04:00:00Z"), zone)).toBe(false);
  });

  it("takes a moment for that moment", () => {
    expect(isAhead("2031-05-03T12:00:00Z", at("2031-05-03T11:59:59Z"), zone)).toBe(true);
    expect(isAhead("2031-05-03T12:00:00Z", at("2031-05-03T12:00:00Z"), zone)).toBe(false);
  });

  it("holds what it can't read", () => {
    for (const text of ["soon", "2031-02-30", "2031-05-03T12:00"]) {
      expect(isAhead(text, at("2040-01-01T00:00:00Z"), zone)).toBe(true);
    }
  });
});

describe("dayText", () => {
  it("writes a day as that day in every zone, and a moment as the reader's", () => {
    expect(dayText("2031-05-03", { locale: "en-GB", timeZone: zone })).toBe("3 May 2031");
    expect(dayText("2031-05-03T02:00:00Z", { locale: "en-GB", timeZone: zone })).toBe("2 May 2031");
    expect(dayText("soon", { locale: "en-GB", timeZone: zone })).toBe("soon");
  });
});

describe("verdictOf", () => {
  const link = { kind: "bill", label: "bills", count: 3, ways: ["delete", "move"] as const };
  const verdict = (report: Partial<DeletionReport>, canMove = true) =>
    verdictOf(
      { blockers: [], links: [], ...report },
      { now: at("2030-01-01T00:00:00Z"), timeZone: zone, canMove },
    );

  it("lets go what nothing holds", () => {
    expect(verdict({}).mayDelete).toBe(true);
    expect(verdict({ links: [link], allowedFrom: "2029-01-01" }).mayDelete).toBe(true);
    expect(verdict({ allowedFrom: null })).toMatchObject({ from: undefined, mayDelete: true });
  });

  it("holds for a blocker, for a later day and for a kind with no way", () => {
    expect(verdict({ blockers: [{ id: "a", text: "A bill is open" }] }).mayDelete).toBe(false);
    expect(verdict({ allowedFrom: "2031-01-01" })).toMatchObject({
      from: "2031-01-01",
      mayDelete: false,
    });
    const stuck = verdict({ links: [{ ...link, ways: ["move"] }] }, false);
    expect(stuck.mayDelete).toBe(false);
    expect(stuck.stuck).toHaveLength(1);
  });

  it("leaves out kinds of which there are none, and moving without a place to move to", () => {
    expect(verdict({ links: [{ ...link, count: 0, ways: [] }] })).toMatchObject({
      links: [],
      mayDelete: true,
    });
    expect(verdict({ links: [link] }, false).links[0]?.ways).toEqual(["delete"]);
    expect(verdict({ links: [link] }).links[0]?.ways).toEqual(["delete", "move"]);
  });
});

describe("waysOf", () => {
  const link = (kind: string, ...ways: ("delete" | "move" | "keep")[]) => ({
    kind,
    label: kind,
    count: 1,
    ways,
  });

  it("asks only where there is a question, and takes keeping for the answer that harms nobody", () => {
    expect(wayOf(link("a", "delete", "keep"), {})).toBe("keep");
    expect(wayOf(link("a", "delete"), {})).toBe("delete");
    expect(wayOf(link("a", "delete", "move"), {})).toBeUndefined();
    expect(wayOf(link("a", "delete", "move"), { a: "move" })).toBe("move");
  });

  it("forgets a choice that isn't offered any more", () => {
    expect(wayOf(link("a", "delete"), { a: "move" })).toBe("delete");
  });

  it("names the first kind of which something is missing", () => {
    const links = [link("a", "keep"), link("b", "delete", "move")];
    expect(waysOf(links, {}, {})).toEqual({ at: 1, missing: "way" });
    expect(waysOf(links, { b: "move" }, { b: null })).toEqual({ at: 1, missing: "target" });
    expect(waysOf(links, { b: "move" }, { b: "c2" })).toEqual({
      ways: { a: { way: "keep" }, b: { way: "move", to: "c2" } },
    });
    expect(waysOf(links, { b: "delete" }, { b: "c2" })).toEqual({
      ways: { a: { way: "keep" }, b: { way: "delete" } },
    });
  });
});

describe("attempt", () => {
  it("passes on a refusal, and one without a word as an error without words", async () => {
    const no = new Error("No.");
    await expect(attempt(() => Promise.reject(no))).rejects.toBe(no);
    await expect(attempt(() => Promise.reject())).rejects.toEqual(new Error());
    await expect(attempt(() => "yes")).resolves.toBeUndefined();
  });
});

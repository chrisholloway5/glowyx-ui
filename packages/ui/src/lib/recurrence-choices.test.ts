import { describe, expect, it } from "vitest";
import { formatRecurrence, parseRecurrence, type RecurrenceRule } from "./recurrence.js";
import {
  commonRules,
  daysLike,
  isSameRule,
  missingDay,
  moveRule,
  nextDays,
  ruleFor,
  untilFor,
  withLimits,
} from "./recurrence-choices.js";

const rule = (text: string) => parseRecurrence(text) as RecurrenceRule;
const moved = (text: string, from: string, to: string) =>
  formatRecurrence(moveRule(rule(text), from, to));

describe("daysLike", () => {
  it("says all that a day is in its month", () => {
    expect(daysLike("2026-12-24")).toEqual([{ monthDay: 24 }, { nth: { week: 4, weekday: 4 } }]);
    // The fourth Friday is the last one too.
    expect(daysLike("2026-12-25")).toEqual([
      { monthDay: 25 },
      { nth: { week: 4, weekday: 5 } },
      { nth: { week: -1, weekday: 5 } },
    ]);
    // There is no fifth Thursday in most months.
    expect(daysLike("2026-12-31")).toEqual([
      { monthDay: 31 },
      { monthDay: -1 },
      { nth: { week: -1, weekday: 4 } },
    ]);
  });
});

describe("moveRule", () => {
  it.each([
    ["FREQ=WEEKLY;BYDAY=TH", "2026-12-24", "2026-12-25", "FREQ=WEEKLY;BYDAY=FR"],
    ["FREQ=MONTHLY;BYMONTHDAY=24", "2026-12-24", "2027-01-03", "FREQ=MONTHLY;BYMONTHDAY=3"],
    ["FREQ=MONTHLY;BYDAY=4TH", "2026-12-24", "2026-12-11", "FREQ=MONTHLY;BYDAY=2FR"],
    ["FREQ=MONTHLY;BYDAY=-1TH", "2026-12-31", "2027-01-25", "FREQ=MONTHLY;BYDAY=-1MO"],
    // It is no last one there.
    ["FREQ=MONTHLY;BYDAY=-1TH", "2026-12-31", "2027-01-04", "FREQ=MONTHLY;BYDAY=1MO"],
    ["FREQ=MONTHLY;BYMONTHDAY=-1", "2026-12-31", "2027-02-28", "FREQ=MONTHLY;BYMONTHDAY=-1"],
    ["FREQ=MONTHLY;BYMONTHDAY=-1", "2026-12-31", "2027-02-10", "FREQ=MONTHLY;BYMONTHDAY=10"],
    [
      "FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=24",
      "2026-12-24",
      "2027-01-03",
      "FREQ=YEARLY;BYMONTH=1;BYMONTHDAY=3",
    ],
    [
      "FREQ=YEARLY;BYMONTH=12;BYDAY=4TH",
      "2026-12-24",
      "2027-01-03",
      "FREQ=YEARLY;BYMONTH=1;BYDAY=1SU",
    ],
  ])("takes %s along from %s to %s", (text, from, to, expected) => {
    expect(moved(text, from, to)).toBe(expected);
  });

  it.each([
    "FREQ=DAILY",
    "FREQ=WEEKLY;BYDAY=MO",
    "FREQ=WEEKLY;BYDAY=TU,TH",
    "FREQ=MONTHLY;BYMONTHDAY=1",
    "FREQ=MONTHLY;BYDAY=1TH",
    "FREQ=YEARLY;BYMONTH=6;BYMONTHDAY=24",
  ])("leaves %s, which didn't come from the start", (text) => {
    expect(moved(text, "2026-12-24", "2027-01-03")).toBe(text);
  });

  it("moves an end that would come before the start, and no other", () => {
    expect(moved("FREQ=DAILY;UNTIL=20261231", "2026-12-24", "2027-01-03")).toBe(
      "FREQ=DAILY;UNTIL=20270110",
    );
    expect(moved("FREQ=DAILY;UNTIL=20270131", "2026-12-24", "2027-01-03")).toBe(
      "FREQ=DAILY;UNTIL=20270131",
    );
  });
});

describe("isSameRule", () => {
  const same = (one: string, other: string) => isSameRule(rule(one), rule(other), "2026-12-24");
  it("fills in what a rule leaves to the start", () => {
    expect(same("FREQ=WEEKLY", "FREQ=WEEKLY;BYDAY=TH")).toBe(true);
    expect(same("FREQ=MONTHLY", "FREQ=MONTHLY;BYMONTHDAY=24")).toBe(true);
    expect(same("FREQ=YEARLY", "FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=24")).toBe(true);
    expect(same("FREQ=WEEKLY;BYDAY=TU,MO", "FREQ=WEEKLY;BYDAY=MO,TU")).toBe(true);
    expect(same("FREQ=DAILY", "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR,SA,SU")).toBe(true);
    expect(same("FREQ=WEEKLY", "FREQ=WEEKLY;COUNT=3")).toBe(false);
    expect(same("FREQ=MONTHLY", "FREQ=MONTHLY;BYDAY=4TH")).toBe(false);
  });

  it("looks at where a week begins only where that makes a difference", () => {
    expect(same("FREQ=WEEKLY;WKST=SU", "FREQ=WEEKLY")).toBe(true);
    expect(same("FREQ=WEEKLY;INTERVAL=2;WKST=SU", "FREQ=WEEKLY;INTERVAL=2")).toBe(true);
    expect(
      same("FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO;WKST=SU", "FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO"),
    ).toBe(false);
  });
});

describe("commonRules", () => {
  const all = ["daily", "weekly", "monthly", "yearly"] as const;
  const texts = (start: string, weekend: Parameters<typeof commonRules>[1] = [0, 6]) =>
    commonRules(start, weekend, all).map((each) => formatRecurrence(each));

  it("offers what most people want", () => {
    expect(texts("2026-12-24")).toEqual([
      "FREQ=DAILY",
      "FREQ=WEEKLY;BYDAY=TH",
      "FREQ=MONTHLY;BYMONTHDAY=24",
      "FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=24",
      "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
    ]);
  });

  it("means the last day by a 31st, and offers no weekdays on a weekend", () => {
    expect(texts("2026-10-31")).toEqual([
      "FREQ=DAILY",
      "FREQ=WEEKLY;BYDAY=SA",
      "FREQ=MONTHLY;BYMONTHDAY=-1",
      "FREQ=YEARLY;BYMONTH=10;BYMONTHDAY=31",
    ]);
    expect(texts("2026-10-31", [5]).at(-1)).toBe("FREQ=WEEKLY;BYDAY=SU,MO,TU,WE,TH,SA");
  });
});

describe("the end", () => {
  it("is near enough to be looked at, and within the limit", () => {
    expect(untilFor("daily", "2026-12-24", {})).toBe("2027-01-24");
    expect(untilFor("yearly", "2026-12-24", { maxUntil: "2027-12-24" })).toBe("2027-12-24");
  });

  it("is there where one has to be", () => {
    const plain = ruleFor("daily", "2026-12-24");
    expect(withLimits(plain, {})).toBe(plain);
    expect(withLimits(plain, { maxUntil: "2027-12-24", maxCount: 9 })).toEqual({
      ...plain,
      until: "2027-12-24",
    });
    expect(withLimits(plain, { maxCount: 9 })).toEqual({ ...plain, count: 9 });
    expect(withLimits({ ...plain, count: 3 }, { maxCount: 9 })).toEqual({ ...plain, count: 3 });
  });
});

describe("missingDay", () => {
  it("knows which day not every month or year has", () => {
    expect(missingDay(rule("FREQ=MONTHLY;BYMONTHDAY=31"), "2026-12-31")).toBe(31);
    expect(missingDay(rule("FREQ=MONTHLY"), "2026-12-30")).toBe(30);
    expect(missingDay(rule("FREQ=MONTHLY;BYMONTHDAY=-1"), "2026-12-31")).toBeNull();
    expect(missingDay(rule("FREQ=MONTHLY;BYDAY=-1TH"), "2026-12-31")).toBeNull();
    expect(missingDay(rule("FREQ=YEARLY"), "2028-02-29")).toBe(29);
    expect(missingDay(rule("FREQ=YEARLY"), "2026-12-31")).toBeNull();
  });
});

describe("nextDays", () => {
  it("lists the days after the start", () => {
    expect(nextDays(rule("FREQ=WEEKLY;BYDAY=TH"), "2026-12-24", 3)).toEqual([
      "2026-12-31",
      "2027-01-07",
      "2027-01-14",
    ]);
    // The start counts as the first of the two.
    expect(nextDays(rule("FREQ=WEEKLY;BYDAY=MO;COUNT=2"), "2026-12-24", 3)).toEqual(["2026-12-28"]);
    expect(nextDays(rule("FREQ=YEARLY"), "2028-02-29", 2)).toEqual(["2032-02-29", "2036-02-29"]);
  });
});

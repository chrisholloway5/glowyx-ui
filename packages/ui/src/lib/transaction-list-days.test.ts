import { describe, expect, it, vi } from "vitest";
import {
  groupTransactions,
  isBooked,
  type TransactionFigures,
  totalOf,
} from "./transaction-list-days.js";

interface Row extends TransactionFigures {
  id: string;
}

const row = (
  id: string,
  at: Row["at"],
  amount: Row["amount"] = -1,
  more: Partial<Row> = {},
): Row => ({
  id,
  at,
  amount,
  ...more,
});

const shape = (items: readonly Row[], timeZone = "UTC", group: "day" | "month" | "none" = "day") =>
  groupTransactions(items, { timeZone, group }).map(({ date, items }) => [
    date,
    items.map(({ id }) => id).join(" "),
  ]);

describe("groupTransactions", () => {
  it("cuts the days in the zone, so an evening payment stays on its day", () => {
    const items = [
      row("late", "2026-12-24T23:30:00-05:00"),
      row("noon", "2026-12-24T12:00:00-05:00"),
    ];
    expect(shape(items, "America/New_York")).toEqual([["2026-12-24", "late noon"]]);
    expect(shape(items, "Europe/London")).toEqual([
      ["2026-12-25", "late"],
      ["2026-12-24", "noon"],
    ]);
  });

  it("puts the newest first, whatever the order given, and keeps that of the same moment", () => {
    const items = [
      row("b", "2026-12-24T08:00:00Z"),
      row("a", "2026-12-23T08:00:00Z"),
      row("c", "2026-12-24T09:00:00Z"),
      row("d", "2026-12-24T08:00:00Z"),
    ];
    expect(shape(items)).toEqual([
      ["2026-12-24", "c b d"],
      ["2026-12-23", "a"],
    ]);
  });

  it("sorts the hour that comes twice by the moment and not by the clock", () => {
    // 2:30 in summer time, then 2:10 in winter time.
    const items = [row("summer", "2026-10-25T00:30:00Z"), row("winter", "2026-10-25T01:10:00Z")];
    expect(shape(items, "Europe/Berlin")).toEqual([["2026-10-25", "winter summer"]]);
  });

  it("puts what is pending on top of its day, also in a month and without groups", () => {
    const items = [
      row("a", "2026-12-24T09:00:00Z"),
      row("b", "2026-12-24T08:00:00Z", -1, { status: "pending" }),
      row("c", "2026-12-23T08:00:00Z", -1, { status: "pending" }),
      row("d", "2026-11-30T08:00:00Z"),
    ];
    expect(shape(items)).toEqual([
      ["2026-12-24", "b a"],
      ["2026-12-23", "c"],
      ["2026-11-30", "d"],
    ]);
    expect(shape(items, "UTC", "month")).toEqual([
      ["2026-12", "b a c"],
      ["2026-11", "d"],
    ]);
    expect(shape(items, "UTC", "none")).toEqual([["2026-12-24", "b a c d"]]);
  });

  it("takes a plain day as it is in every zone, after those with an hour", () => {
    const items = [
      row("day", "2026-12-24"),
      row("other", "2026-12-24"),
      row("hour", "2026-12-24T01:00:00Z"),
    ];
    expect(shape(items)).toEqual([["2026-12-24", "hour day other"]]);
    expect(shape(items, "Pacific/Kiritimati")).toEqual([["2026-12-24", "hour day other"]]);
  });

  it("turns a day without hours round when the whole list runs from old to new", () => {
    const items = [
      row("fee", "2026-12-01"),
      row("roof", "2026-12-03"),
      row("water", "2026-12-03"),
      row("print", "2026-12-03"),
    ];
    expect(shape(items)).toEqual([
      ["2026-12-03", "print water roof"],
      ["2026-12-01", "fee"],
    ]);
    expect(shape([...items].reverse())).toEqual(shape(items));
    // One day alone doesn't say which way it runs.
    expect(shape(items.slice(1))).toEqual([["2026-12-03", "roof water print"]]);
  });

  it("keeps one whose moment can't be read, at the end", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const items = [row("lost", "soon"), row("a", "2026-12-24T09:00:00Z")];
    expect(shape(items)).toEqual([
      ["2026-12-24", "a"],
      [null, "lost"],
    ]);
    warn.mockRestore();
  });

  it("has nothing for nothing", () => {
    expect(shape([])).toEqual([]);
    expect(shape([], "UTC", "none")).toEqual([]);
  });
});

describe("totalOf", () => {
  it("adds 0.1 and 0.2 exactly", () => {
    expect(totalOf([row("a", 0, 0.1), row("b", 0, 0.2)], "sum", "EUR")).toEqual({
      amount: "0.30",
      currency: "EUR",
      pending: 0,
    });
  });

  it("counts neither the pending nor the declined, and says how many wait", () => {
    const items = [
      row("a", 0, "-10.00"),
      row("b", 0, "-5.00", { status: "pending" }),
      row("c", 0, "-99.00", { status: "declined" }),
      row("d", 0, "4.00", { status: "returned" }),
    ];
    expect(items.map(isBooked)).toEqual([true, false, false, true]);
    expect(totalOf(items, "sum", "EUR")).toEqual({ amount: "-6.00", currency: "EUR", pending: 1 });
    expect(totalOf(items.slice(1, 3), "sum", "EUR")).toBeNull();
  });

  it("has no sum for two currencies rather than a wrong one", () => {
    const items = [row("a", 0, -10), row("b", 0, -10, { currency: "USD" })];
    expect(totalOf(items, "sum", "EUR")).toBeNull();
    expect(totalOf(items, "balance", "EUR")).toBeNull();
    // One that was declined is of no account.
    const refused = [row("a", 0, -10), row("b", 0, -10, { currency: "USD", status: "declined" })];
    expect(totalOf(refused, "sum", "eur")?.amount).toBe("-10.00");
    expect(totalOf(items.slice(0, 1), "sum", undefined)).toBeNull();
  });

  it("knows a currency without cents and one with three places", () => {
    expect(totalOf([row("a", 0, -500), row("b", 0, 1200)], "sum", "JPY")?.amount).toBe("700");
    expect(totalOf([row("a", 0, "-0.250"), row("b", 0, 1)], "sum", "KWD")?.amount).toBe("0.750");
  });

  it("has what was left after the latest that is booked", () => {
    const items = [
      row("c", 3, -5, { status: "pending", balance: "1.00" }),
      row("b", 2, -5, { balance: "90.00" }),
      row("a", 1, -5, { balance: "95.00" }),
    ];
    expect(totalOf(items, "balance", "EUR")).toEqual({
      amount: "90.00",
      currency: "EUR",
      pending: 1,
    });
  });

  it("has no balance when the latest doesn't say it, rather than an older one", () => {
    const items = [row("b", 2, -5), row("a", 1, -5, { balance: "95.00" })];
    expect(totalOf(items, "balance", "EUR")).toBeNull();
  });

  it("has none when an amount can't be read", () => {
    expect(totalOf([row("a", 0, -5), row("b", 0, Number.NaN)], "sum", "EUR")).toBeNull();
  });
});

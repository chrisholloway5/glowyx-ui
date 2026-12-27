import { describe, expect, it } from "vitest";
import { describeDashboardState } from "./dashboard-words.js";
import type { QueryField } from "./query-conditions.js";

const countries = ["Germany", "Italy", "France", "Spain", "Malta"];
const fields: QueryField[] = [
  {
    id: "country",
    label: "Country",
    kind: "choice",
    options: countries.map((label) => ({ value: label.slice(0, 2).toLowerCase(), label })),
  },
  { id: "device", label: "Device", kind: "choice" },
  { id: "tags", label: "Tags", kind: "choice", multiple: true },
  { id: "total", label: "Total", kind: "number" },
  { id: "due", label: "Due", kind: "date" },
];
const is = (field: string, value?: unknown, operator = "is") => ({
  id: field,
  field,
  operator,
  value,
});

describe("describeDashboardState", () => {
  it("says the period, the comparison and the filters", () => {
    const period = { start: "2026-01-01", end: "2026-01-31", compare: "previous-year" } as const;
    const filters = [
      is("country", ["ge", "it"], "is-not"),
      is("tags", ["new", "vip"], "include"),
      is("total", 1000, "more"),
      is("due", "2026-03-01"),
    ];
    expect(describeDashboardState({ period, filters }, { fields })).toMatch(
      /^Jan 1\s?–\s?31, 2026, compared with the year before, not Germany or Italy, new or vip, Total is more than 1,000, Due is Mar 1, 2026$/,
    );
    const compare = { start: "2025-01-01", end: null };
    expect(describeDashboardState({ period: { preset: "today", compare } })).toBe(
      "Today, compared with Jan 1, 2025 –",
    );
  });

  it("says only what it is given", () => {
    expect(describeDashboardState({ filters: [is("country", ["ge"])] }, { fields })).toBe(
      "Germany",
    );
    expect(describeDashboardState({})).toBe("");
  });

  it("counts from the fourth option on", () => {
    const four = ["ge", "it", "fr", "sp"];
    const say = (value: string[], operator?: string) =>
      describeDashboardState({ filters: [is("country", value, operator)] }, { fields });
    expect(say(four.slice(1))).toBe("Italy, France, or Spain");
    expect(say(four)).toBe("Country: 4 chosen");
    expect(say(four, "is-not")).toBe("Country: 4 left out");
  });

  it("says ids and values as they are where nothing names them", () => {
    const state = {
      period: { preset: "half" },
      filters: [is("country", ["xx"]), is("device", ["constructor"]), is("old", "x")],
    };
    expect(describeDashboardState(state, { fields })).toBe("half, xx, constructor, old is x");
    const presets = [{ id: "half", label: "First half", date: (today: string) => today }];
    expect(describeDashboardState({ period: state.period }, { presets })).toBe("First half");
  });

  it("names the field where an operator isn't plain, and lets a field say it itself", () => {
    const filters = [is("country", undefined, "empty"), is("tags", ["a", "b"], "include-all")];
    expect(describeDashboardState({ filters }, { fields })).toBe(
      "Country is empty, Tags include all of a and b",
    );
    const own: QueryField = {
      id: "device",
      label: "Device",
      kind: "choice",
      describe: () => "held",
    };
    expect(describeDashboardState({ filters: [is("device", ["x"])] }, { fields: [own] })).toBe(
      "Device held",
    );
  });

  it("takes the words of the app", () => {
    const labels = {
      presets: { "last-30-days": "Letzte 30 Tage" },
      comparisons: {
        "previous-period": "Zeitraum davor",
        "previous-year": "Vorjahr",
        "same-weekdays": "Wochentage",
      },
      comparedWith: (what: string) => `verglichen mit ${what}`,
      values: { device: { phone: "am Telefon" } },
      chosen: (count: number, field: string) => `${count} aus ${field}`,
      not: (what: string) => `nicht ${what}`,
      conditions: { operators: { more: "über" } },
    };
    const period = { preset: "last-30-days", compare: "previous-period" } as const;
    const filters = [
      is("country", ["ge", "it", "fr", "sp"]),
      is("device", ["phone"], "is-not"),
      is("total", 1000, "more"),
    ];
    expect(describeDashboardState({ period, filters }, { fields, labels, locale: "de-DE" })).toBe(
      "Letzte 30 Tage, verglichen mit Zeitraum davor, 4 aus Country, nicht am Telefon und Total über 1.000",
    );
  });
});

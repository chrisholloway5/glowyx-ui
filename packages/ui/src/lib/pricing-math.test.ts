import { describe, expect, it } from "vitest";
import { multiplyMoney, sumMoney, toMinor } from "./money.js";
import {
  type Plan,
  type PlanPrices,
  priceFor,
  savingFor,
  type Tier,
  tieredCost,
  volumeCost,
} from "./pricing-math.js";

const about = {
  id: "studio",
  name: "Studio",
  description: "For a small team.",
  currency: "USD",
  features: [{ text: "Shared folders" }],
  action: { label: "Choose Studio", href: "/sign-up?plan=studio" },
};
const plan = (prices: PlanPrices, more: { unit?: string; currency?: string } = {}): Plan => ({
  ...about,
  ...more,
  prices,
});

describe("priceFor", () => {
  it("multiplies without the errors of a float", () => {
    const seats = plan({ month: 1.1 }, { unit: "person" });
    expect(priceFor(seats, "month", { quantity: 3 })).toEqual({
      total: "3.30",
      perMonth: "3.30",
      perMonthIsRounded: false,
    });
  });

  it("charges a plan without a unit once, however many use it", () => {
    expect(priceFor(plan({ month: 20 }), "month", { quantity: 5 })?.total).toBe("20.00");
    expect(priceFor(plan({ month: 20 }), "month", { quantity: 0 })?.total).toBe("20.00");
  });

  it("brings a quantity to a whole number at or above 0", () => {
    const seats = plan({ month: 10 }, { unit: "person" });
    const totals = [0, -3, Number.NaN, 2.4, 2.5, undefined].map(
      (quantity) => priceFor(seats, "month", { quantity })?.total,
    );
    expect(totals).toEqual(["0.00", "0.00", "0.00", "20.00", "30.00", "10.00"]);
  });

  it("rounds a year by the month up, and says so", () => {
    expect(priceFor(plan({ year: 100 }), "year")).toEqual({
      total: "100.00",
      perMonth: "8.34",
      perMonthIsRounded: true,
    });
    expect(priceFor(plan({ year: 288 }), "year")).toEqual({
      total: "288.00",
      perMonth: "24.00",
      perMonthIsRounded: false,
    });
    expect(priceFor(plan({ year: 10_000 }, { currency: "JPY" }), "year")?.perMonth).toBe("834");
  });

  it("never has twelve months below the year", () => {
    for (let cents = 9_990; cents < 10_010; cents++) {
      const price = priceFor(plan({ year: cents / 100 }), "year");
      const twelve = toMinor(multiplyMoney(price?.perMonth ?? 0, 12, "USD"), "USD");
      expect(twelve).toBeGreaterThanOrEqual(cents);
      expect(twelve - cents).toBeLessThan(12);
      expect(price?.perMonthIsRounded).toBe(twelve !== cents);
    }
  });

  it("has no month for what is paid once", () => {
    expect(priceFor(plan({ once: "149" }), "once")).toEqual({
      total: "149.00",
      perMonth: null,
      perMonthIsRounded: false,
    });
  });

  it("is null without a price, and 0 for a free plan", () => {
    expect(priceFor(plan({ month: 10 }), "year")).toBeNull();
    expect(priceFor({ ...about, price: "custom" }, "month")).toBeNull();
    expect(priceFor({ ...about, price: "free" }, "year")?.total).toBe("0.00");
    expect(priceFor(plan({ month: 0 }), "month")?.total).toBe("0.00");
  });
});

describe("savingFor", () => {
  it("takes a year from twelve months", () => {
    expect(savingFor(plan({ month: 30, year: 288 }))).toEqual({ amount: "72.00", percent: 20 });
    expect(savingFor(plan({ month: 9.99, year: "99.90" }))).toEqual({
      amount: "19.98",
      percent: 16,
    });
  });

  it("rounds the percentage down", () => {
    // 19.99%
    expect(savingFor(plan({ month: 100, year: "960.12" }))?.percent).toBe(19);
    expect(savingFor(plan({ month: 100, year: 1195 }))).toEqual({ amount: "5.00", percent: null });
  });

  it("is null when a year saves nothing", () => {
    expect(savingFor(plan({ month: 10, year: 120 }))).toBeNull();
    expect(savingFor(plan({ month: 10, year: 130 }))).toBeNull();
    expect(savingFor(plan({ month: 10 }))).toBeNull();
    expect(savingFor(plan({ year: 100 }))).toBeNull();
    expect(savingFor({ ...about, price: "free" })).toBeNull();
    expect(savingFor({ ...about, price: "custom" })).toBeNull();
  });
});

const tiers: Tier[] = [
  { upTo: 100, unitAmount: "0.10" },
  { upTo: 1000, unitAmount: "0.08", flatAmount: 5 },
  { upTo: null, unitAmount: "0.05" },
];

describe("tieredCost", () => {
  it.each([
    [0, "0.00"],
    [1, "0.10"],
    [100, "10.00"],
    [101, "15.08"],
    [1000, "87.00"],
    [1001, "87.05"],
    [1_000_000, "50037.00"],
  ])("charges %i units at their own tiers: %s", (quantity, total) => {
    expect(tieredCost(quantity, tiers, "USD").total).toBe(total);
  });

  it("says what is charged at each tier", () => {
    const [first, second, third] = tiers;
    expect(tieredCost(1001, tiers, "USD").lines).toEqual([
      { ...first, from: 1, quantity: 100, total: "10.00" },
      { ...second, from: 101, quantity: 900, total: "77.00" },
      { ...third, from: 1001, quantity: 1, total: "0.05" },
    ]);
  });

  it("rounds a rate below a cent once, in the total of its line", () => {
    const rate = (unitAmount: number | string, flatAmount?: string): Tier[] => [
      { upTo: null, unitAmount, flatAmount },
    ];
    // 13.9986
    expect(tieredCost(3333, rate(0.0042), "USD").total).toBe("14.00");
    expect(tieredCost(1000, rate("0.0042"), "USD").total).toBe("4.20");
    // 0.0042 and 0.0042: rounded one by one they would be nothing.
    expect(tieredCost(1, rate("0.0042", "0.0042"), "USD").total).toBe("0.01");
  });

  it("has lines that add up to the total", () => {
    const uneven: Tier[] = [
      { upTo: 3, unitAmount: "0.335" },
      { upTo: 7, unitAmount: "0.1015", flatAmount: "0.333" },
      { upTo: null, unitAmount: "0.0042" },
    ];
    for (const quantity of [1, 3, 4, 7, 8, 3333]) {
      const { total, lines } = tieredCost(quantity, uneven, "USD");
      expect(
        sumMoney(
          lines.map((line) => line.total),
          "USD",
        ),
      ).toBe(total);
      expect(lines.reduce((sum, line) => sum + line.quantity, 0)).toBe(quantity);
    }
  });
});

describe("volumeCost", () => {
  it.each([
    [0, "0.00"],
    [100, "10.00"],
    [101, "13.08"],
    [1000, "85.00"],
    [1001, "50.05"],
  ])("charges all of %i units at the tier reached: %s", (quantity, total) => {
    expect(volumeCost(quantity, tiers, "USD").total).toBe(total);
  });

  it("has one line, or none for nothing", () => {
    expect(volumeCost(101, tiers, "USD").lines).toEqual([
      { ...tiers[1], from: 101, quantity: 101, total: "13.08" },
    ]);
    expect(volumeCost(0, [{ upTo: null, unitAmount: 1, flatAmount: 9 }], "USD")).toEqual({
      total: "0.00",
      lines: [],
    });
  });
});

describe.each([
  ["tieredCost", tieredCost],
  ["volumeCost", volumeCost],
])("the tiers of %s", (_, cost) => {
  it("may be in any order, and stay as they were given", () => {
    const mixed = [...tiers].reverse();
    expect(cost(1001, mixed, "USD")).toEqual(cost(1001, tiers, "USD"));
    expect(mixed).toEqual([...tiers].reverse());
  });

  it("bring the quantity to a whole number at or above 0", () => {
    expect(cost(-1, tiers, "USD").total).toBe("0.00");
    expect(cost(Number.NaN, tiers, "USD").total).toBe("0.00");
    expect(cost(100.4, tiers, "USD")).toEqual(cost(100, tiers, "USD"));
  });

  it("need a last one, also for a quantity below it", () => {
    expect(() => cost(5, tiers.slice(0, 2), "USD")).toThrow(
      "The last tier is missing: the one from 1001 up, with upTo null.",
    );
    expect(() => cost(0, [], "USD")).toThrow("the one from 1 up");
  });

  it("each have an end of their own, a whole number", () => {
    const ending = (upTo: number | null): Tier => ({ upTo, unitAmount: 1 });
    expect(() => cost(1, [ending(10), ending(10), ending(null)], "USD")).toThrow("have upTo 10");
    expect(() => cost(1, [ending(null), ending(null)], "USD")).toThrow("have upTo null");
    for (const upTo of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => cost(1, [ending(upTo), ending(null)], "USD")).toThrow("whole number from 1 up");
    }
  });
});

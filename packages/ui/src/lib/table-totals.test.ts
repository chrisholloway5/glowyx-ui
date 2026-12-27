import { describe, expect, it, vi } from "vitest";
import { aggregates, type PivotField, type PivotRow, pivotRows } from "./table-totals.js";

const { sum, average, min, max, count, distinct, median } = aggregates;

describe("aggregates", () => {
  it("adds decimals as people do", () => {
    expect(sum([0.1, 0.2])).toEqual({ value: 0.3, skipped: 0 });
    expect(sum(Array.from({ length: 1000 }, () => 0.01)).value).toBe(10);
    expect(sum([19.99, 5.01, -25]).value).toBe(0);
    // A large number on the way swallows the small one, unless what is lost is carried along.
    expect(sum([1e16, 1, -1e16]).value).toBe(1);
    expect(sum([1e-7, 2e-7]).value).toBe(3e-7);
    expect(average([0.1, 0.1, 0.1]).value).toBe(0.1);
  });

  it("leaves out what is no number, and says how much", () => {
    const mixed = [10, "12.50", null, undefined, Number.NaN, Number.POSITIVE_INFINITY, "", 20];
    expect(sum(mixed)).toEqual({ value: 30, skipped: 6 });
    // As 0 they would pull it down to 3.75.
    expect(average(mixed)).toEqual({ value: 15, skipped: 6 });
    expect(min(mixed).value).toBe(10);
    expect(max([-3, "7", -8]).value).toBe(-3);
  });

  it("counts what is there, a text too", () => {
    const values = ["Paid", "Paid", " ", null, 0, new Date(5), new Date(5), new Date("no")];
    expect(count(values)).toEqual({ value: 5, skipped: 3 });
    expect(distinct(values)).toEqual({ value: 3, skipped: 3 });
  });

  it("finds the middle by size and leaves the list as it is", () => {
    const values = [10, 9, 100, 1];
    expect(median(values).value).toBe(9.5);
    expect(median([10, 9, 100]).value).toBe(10);
    expect(values).toEqual([10, 9, 100, 1]);
  });

  it("has no sum, average, end or middle of nothing", () => {
    for (const work of [sum, average, min, max, median]) {
      expect(work([])).toEqual({ value: null, skipped: 0 });
      expect(work(["none"])).toEqual({ value: null, skipped: 1 });
    }
    expect(count([]).value).toBe(0);
    expect(distinct([null]).value).toBe(0);
  });

  it("takes more values than a function takes arguments", () => {
    expect(max(Array.from({ length: 300_000 }, (_, i) => i)).value).toBe(299_999);
  });
});

interface Sale {
  country: string | null;
  city: string;
  month: string;
  amount: number | string | null;
}
const sale = (country: Sale["country"], city: string, month: string, amount: Sale["amount"]) => ({
  country,
  city,
  month,
  amount,
});
const sales: Sale[] = [
  sale("Spain", "Vigo", "March", 10),
  sale("Spain", "Vigo", "January", 20),
  sale("Spain", "Lugo", "January", 60),
  sale("Norway", "Bergen", "March", 100),
  sale(null, "At sea", "April", "unknown"),
];
const fields: PivotField<Sale>[] = [
  { id: "country", label: "Country", kind: "group", value: (row) => row.country },
  { id: "city", label: "City", kind: "group", value: (row) => row.city },
  { id: "month", label: "Month", kind: "group", value: (row) => row.month },
  { id: "amount", label: "Amount", kind: "number", value: (row) => row.amount },
];
const namesOf = ({ path }: Pick<PivotRow, "path">) => path.map(({ text }) => text).join(" / ");
const valuesOf = ({ cells, total }: PivotRow) =>
  [...cells, total].map((cell) => cell[0]?.value ?? null);

describe("pivotRows", () => {
  it("works a total average out from the rows, and not from the averages", () => {
    const { rows, totals, columns } = pivotRows(sales, fields, {
      down: ["country"],
      across: ["month"],
      measures: [{ field: "amount", total: "average" }],
    });
    // As the calendar has them, and not by the letter.
    expect(columns.map(namesOf)).toEqual(["January", "March", "April"]);
    expect(rows.map(namesOf)).toEqual(["Norway", "Spain", "None"]);
    expect(rows.map(valuesOf)).toEqual([
      [null, 100, null, 100],
      // The average of 40 and 10 would be 25.
      [40, 10, null, 30],
      [null, null, null, null],
    ]);
    expect(valuesOf(totals)).toEqual([40, 55, null, 47.5]);
    expect(totals.total).toEqual([{ value: 47.5, skipped: 1, count: 5 }]);
  });

  it("tells a pair that doesn't occur from one without numbers", () => {
    const { rows } = pivotRows(sales, fields, {
      down: ["country"],
      across: ["month"],
      measures: [{ field: "amount", total: "count" }],
    });
    expect(rows[0]?.cells[0]).toEqual([{ value: null, skipped: 0, count: 0 }]);
    expect(rows[2]?.cells[2]).toEqual([{ value: 1, skipped: 0, count: 1 }]);
  });

  it("puts the sum of a group before what is in it", () => {
    const { rows, columns, totals, down } = pivotRows(sales, fields, {
      down: ["country", "city"],
      across: [],
      measures: [
        { field: "amount", total: "sum" },
        { field: "city", total: "distinct" },
      ],
    });
    expect(columns).toEqual([]);
    expect(down).toEqual([
      { field: "country", label: "Country" },
      { field: "city", label: "City" },
    ]);
    expect(rows.map(namesOf)).toEqual([
      "Norway",
      "Norway / Bergen",
      "Spain",
      "Spain / Lugo",
      "Spain / Vigo",
      "None",
      "None / At sea",
    ]);
    expect(rows[2]?.total.map(({ value }) => value)).toEqual([90, 2]);
    expect(totals.total.map(({ value }) => value)).toEqual([190, 4]);
    expect(new Set(rows.map(({ key }) => key)).size).toBe(rows.length);
  });

  it("writes a day in the zone that it is given", () => {
    const fields = [
      { id: "sent", label: "Sent", kind: "group" as const, value: (row: Date) => row },
    ];
    const value = { down: ["sent"], across: [], measures: [] };
    const heading = (timeZone: string) =>
      pivotRows([new Date("2026-12-24T18:00:00Z")], fields, value, { timeZone }).rows[0]?.path[0]
        ?.text;
    expect(heading("Pacific/Auckland")).toBe("Dec 25, 2026");
    expect(heading("Pacific/Honolulu")).toBe("Dec 24, 2026");
  });

  it("orders headings as what they are", () => {
    const headings = (values: (string | number | Date | null)[], locale?: string) =>
      pivotRows(
        values.map((value) => ({ value })),
        [{ id: "value", label: "", kind: "group", value: (row) => row.value }],
        { down: ["value"], across: [], measures: [] },
        { locale, noValueLabel: "–" },
      ).rows.map(namesOf);
    expect(headings([10, null, 9, 2026])).toEqual(["9", "10", "2026", "–"]);
    expect(headings(["Sun", "Mon", "Fri"])).toEqual(["Mon", "Fri", "Sun"]);
    expect(headings(["Oct", "Sept", "May"])).toEqual(["May", "Sept", "Oct"]);
    expect(headings(["März", "Jan.", "Mai"], "de")).toEqual(["Jan.", "März", "Mai"]);
    // One that is no month, and they are words like any other.
    expect(headings(["May", "April", "June", "Ann"])).toEqual(["Ann", "April", "June", "May"]);
    expect(headings(["Week 10", "Week 9"])).toEqual(["Week 9", "Week 10"]);
    expect(headings(["z", "ä"], "de")).toEqual(["ä", "z"]);
    expect(headings(["z", "ä"], "sv")).toEqual(["z", "ä"]);
    const [late, early] = [new Date(2026, 2, 14), new Date(2025, 11, 1)];
    expect(headings([late, early, new Date(late), new Date("no")])).toEqual([
      "Dec 1, 2025",
      "Mar 14, 2026",
      "–",
    ]);
  });

  it("takes a field's own order and its own words", () => {
    const sizes = ["low", "medium", "high"];
    const { rows } = pivotRows(
      [{ risk: "high" }, { risk: "" }, { risk: "low" }, { risk: "medium" }],
      [
        {
          id: "risk",
          label: "Risk",
          kind: "group",
          value: (row) => row.risk,
          format: (value) => String(value).toUpperCase(),
          compare: (a, b) => sizes.indexOf(String(a)) - sizes.indexOf(String(b)),
        },
      ],
      { down: ["risk"], across: [], measures: [] },
    );
    expect(rows.map(namesOf)).toEqual(["LOW", "MEDIUM", "HIGH", "None"]);
  });

  it("reads each row once, and leaves the rows as they are", () => {
    const value = vi.fn((row: { n: number }) => row.n % 3);
    const amount = vi.fn((row: { n: number }) => row.n);
    const rows = Object.freeze(Array.from({ length: 50 }, (_, n) => Object.freeze({ n })));
    pivotRows(
      rows,
      [
        { id: "group", label: "", kind: "group", value },
        { id: "n", label: "", kind: "number", value: amount },
      ],
      { down: ["group"], across: [], measures: [{ field: "n", total: "sum" }] },
    );
    expect(value).toHaveBeenCalledTimes(50);
    expect(amount).toHaveBeenCalledTimes(50);
  });

  it("does without fields that are gone, and without rows", () => {
    const choice = {
      down: ["gone", "country", "country"],
      across: ["country", "month"],
      measures: [
        { field: "gone", total: "sum" as const },
        { field: "amount", total: "sum" as const },
      ],
    };
    const { down, across, measures } = pivotRows(sales, fields, choice);
    expect(down.map(({ field }) => field)).toEqual(["country"]);
    expect(across.map(({ field }) => field)).toEqual(["month"]);
    expect(measures).toEqual([{ field: "amount", label: "Amount", total: "sum" }]);

    const empty = pivotRows([], fields, choice);
    expect([empty.rows, empty.columns]).toEqual([[], []]);
    expect(empty.totals.total).toEqual([{ value: null, skipped: 0, count: 0 }]);
  });

  it("gives data that a server can send", () => {
    const result = pivotRows(sales, fields, {
      down: ["country"],
      across: ["month"],
      measures: [{ field: "amount", total: "sum" }],
    });
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });
});

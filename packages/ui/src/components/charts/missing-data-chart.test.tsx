import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { quickest } from "../../../test/quickest.js";
import { isHole, missingData, missingOrder, missingStrips } from "../../lib/missing-data-math.js";
import { MissingDataChart, type MissingDataChartProps } from "./missing-data-chart.js";

interface Person {
  name: string;
  phone?: string | null;
  mail?: string;
  age?: number;
  news?: boolean;
}
const people: Person[] = [
  { name: "Ada", phone: null, mail: "", age: 0, news: false },
  { name: "Ben", phone: "1", mail: "b@example.com", age: Number.NaN, news: true },
  { name: "Cleo", mail: "", age: 41 },
  { name: "Dov", phone: "4", mail: "d@example.com", age: 33, news: true },
];
const columns = [
  { id: "name", label: "Name" },
  { id: "phone", label: "Phone" },
  { id: "mail", label: "Mail" },
  { id: "age", label: "Age" },
  { id: "news", label: "News" },
];

describe("missingData", () => {
  it("counts holes by hand, and takes 0 and false as there", () => {
    const { total, columns: counted, together } = missingData(people, columns);
    expect(total).toBe(4);
    expect(counted.map((one) => one.missing)).toEqual([0, 2, 2, 1, 1]);
    expect(together).toEqual([
      { ids: ["phone", "mail"], count: 2 },
      { ids: ["phone", "news"], count: 1 },
      { ids: ["mail", "news"], count: 1 },
    ]);
  });

  it("takes a column's own value, and the app's idea of missing", () => {
    const own = missingData(
      people,
      [{ id: "x", value: (row: Person) => row.age }],
      (value) => value === 0,
    );
    expect(own.columns).toEqual([{ id: "x", missing: 1 }]);
    expect(missingData([], columns).columns[0]).toEqual({ id: "name", missing: 0 });
  });

  it("names the pair that is missing together most often first", () => {
    const rows = [
      { a: null, b: null, c: 1 },
      { a: 1, b: null, c: null },
      { a: 1, b: null, c: null },
    ];
    const { together } = missingData(rows, [{ id: "a" }, { id: "b" }, { id: "c" }]);
    expect(together).toEqual([
      { ids: ["b", "c"], count: 2 },
      { ids: ["a", "b"], count: 1 },
    ]);
  });

  it("draws the most common pattern of holes first, and numbers in their order", () => {
    const rows = [{ a: 3 }, { a: null, b: 1 }, { a: 10, b: null }, { a: 2, b: null }];
    const table = rows as { a?: number | null; b?: number | null }[];
    const data = missingData(table, [{ id: "a" }, { id: "b" }]);
    // Row 0 has no b either, as rows 2 and 3.
    expect([...missingOrder(table, data, "pattern")]).toEqual([0, 2, 3, 1]);
    expect([...missingOrder(table, data, { value: (row) => row.a })]).toEqual([3, 0, 2, 1]);
  });

  it("handles 100,000 rows by 30 columns in 100 ms", () => {
    const rows = Array.from({ length: 100_000 }, (_, i) =>
      Object.fromEntries(
        Array.from({ length: 30 }, (_, c) => [`c${c}`, (i * 7 + c * 3) % 11 === 0 ? null : i]),
      ),
    );
    const wide = Array.from({ length: 30 }, (_, c) => ({ id: `c${c}` }));
    expect(quickest(100, () => missingData(rows, wide))).toBeLessThan(100);
  });

  it("finds a single hole in 100,000 rows in a strip of its own strength", () => {
    const rows = Array.from({ length: 100_000 }, (_, i) => ({ a: i === 77_777 ? null : 1 }));
    const data = missingData(rows, [{ id: "a" }]);
    const strips = missingStrips(data.holes, missingOrder(rows, data, undefined), 200);
    expect(strips[0]?.filter((share) => share > 0)).toHaveLength(1);
    expect(strips[0]).toHaveLength(200);
    expect(isHole(data.holes[0] as Uint32Array, 77_777)).toBe(true);
  });

  it("orders rows by a column, with what is missing last, or by their holes", () => {
    const data = missingData(people, columns);
    const by = (field: keyof Person) => [
      ...missingOrder(people, data, { value: (row) => row[field] }),
    ];
    expect(by("age")).toEqual([0, 3, 2, 1]);
    expect(by("name")).toEqual([0, 1, 2, 3]);
    expect(by("phone")).toEqual([1, 3, 0, 2]);
    // Rows with holes first, the same holes side by side.
    const rows = [{ a: 1 }, { a: null }, { a: 1 }, { a: null }];
    expect([...missingOrder(rows, missingData(rows, [{ id: "a" }]), "pattern")]).toEqual([
      1, 3, 0, 2,
    ]);
  });
});

const change = vi.fn();
const chart = (props: Partial<MissingDataChartProps<Person>> = {}) => (
  <MissingDataChart<Person>
    rows={people}
    columns={columns}
    label="People"
    locale="en-US"
    onValueChange={change}
    {...props}
  />
);
const items = () => within(screen.getByRole("group", { name: "Columns" })).getAllByRole("button");
const names = () => items().map((one) => one.dataset.column);
const pairs = () =>
  [...document.querySelectorAll('[data-slot="missing-data-chart-pair"]')].map(
    (one) => one.textContent,
  );
const holes = (column: string) =>
  [...document.querySelectorAll(`g[data-column="${column}"] path`)].map((one) =>
    one.getAttribute("data-level"),
  );

describe("MissingDataChart", () => {
  it("writes each column with its holes and share, and what is missing together", () => {
    render(chart());
    expect(items()[1]).toHaveAccessibleName("Phone: 50%, 2 missing");
    expect(screen.getByRole("row", { name: "Age 1 25%" })).toBeInTheDocument();
    expect(pairs()[0]).toBe("Phone and Mail are missing together in 2 rows.");
    expect(pairs()[1]).toBe("Phone and News are missing together in 1 row.");
    expect(holes("name")).toEqual([]);
    expect(holes("phone")).toEqual(["1"]);
    const figure = screen.getByRole("figure", { name: "People" });
    expect(figure).toHaveAccessibleDescription(
      "4 of 5 columns have holes in 4 rows. Phone has the most, 50%.",
    );
  });

  it("never reads a share as none or all when it isn't", () => {
    const rows = Array.from({ length: 100_000 }, (_, i) => ({
      name: String(i),
      phone: i === 0 ? null : "1",
      mail: i === 0 ? "x" : "",
    }));
    render(chart({ rows }));
    expect(items()[1]).toHaveTextContent("0.001%");
    expect(items()[2]).toHaveTextContent("99.999%");
    expect(items()[3]).toHaveTextContent("100%");
    expect(items()[0]).toHaveTextContent("0%");
  });

  it("is one tab stop, walked by arrows, and picks a column", () => {
    render(chart());
    expect(items().map((one) => one.tabIndex)).toEqual([0, -1, -1, -1, -1]);
    act(() => items()[0]?.focus());
    fireEvent.keyDown(items()[0] as Element, { key: "ArrowDown" });
    expect(document.activeElement).toBe(items()[1]);
    fireEvent.keyDown(items()[1] as Element, { key: "End" });
    expect(document.activeElement).toBe(items()[4]);
    fireEvent.keyDown(items()[4] as Element, { key: "ArrowRight" });
    expect(document.activeElement).toBe(items()[4]);
    fireEvent.keyDown(items()[4] as Element, { key: "ArrowLeft", ctrlKey: true });
    expect(document.activeElement).toBe(items()[4]);
    fireEvent.click(items()[4] as Element);
    expect(change).toHaveBeenLastCalledWith("news");
    expect(items()[4]).toHaveAttribute("aria-pressed", "true");
    expect(
      document.querySelector('g[data-column="news"] [data-slot="missing-data-chart-mark"]'),
    ).not.toBeNull();
    fireEvent.click(items()[4] as Element);
    expect(change).toHaveBeenLastCalledWith(null);
  });

  it("marks what is pointed at, in the list and in the drawing", () => {
    render(chart({ value: "age" }));
    const mark = () =>
      document
        .querySelector('[data-slot="missing-data-chart-mark"]')
        ?.parentElement?.getAttribute("data-column");
    expect(mark()).toBe("age");
    fireEvent.pointerEnter(items()[1] as Element);
    expect(mark()).toBe("phone");
    fireEvent.pointerLeave(items()[1] as Element);
    fireEvent.pointerEnter(document.querySelector('g[data-column="mail"]') as Element);
    expect(mark()).toBe("mail");
    fireEvent.pointerLeave(
      document.querySelector('[data-slot="missing-data-chart-plot"]') as Element,
    );
    expect(mark()).toBe("age");
    fireEvent.click(items()[1] as Element);
    expect(mark()).toBe("age");
  });

  it("puts the column with the most holes first, and keeps the focus when its column goes", async () => {
    const { rerender } = render(chart({ sort: "most-missing" }));
    expect(names()).toEqual(["phone", "mail", "age", "news", "name"]);
    act(() => items()[2]?.focus());
    rerender(chart({ sort: "most-missing", columns: columns.filter((one) => one.id !== "age") }));
    await act(() => Promise.resolve());
    expect(document.activeElement).toBe(items()[0]);
  });

  it("follows the rows: by a column, and by their holes", () => {
    const rows = [
      { name: "b", phone: null },
      { name: "a", phone: "1" },
    ];
    const only = columns.slice(0, 2);
    const first = () =>
      document.querySelector('g[data-column="phone"] path')?.getAttribute("d")?.split(" ")[1];
    const { rerender } = render(chart({ rows, columns: only }));
    expect(first()).toMatch(/^0h/);
    rerender(chart({ rows, columns: only, sortRowsBy: "name" }));
    expect(first()).toMatch(/^50h/);
    rerender(chart({ rows, columns: only, sortRowsBy: "name", view: "together" }));
    expect(first()).toMatch(/^0h/);
  });

  it("names only five pairs and counts the rest", () => {
    const rows = [{ name: "", phone: "", mail: "", news: "" as never }];
    render(chart({ rows }));
    expect(pairs()).toHaveLength(5);
    expect(screen.getByText("And 5 more pairs.")).toBeInTheDocument();
  });

  it("says there are no holes, and that there are no rows", () => {
    const { rerender } = render(chart({ rows: [people[3] as Person] }));
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "No column has a hole in 1 row.",
    );
    expect(document.querySelector('[data-slot="missing-data-chart-together"]')).toBeNull();
    rerender(chart({ rows: [] }));
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("writes in the reader's digits, and keeps the root's class and ref", () => {
    const ref = createRef<HTMLElement>();
    render(chart({ locale: "ar-EG", ref, className: "opacity-50" } as never));
    expect(ref.current).toHaveClass("opacity-50");
    expect(pairs()[0]).toContain("٢");
  });

  it("renders on a server and has no axe violations", async () => {
    expect(renderToString(chart())).toContain("Missing together");
    render(chart());
    await expectNoA11yViolations(document.body);
  });
});

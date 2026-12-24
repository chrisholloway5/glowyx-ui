import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import { BarRaceChart, type BarRaceChartProps } from "./bar-race-chart.js";

interface Row {
  year: number;
  city: string;
  people: number | null;
}
/** One list of values for each city, one for each year from 2000 on. */
const rowsOf = (cities: Record<string, readonly (number | null)[]>): Row[] =>
  Object.entries(cities).flatMap(([city, values]) =>
    values.map((people, i) => ({ city, year: 2000 + i, people })),
  );
const cities = rowsOf({
  Oslo: [71, 72, 74, 80],
  Bergen: [60, 73, 75, 78],
  Tromso: [41, null, 43, 90],
});

const chart = (props: Partial<BarRaceChartProps<Row>> = {}) => (
  <BarRaceChart<Row>
    data={cities}
    index="year"
    nameKey="city"
    valueKey="people"
    valueLabel="People"
    timeLabel="Year"
    label="Cities"
    locale="en-US"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="bar-race-chart-${name}"]`));
/** The names in sight, from the first place to the last. */
const ranking = () =>
  slots("row")
    .sort((a, b) => Number.parseFloat(a.style.top) - Number.parseFloat(b.style.top))
    .map((row) => row.dataset.name);
const row = (name: string) => slots("row").find((one) => one.dataset.name === name);
const numberOf = (name: string) => row(name)?.querySelector('[data-slot$="-value"]')?.textContent;
const colorOf = (name: string) => row(name)?.style.getPropertyValue("--chart-color");
const slider = () => screen.getByRole("slider", { name: "Cities" });
const time = () => screen.getByRole("slider", { name: "Year" });
const goTo = (step: number) => fireEvent.change(time(), { target: { value: String(step) } });
const button = () => screen.getByRole("button");
/** What was said last, by the chart itself. */
const said = () => slots("player")[0]?.querySelector(':scope > [role="status"]')?.textContent;
/** Lets time pass, frame by frame, and React render after each, as in a browser. */
function pass(ms: number) {
  for (let i = 0; i < ms / 16; i++) act(() => vi.advanceTimersByTime(16));
}
const seen = () => act(() => triggerIntersection(screen.getByRole("figure"), true));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  act(() => setReducedMotion(false));
});

describe("BarRaceChart", () => {
  it("doesn't play before it is asked to", () => {
    render(chart());
    seen();
    pass(2500);
    expect(time()).toHaveAttribute("aria-valuetext", "2000");
    expect(button()).toHaveAccessibleName("Play");
    fireEvent.click(button());
    expect(button()).toHaveAccessibleName("Pause");
    pass(1100);
    expect(time()).toHaveAttribute("aria-valuetext", "2001");
  });

  it("glides between two times, with no more digits than the data has", () => {
    render(chart({ defaultPlaying: true }));
    seen();
    const values = new Set<string>();
    const tops = new Set<string>();
    for (let i = 0; i < 60; i++) {
      pass(16);
      values.add(numberOf("Bergen") ?? "");
      tops.add(row("Bergen")?.style.top ?? "");
    }
    expect(values.size).toBeGreaterThan(5);
    for (const value of values) expect(value).toMatch(/^\d+$/);
    expect(tops.size).toBeGreaterThan(3);
  });

  it("writes the same digits all the way, and the number as it is when it stands", () => {
    render(chart({ data: rowsOf({ A: [7.9, 8.1], B: [1, 4] }) }));
    seen();
    expect(numberOf("B")).toBe("1");
    fireEvent.click(button());
    for (let i = 0; i < 50; i++) {
      pass(16);
      expect(numberOf("A")).toMatch(/^\d\.\d$/);
      expect(numberOf("B")).toMatch(/^\d\.\d$/);
    }
    pass(600);
    expect(numberOf("B")).toBe("4");
  });

  it("brings in a new leader with its own number, and no longer than the plot", () => {
    render(chart({ data: rowsOf({ A: [5, 5], B: [null, 80] }), defaultPlaying: true }));
    seen();
    pass(850);
    expect(numberOf("B")).toBe("80");
    const bar = row("B")?.querySelector<HTMLElement>('[data-slot$="-bar"]');
    expect(Number.parseFloat(bar?.style.width ?? "")).toBeLessThanOrEqual(100);
  });

  it("goes in whole steps with reduced motion", () => {
    act(() => setReducedMotion(true));
    render(chart());
    seen();
    fireEvent.click(button());
    pass(1900);
    expect(ranking()).toEqual(["Oslo", "Bergen", "Tromso"]);
    expect(numberOf("Bergen")).toBe("60");
    pass(200);
    expect(ranking()).toEqual(["Bergen", "Oslo"]);
    expect(numberOf("Bergen")).toBe("73");
  });

  it("stands at a real time when it is paused", () => {
    render(chart());
    seen();
    fireEvent.click(button());
    pass(600);
    expect(numberOf("Bergen")).not.toBe("60");
    fireEvent.click(button());
    pass(300);
    expect(numberOf("Bergen")).toBe("60");
    expect(row("Oslo")?.style.top).toBe("0%");
  });

  it("keeps the colour of a name that leaves and comes back", () => {
    render(chart({ animate: "none" }));
    const color = colorOf("Tromso");
    expect(color).toBeTruthy();
    goTo(1);
    expect(row("Tromso")).toBeUndefined();
    goTo(3);
    expect(ranking()[0]).toBe("Tromso");
    expect(colorOf("Tromso")).toBe(color);
  });

  it("takes colours and pictures by name", () => {
    render(chart({ colors: { Oslo: "red" }, icons: { Oslo: <svg data-testid="flag" /> } }));
    expect(colorOf("Oslo")).toBe("red");
    expect(colorOf("Bergen")).not.toBe("red");
    expect(row("Oslo")).toContainElement(screen.getAllByTestId("flag")[0] ?? null);
  });

  it("doesn't let equal values change places", () => {
    render(chart({ data: rowsOf({ A: [1, 5, 5], B: [2, 5, 5] }), animate: "none" }));
    for (const step of [1, 2, 1]) {
      goTo(step);
      expect(ranking()).toEqual(["B", "A"]);
    }
  });

  it("shows no more than top, and as many places as are ever taken", () => {
    const data = rowsOf(
      Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`City ${i}`, [i + 1]])),
    );
    const { rerender } = render(chart({ data }));
    expect(ranking()).toHaveLength(10);
    expect(ranking()[0]).toBe("City 13");
    rerender(chart({ data, top: 3 }));
    expect(ranking()).toEqual(["City 13", "City 12", "City 11"]);
    expect(row("City 13")?.style.height).toBe("33.333%");
    rerender(chart({ top: 20 }));
    expect(row("Oslo")?.style.height).toBe("33.333%");
  });

  it("says who leads when it stops and when somebody moves the slider, and nothing meanwhile", () => {
    render(chart());
    seen();
    expect(slots("description")[0]).toHaveTextContent("2000: 1 Oslo 71, 2 Bergen 60, 3 Tromso 41.");
    goTo(2);
    pass(600);
    expect(said()).toBe("1 Bergen 75, 2 Oslo 74, 3 Tromso 43");
    fireEvent.click(button());
    pass(900);
    expect(said()).toBe("");
    pass(900);
    expect(said()).toBe("1 Tromso 90, 2 Oslo 80, 3 Bergen 78");
  });

  it("says nothing when its owner moves it", () => {
    const { rerender } = render(chart({ step: 0 }));
    rerender(chart({ step: 2 }));
    pass(800);
    expect(ranking()[0]).toBe("Bergen");
    expect(said()).toBe("");
  });

  it("doesn't take an owner's step for the reader's after it has refused one", () => {
    const { rerender } = render(chart({ step: 0, onStepChange: () => {} }));
    goTo(3);
    pass(800);
    rerender(chart({ step: 2, onStepChange: () => {} }));
    pass(800);
    expect(ranking()[0]).toBe("Bergen");
    expect(said()).toBe("");
  });

  it("writes places in the reader's figures", () => {
    render(chart({ locale: "ar-EG" }));
    expect(slider()).toHaveAttribute("aria-valuetext", "Oslo: People ٧١, Place ١");
  });

  it("leaves step and playing to an owner who holds them", () => {
    const onStepChange = vi.fn();
    const onPlayingChange = vi.fn();
    render(chart({ step: 1, playing: false, onStepChange, onPlayingChange }));
    goTo(3);
    expect(onStepChange).toHaveBeenCalledWith(3);
    fireEvent.click(button());
    expect(onPlayingChange).toHaveBeenCalledWith(true);
    expect(time()).toHaveAttribute("aria-valuetext", "2001");
  });

  it("walks the bars from the first place on, each with its value and its place", () => {
    render(chart());
    expect(slider()).toHaveAttribute("aria-valuetext", "Oslo: People 71, Place 1");
    fireEvent.keyDown(slider(), { key: "ArrowDown" });
    expect(slider()).toHaveAttribute("aria-valuetext", "Bergen: People 60, Place 2");
    expect(slots("active")).toHaveLength(1);
  });

  it("has a table with the last ranking and the best place of each", () => {
    render(chart({ data: [...cities, { city: "Bodo", year: 2000, people: 99 }] }));
    const table = screen.getByRole("table");
    const cells = within(table)
      .getAllByRole("row")
      .map((one) => Array.from(one.children, (cell) => cell.textContent));
    expect(cells).toEqual([
      ["city", "2003", "Place", "Best place"],
      ["Tromso", "90", "1", "1 (2003)"],
      ["Oslo", "80", "2", "2 (2000)"],
      ["Bergen", "78", "3", "1 (2001)"],
      ["Bodo", "No data", "No data", "1 (2000)"],
    ]);
  });

  it("lets one name be followed, and the others stand back", () => {
    const onValueChange = vi.fn();
    const fill = (name: string) =>
      row(name)?.querySelector<HTMLElement>('[data-slot$="-bar"]')?.style.background;
    const { rerender } = render(chart({ onValueChange }));
    const before = fill("Bergen");
    fireEvent.keyDown(slider(), { key: "Enter" });
    expect(onValueChange).toHaveBeenCalledWith("Oslo");
    rerender(chart({ value: "Oslo", onValueChange }));
    expect(fill("Bergen")).not.toBe(before);
  });

  it("writes the sum of everybody, also of those that aren't in sight", () => {
    render(chart({ total: true, top: 1, totalLabel: "All" }));
    expect(slots("total")[0]).toHaveTextContent("All172");
  });

  it("writes dates in full, and sorts them", () => {
    const data = ["2026-03", "2026-01", "2026-02"].map((month, i) => ({ month, name: "A", n: i }));
    render(
      <BarRaceChart
        data={data}
        index="month"
        indexScale="time"
        nameKey="name"
        valueKey="n"
        timeLabel="Year"
        label="Cities"
        locale="en-US"
      />,
    );
    expect(time()).toHaveAttribute("aria-valuetext", "January 2026");
    expect(numberOf("A")).toBe("1");
  });

  it("draws negative values, zeros, one row and none", () => {
    const { rerender } = render(chart({ data: rowsOf({ A: [4], B: [0], C: [-4] }) }));
    const bar = (name: string) =>
      row(name)?.querySelector<HTMLElement>('[data-slot$="-bar"]')?.style;
    expect([bar("A")?.left, bar("A")?.width]).toEqual(["50%", "50%"]);
    expect([bar("C")?.left, bar("C")?.width]).toEqual(["0%", "50%"]);
    expect(bar("B")?.width).toBe("0%");
    rerender(chart({ data: rowsOf({ A: [0] }) }));
    pass(300);
    expect(bar("A")?.width).toBe("0%");
    expect(screen.queryByRole("slider", { name: "Year" })).toBeNull();
    rerender(chart({ data: [] }));
    expect(screen.getByRole("figure")).toHaveTextContent("No data");
  });

  it("hands on its ref and draws itself on a server", () => {
    const ref = createRef<HTMLElement>();
    render(
      <BarRaceChart
        data={cities}
        index="year"
        nameKey="city"
        valueKey="people"
        label="Cities"
        ref={ref}
      />,
    );
    expect(ref.current?.tagName).toBe("FIGURE");
    expect(renderToString(chart())).toContain("Bergen");
  });

  it("has no accessibility violations", async () => {
    vi.useRealTimers();
    const { container } = render(chart({ total: true, labels: "beside" }));
    await expectNoA11yViolations(container);
  });
});

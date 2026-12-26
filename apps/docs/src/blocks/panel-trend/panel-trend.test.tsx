// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { PanelTrend } from "./panel-trend";
import * as data from "./panel-trend-data";
import {
  alike,
  changeOf,
  layersOf,
  stepsOf,
  stretchesOf,
  sum,
  usualStep,
} from "./panel-trend-rows";

afterEach(cleanup);

testSectionContract(PanelTrend, {
  // A page has many panels, and as many landmarks would be none.
  landmark: "none",
  looks: [
    { defaultSplit: "district" },
    { defaultSplit: "customer", defaultStep: "day" },
    { status: "loading", trend: null },
    { status: "error", onRetry: () => {} },
  ],
  optional: { period: null, comparison: null, link: null },
  data,
  later: data.trend.splits?.flatMap(({ name, parts }) => [name, ...parts.map((one) => one.name)]),
});

/** Ten days, of which the last three are still to come. */
const running = (parts: readonly data.TrendPart[] = []): data.Trend => ({
  start: "2026-06-01",
  values: [10, 10, 10, 10, 10, 10, 10, null, null, null],
  before: [8, 8, 8, 8, 8, 8, 8, 8, 8, 8],
  splits: [{ id: "place", name: "Place", parts }],
});
const part = (id: string, amount: number, before?: number): data.TrendPart => ({
  id,
  name: `Place ${id}`,
  values: Array.from({ length: 7 }, () => amount),
  ...(before !== undefined && { before }),
});

describe("the figures", () => {
  it("holds a running time against as many days of the one before", () => {
    const { values, before } = running();
    expect(alike(values, before)).toEqual([70, 56]);
    render(<PanelTrend trend={running()} format={{}} />);
    expect(screen.getByText("+25%")).toBeTruthy();
  });

  it("joins days to weeks and months, and marks those that aren't whole", () => {
    const trend: data.Trend = { start: "2026-05-28", values: Array.from({ length: 40 }, () => 1) };
    expect(
      stretchesOf(trend, "week", 1).map(({ day, from, to, isCut }) => [day, to - from, isCut]),
    ).toEqual([
      ["2026-05-28", 4, true],
      ["2026-06-01", 7, false],
      ["2026-06-08", 7, false],
      ["2026-06-15", 7, false],
      ["2026-06-22", 7, false],
      ["2026-06-29", 7, false],
      ["2026-07-06", 1, true],
    ]);
    expect(stretchesOf(trend, "month", 1).map(({ to, from }) => to - from)).toEqual([4, 30, 6]);
    // A week that is still running isn't whole either.
    const { isCut } = stretchesOf(running(), "week", 1)[1] ?? {};
    expect(isCut).toBe(true);
  });

  it("offers the steps that make sense, and none where weeks can't be made into months", () => {
    const of = (count: number, every?: data.Trend["every"]): data.Trend => ({
      start: "2026-01-01",
      values: Array.from({ length: count }, () => 1),
      ...(every && { every }),
    });
    expect(stepsOf(of(7))).toEqual(["day"]);
    expect(stepsOf(of(28))).toEqual(["day", "week"]);
    expect(stepsOf(of(84))).toEqual(["day", "week", "month"]);
    expect(stepsOf(of(84, "week"))).toEqual(["week"]);
    expect([28, 84, 365].map((count) => usualStep(of(count)))).toEqual(["day", "week", "month"]);
  });

  it("says no percentage of nothing, and none of a loss", () => {
    expect([changeOf(5, 0), changeOf(5, -2), changeOf(null, 2), changeOf(3, 2)]).toEqual([
      null,
      null,
      null,
      0.5,
    ]);
  });

  it("makes everything beyond the five largest into Other, and still adds up", () => {
    const parts = [3, 9, 1, 8, 2, 7, 6, 5].map((amount, at) => part(String(at), amount, amount));
    const total = Array.from({ length: 7 }, () => 41);
    const { layers, others } = layersOf(parts, total, { other: "Other", rest: "None" });
    expect(layers.map(({ name }) => name)).toEqual([
      "Place 1",
      "Place 3",
      "Place 5",
      "Place 6",
      "Place 7",
      "Other",
    ]);
    expect(others.map(({ name }) => name)).toEqual(["Place 0", "Place 4", "Place 2"]);
    expect(layers.reduce((all, one) => all + one.sum, 0)).toBe(sum(total));
    expect(layers.at(-1)?.before).toBe(6);
  });

  it("keeps the colour of a part when its rank changes", () => {
    const coloursOf = (amounts: number[]) =>
      Object.fromEntries(
        layersOf(
          amounts.map((amount, at) => part(String(at), amount)),
          [],
          { other: "Other", rest: "None" },
        ).layers.map(({ name, color }) => [name, color]),
      );
    const before = coloursOf([9, 8, 7, 6, 5, 1, 1]);
    const after = coloursOf([5, 6, 7, 8, 9, 1, 1]);
    expect(after).toEqual(before);
    expect(new Set(Object.values(before)).size).toBe(6);
    // Two that want the same one: both have one, and not the same.
    const others = Object.values(coloursOf([9, 1, 7, 6, 5, 8, 1]));
    expect(new Set(others).size).toBe(6);
  });

  it("shows what no part accounts for", () => {
    const { layers } = layersOf([part("a", 6)], Array(7).fill(10), { other: "O", rest: "Unknown" });
    expect(layers.map(({ name, sum: all }) => [name, all])).toEqual([
      ["Place a", 42],
      ["Unknown", 28],
    ]);
    const exact = layersOf([part("a", 10)], Array(7).fill(10), { other: "O", rest: "Unknown" });
    expect(exact.layers).toHaveLength(1);
  });
});

/** Chooses in one of the two selects. */
async function choose(select: string, option: string) {
  fireEvent.click(screen.getByRole("combobox", { name: select }));
  const item = await screen.findByRole("option", { name: option });
  // Base UI lets a press count only on what the pointer has been on.
  fireEvent.pointerMove(item);
  fireEvent.mouseMove(item);
  await act(async () => fireEvent.click(item));
}

const legend = () =>
  within(screen.getByRole("table", { name: "" }))
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.textContent);

describe("PanelTrend", () => {
  it("shows the total with its change, and says which step moved most", () => {
    render(<PanelTrend />);
    expect(screen.getByText("500.6M L")).toBeTruthy();
    expect(screen.getByText("+9.6%")).toBeTruthy();
    expect(
      screen.getByText(
        "Furthest from the time before: the week from Jun 1, with 15.2M L more (40.9%).",
      ),
    ).toBeTruthy();
  });

  it("puts the comparison into the legend when it is split", async () => {
    render(<PanelTrend />);
    expect(screen.getByText("Last year")).toBeTruthy();
    await choose("Split by", "District");
    expect(screen.queryByText("Last year")).toBeNull();
    expect(legend()[0]).toBe("Hillside131M L+18.3%");
    expect(legend().at(-1)).toBe("Other58.6M L+12.4%");
    expect(screen.getByText(/The largest change is in Hillside: 20.3M L more/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "What is in Other (3)" }));
    expect(screen.getByText("Low Meadow")).toBeTruthy();
  });

  it("shows shares, whose changes are in points", () => {
    render(<PanelTrend defaultSplit="customer" />);
    fireEvent.click(screen.getByRole("radio", { name: "Shares" }));
    expect(legend()).toEqual([
      "Households64.9%-2.1 pts",
      "Shops and works24.4%-0.1 pts",
      "Farms10.7%+2.2 pts",
    ]);
  });

  it("hides a part, brings it back, and forgets that with another split", async () => {
    render(<PanelTrend defaultSplit="customer" />);
    const farms = () => screen.getByRole("button", { name: "Farms" });
    expect(farms().getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(farms());
    expect(farms().getAttribute("aria-pressed")).toBe("false");
    await choose("Split by", "District");
    await choose("Split by", "Kind of customer");
    expect(farms().getAttribute("aria-pressed")).toBe("true");
  });

  it("keeps the same part hidden when newer figures put the parts in another order", async () => {
    const trend = (parts: data.TrendPart[]): data.Trend => ({
      start: "2026-06-01",
      values: Array.from({ length: 7 }, () => 9),
      splits: [{ id: "s", name: "Shop", parts }],
    });
    const page = (parts: data.TrendPart[]) => <PanelTrend defaultSplit="s" trend={trend(parts)} />;
    const { rerender } = render(page([part("a", 4), part("b", 5)]));
    const shown = (id: string) =>
      screen.getByRole("button", { name: `Place ${id}` }).getAttribute("aria-pressed");
    fireEvent.click(screen.getByRole("button", { name: "Place b" }));
    expect([shown("a"), shown("b")]).toEqual(["true", "false"]);
    rerender(page([part("b", 5), part("a", 4)]));
    expect([shown("a"), shown("b")]).toEqual(["true", "false"]);
  });

  it("shows no split by name when newer figures don't have the one that was chosen", () => {
    const { rerender } = render(<PanelTrend defaultSplit="customer" />);
    const { splits = [] } = data.trend;
    rerender(
      <PanelTrend defaultSplit="customer" trend={{ ...data.trend, splits: splits.slice(0, 1) }} />,
    );
    expect(screen.getByRole("combobox", { name: "Split by" }).textContent).toBe("No split");
  });

  it("says nothing of small changes, and nothing where nothing is compared", () => {
    const { rerender } = render(
      <PanelTrend
        link={null}
        trend={{ start: "2026-06-01", values: [10, 11], before: [10, 11] }}
      />,
    );
    expect(screen.queryByText(/Furthest/)).toBeNull();
    rerender(<PanelTrend link={null} trend={{ start: "2026-06-01", values: [10, 11] }} />);
    expect(screen.queryByText(/Furthest|from the same/)).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("never shows the sample while it loads or after an error", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<PanelTrend status="loading" />);
    expect(document.body.textContent).not.toContain("500.6M");
    rerender(<PanelTrend status="error" onRetry={onRetry} />);
    expect(document.body.textContent).not.toContain("500.6M");
    expect(screen.getByText("The figures could not be loaded")).toBeTruthy();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Try again" })));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("says that nothing was counted, which isn't an error", () => {
    render(<PanelTrend trend={null} />);
    expect(screen.getByText("Nothing was counted in this time")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("has the same figures in its table, with a column for each part", () => {
    render(<PanelTrend defaultSplit="customer" />);
    fireEvent.click(screen.getByRole("radio", { name: "Table" }));
    const table = screen.getByRole("table", { name: "Water delivered" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((one) => one.textContent),
    ).toEqual(["Week from", "Households", "Shops and works", "Farms"]);
    expect(within(table).getAllByRole("row")).toHaveLength(14);
  });
});

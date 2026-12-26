import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MarimekkoChart } from "./marimekko-chart.js";

const data = [
  { device: "Phones", a: 10, b: 10, c: 20 },
  { device: "Laptops", a: 30, b: 0, c: 10 },
  { device: "Watches", a: 5, b: 15, c: null },
];
const series = [
  { key: "a", label: "Alder" },
  { key: "b", label: "Birch" },
  { key: "c", label: "Cedar" },
] as const;
const base = { data, index: "device", series, label: "Market", locale: "en-US" } as const;

const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="marimekko-chart-${name}"]`));
const place = (el: HTMLElement | undefined, name: string) =>
  Number.parseFloat(el?.style.getPropertyValue(`--${name}`) ?? "");
const area = (el: HTMLElement) => (place(el, "wide") * place(el, "tall")) / 100;
const slider = () => screen.getByRole("slider", { name: "Market" });
const said = () => slider().getAttribute("aria-valuetext");
const table = () =>
  within(screen.getByRole("table", { name: "Market" }))
    .getAllByRole("row")
    .map((row) => Array.from(row.children, (cell) => cell.textContent));

describe("MarimekkoChart", () => {
  it("gives every part its true share of the area, whatever the gap", () => {
    const { rerender } = render(<MarimekkoChart {...base} />);
    const truth = [10, 10, 20, 30, 10, 5, 15];
    slots("tile").forEach((tile, i) => {
      expect(area(tile)).toBeCloseTo(truth[i] as number, 1);
    });
    const before = slots("tile").map((tile) => tile.getAttribute("style"));
    rerender(<MarimekkoChart {...base} columnGap={12} />);
    expect(slots("tile").map((tile) => tile.getAttribute("style"))).toEqual(before);
    expect(slots("fill")[0]?.style.getPropertyValue("--gap")).toBe("6px");
  });

  it("reads both shares, in rows and columns", async () => {
    render(<MarimekkoChart {...base} />);
    expect(said()).toBe("Phones, 40% of all; Alder: 25% of Phones, 10% of all");
    await userEvent.tab();
    await userEvent.keyboard("{ArrowUp}");
    expect(said()).toBe("Phones, 40% of all; Birch: 25% of Phones, 10% of all");
    // Laptops have no Birch, so the next one to the right is that of Watches.
    await userEvent.keyboard("{ArrowRight}");
    expect(said()).toBe("Watches, 20% of all; Birch: 75% of Watches, 15% of all");
    const tooltip = document.querySelector('[data-slot="chart-tooltip"]');
    expect(tooltip).toHaveTextContent("WatchesBirch1575% of Watches · 15% of all");
    await userEvent.keyboard("{Home}{ArrowDown}");
    expect(said()).toContain("Phones, 40% of all; Alder");
  });

  it("has both shares in its table, and says what isn't drawn", () => {
    render(
      <MarimekkoChart {...base} data={[...data, { device: "Returns", a: -4, b: 0, c: null }]} />,
    );
    expect(table()).toEqual([
      ["device", "Share of all", "Alder", "Birch", "Cedar"],
      ["Phones", "40%", "10 (25%, 10% of all)", "10 (25%, 10% of all)", "20 (50%, 20% of all)"],
      ["Laptops", "40%", "30 (75%, 30% of all)", "0", "10 (25%, 10% of all)"],
      ["Watches", "20%", "5 (25%, 5% of all)", "15 (75%, 15% of all)", "No data"],
      ["Returns", "0%", "-4 (not drawn)", "0", "No data"],
    ]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Widest: Phones, 40% of all. Largest part: Alder in Laptops, 30% of all.",
    );
  });

  it("keeps the place and the name of an empty column, and divides nothing by zero", () => {
    render(
      <MarimekkoChart
        {...base}
        data={[data[0] as (typeof data)[number], { device: "None", a: 0, b: 0, c: 0 }]}
      />,
    );
    expect(document.body.innerHTML).not.toContain("NaN");
    expect(slots("hollow")).toHaveLength(1);
    expect(screen.getAllByText("None", { selector: "bdi" }).length).toBeGreaterThan(0);
  });

  it("says neither all nor nothing of a part that is almost either", () => {
    render(<MarimekkoChart {...base} data={[{ device: "Phones", a: 999, b: 1, c: 0 }]} />);
    expect(slots("number").map((number) => number.textContent)).toEqual(["99.9%", "0.1%"]);
    // The only column is all there is.
    expect(slots("share")[0]).toHaveTextContent("100%");
  });

  it("takes widths from another field, and heights from the values", () => {
    const fruit = [
      { name: "Apples", price: 2, tonnes: 300 },
      { name: "Cherries", price: 8, tonnes: 100 },
    ];
    render(
      <MarimekkoChart
        data={fruit}
        index="name"
        series={[{ key: "price", label: "Price" }]}
        widthKey="tonnes"
        widthLabel="Tonnes"
        heights="value"
        format={{ style: "currency", currency: "USD" }}
        label="Market"
        locale="en-US"
      />,
    );
    const [apples, cherries] = slots("tile");
    expect([place(apples, "wide"), place(cherries, "wide")]).toEqual([75, 25]);
    expect(place(cherries, "tall") / place(apples, "tall")).toBeCloseTo(4);
    expect(said()).toBe("Apples, 75% of all; Price: $2.00");
    expect(slots("number-text").map((text) => text.textContent)).toEqual(["$2.00", "$8.00"]);
    expect(table()[2]).toEqual(["Cherries", "25%", "100", "$8.00"]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Widest: Apples, 75% of all. Highest part: Price in Cherries, $8.00.",
    );
  });

  it("names no share of columns that are equally wide", () => {
    render(<MarimekkoChart {...base} heights="value" />);
    expect(slots("share")).toHaveLength(0);
    expect(said()).toBe("Phones; Alder: 10");
    expect(slots("tile").map((tile) => place(tile, "wide"))[0]).toBeCloseTo(33.33, 1);
  });

  it("picks a part, and lets go of it", async () => {
    const onValueChange = vi.fn();
    render(<MarimekkoChart {...base} onValueChange={onValueChange} />);
    fireEvent.change(slider(), { target: { value: "3" } });
    await userEvent.click(screen.getByRole("button", { name: "Select Alder, Laptops" }));
    expect(onValueChange).toHaveBeenLastCalledWith("Laptops:a", {
      column: "Laptops",
      part: "Alder",
      value: 30,
      text: "30",
      share: "75%",
      total: "30%",
      columnShare: "40%",
    });
    expect(slots("picked")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Deselect Alder, Laptops" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null, null);
    expect(slots("picked")).toHaveLength(0);
  });

  it("fades the other series while one is on a part or a name", async () => {
    render(<MarimekkoChart {...base} />);
    const faded = () =>
      slots("tile")
        .filter((tile) => tile.className.includes("opacity-35"))
        .map((tile) => tile.dataset.series);
    expect(faded()).toEqual([]);
    await userEvent.hover(
      screen.getByText("Birch", { selector: '[data-slot="chart-legend-label"]' }),
    );
    expect(faded()).toEqual(["a", "c", "a", "c", "a"]);
  });

  it("has names for both ways it may lie, or for the one that is given", () => {
    const { rerender } = render(<MarimekkoChart {...base} />);
    expect([slots("names").length, slots("row-names").length]).toEqual([1, 1]);
    rerender(<MarimekkoChart {...base} orientation="horizontal" />);
    expect([slots("names").length, slots("row-names").length]).toEqual([0, 1]);
    rerender(<MarimekkoChart {...base} orientation="vertical" />);
    expect([slots("names").length, slots("row-names").length]).toEqual([1, 0]);
  });

  it("is empty without anything to draw", () => {
    render(<MarimekkoChart {...base} data={[{ device: "Phones", a: 0, b: -1, c: null }]} />);
    expect(slots("empty")[0]).toHaveTextContent("No data");
  });

  it("draws the finished chart on a server", () => {
    const html = renderToString(<MarimekkoChart {...base} />);
    expect(html.match(/marimekko-chart-tile"/g)).toHaveLength(7);
    expect(html).toContain("Watches");
  });
});

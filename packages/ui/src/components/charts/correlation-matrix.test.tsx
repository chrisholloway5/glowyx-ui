import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CorrelationMatrix, type CorrelationMatrixProps } from "./correlation-matrix.js";

const names = ["Price", "Rating", "Returns", "Orders"];
const matrix = [
  [1, 0.62, -0.2, -0.8],
  [0.62, 1, null, 0.05],
  [-0.2, null, 1, 0.45],
  [-0.8, 0.05, 0.45, 1],
];
const chart = (props: Partial<CorrelationMatrixProps> = {}) => (
  <CorrelationMatrix names={names} matrix={matrix} label="Shop" locale="en-US" {...props} />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="correlation-matrix-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Shop" });
const said = () => slider().getAttribute("aria-valuetext");
const cells = () => slots("cell").map((cell) => cell.textContent);

describe("CorrelationMatrix", () => {
  it("draws one half, with the names on the diagonal", () => {
    render(chart());
    expect(cells()).toEqual(["0.62", "-0.20", "", "-0.80", "0.05", "0.45"]);
    expect(slots("row-name").map((name) => name.textContent)).toEqual(names);
    expect(slots("column-name")).toHaveLength(0);
    expect(slots("cell")[2]).toHaveAttribute("data-missing");
  });

  it("draws the other half, or both, and the diagonal when asked", () => {
    const { rerender } = render(chart({ part: "upper" }));
    expect(cells()).toEqual(["0.62", "-0.20", "-0.80", "", "0.05", "0.45"]);
    rerender(chart({ part: "full" }));
    expect(slots("cell")).toHaveLength(12);
    rerender(chart({ part: "full", diagonal: true }));
    expect(slots("cell")).toHaveLength(16);
    expect(cells()[0]).toBe("1.00");
  });

  it("never stretches its scale to the data", () => {
    const weak = [
      [1, 0.2],
      [0.2, 1],
    ];
    const { rerender } = render(chart({ names: ["A", "B"], matrix: weak }));
    const pale = slots("cell")[0]?.style.background;
    expect(slots("legend-number").map((number) => number.textContent)).toEqual(
      expect.arrayContaining(["-1", "1"]),
    );
    rerender(
      chart({
        names: ["A", "B"],
        matrix: [
          [1, 0.9],
          [0.9, 1],
        ],
      }),
    );
    expect(slots("cell")[0]?.style.background).not.toBe(pale);
  });

  it("says pair, number, strength, rows and chance", async () => {
    render(
      chart({
        counts: names.map(() => names.map(() => 140)),
        significant: matrix.map((row) => row.map((value) => Math.abs(value ?? 0) > 0.3)),
      }),
    );
    expect(said()).toBe("Price and Rating: 0.62, medium, 140 rows");
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(said()).toBe("Price and Returns: -0.20, weak, 140 rows, May be chance");
    const tooltip = document.querySelector('[data-slot="chart-tooltip"]');
    expect(tooltip).toHaveTextContent("Price and Returnsweak-0.20140 rows · May be chance");
    await userEvent.keyboard("{ArrowRight}");
    expect(said()).toBe("Rating and Returns: No data, 140 rows");
    await userEvent.keyboard("{ArrowDown}");
    expect(said()).toBe("Rating and Orders: 0.05, none, 140 rows, May be chance");
  });

  it("marks what may be chance by more than its colour", () => {
    render(chart({ significant: [[], [false]] }));
    expect(cells()[0]).toBe("0.62?");
    expect(cells()[1]).toBe("-0.20");
    expect(slots("cell")[0]?.style.background).toContain("color-mix");
    expect(slots("chance")[0]).toHaveTextContent("May be chance");
  });

  it("puts related measures side by side, and keeps the reader's pair", async () => {
    const { rerender } = render(chart());
    fireEvent.change(slider(), { target: { value: "5" } });
    expect(said()).toContain("Returns and Orders");
    rerender(chart({ order: "strength" }));
    expect(slots("row-name").map((name) => name.textContent)).toEqual([
      "Rating",
      "Price",
      "Orders",
      "Returns",
    ]);
    expect(said()).toContain("Returns and Orders");
  });

  it("keeps the reader's pair when the measures come in another order", () => {
    const { rerender } = render(chart());
    fireEvent.change(slider(), { target: { value: "5" } });
    expect(said()).toContain("Returns and Orders");
    const turned = matrix.map((row) => [...row].reverse()).reverse();
    rerender(chart({ names: [...names].reverse(), matrix: turned }));
    expect(said()).toBe("Orders and Returns: 0.45, medium");
  });

  it("writes how many rows as the language does, and leaves the words as they are", () => {
    render(
      chart({
        locale: "de-DE",
        counts: names.map(() => names.map(() => 12000)),
        significant: [[], [false]],
        countLabel: "{count} Zeilen",
        chanceLabel: "Vielleicht Zufall",
      }),
    );
    expect(said()).toBe("Price and Rating: 0,62, medium, 12.000 Zeilen, Vielleicht Zufall");
  });

  it("picks the same pair in either half", async () => {
    const onValueChange = vi.fn();
    render(chart({ part: "full", onValueChange }));
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{ArrowLeft}{ArrowUp}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(
      "Price:Rating",
      expect.objectContaining({ first: "Price", second: "Rating", value: 0.62 }),
    );
    // The outline stays in the half where it was pressed.
    expect(slots("picked")[0]?.style.gridArea).toBe("3 / 2");
    await userEvent.click(screen.getByRole("button", { name: "Deselect Price and Rating" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null, null);
  });

  it("shows a value that is given, and can't be changed from inside", async () => {
    render(chart({ value: "Price:Orders", onValueChange: () => {} }));
    expect(said()).toContain("Price and Orders");
    expect(slots("picked")[0]?.style.gridArea).toBe("4 / 1");
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(slots("picked")).toHaveLength(1);
  });

  it("has the whole matrix in its table, and names the extremes", () => {
    render(chart());
    const rows = within(screen.getByRole("table", { name: "Shop" })).getAllByRole("row");
    expect(rows.map((row) => Array.from(row.children, (cell) => cell.textContent))).toEqual([
      ["Measure", ...names],
      ["Price", "1.00", "0.62", "-0.20", "-0.80"],
      ["Rating", "0.62", "1.00", "No data", "0.05"],
      ["Returns", "-0.20", "No data", "1.00", "0.45"],
      ["Orders", "-0.80", "0.05", "0.45", "1.00"],
    ]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Highest: 0.62 for Price and Rating. Lowest: -0.80 for Price and Orders.",
    );
  });

  it("takes one half of a matrix, and nothing that is no correlation", () => {
    render(chart({ matrix: [[1], [0.5, 1], [3, Number.NaN, 1], [-0.001, 1.0000000001]] }));
    expect(cells()).toEqual(["0.50", "", "", "0.00", "1.00", ""]);
  });

  it("keeps the sign before the number in a right-to-left page", () => {
    render(chart());
    expect(slots("matrix")[0]?.className).toContain(
      "[&_[data-slot=correlation-matrix-value]]:[unicode-bidi:plaintext]",
    );
  });

  it("knows the diagonal of a half that leaves it out", () => {
    render(chart({ names: ["A", "B"], matrix: [[], [0.5]], diagonal: true }));
    expect(cells()).toEqual(["1.00", "0.50", "1.00"]);
    expect(within(screen.getByRole("table")).getAllByRole("row")[1]).toHaveTextContent("A1.000.50");
  });

  it("writes no numbers in the cells from twelve measures on", () => {
    const many = Array.from({ length: 12 }, (_, i) => `Measure ${i}`);
    const all = many.map((_, i) => many.map((_, j) => (i === j ? 1 : 0.3)));
    render(chart({ names: many, matrix: all }));
    expect(slots("value")[0]?.className).toContain("hidden");
    expect(slots("value")[0]?.className).not.toContain("@min-");
  });

  it("is empty without a pair", () => {
    const { rerender } = render(chart({ names: [], matrix: [] }));
    expect(slots("empty")[0]).toHaveTextContent("No data");
    rerender(chart({ names: ["Price"], matrix: [[1]] }));
    expect(slots("empty")).toHaveLength(1);
  });

  it("draws the finished matrix on a server", () => {
    const html = renderToString(chart());
    expect(html).toContain("0.62");
    expect(html.match(/correlation-matrix-cell"/g)).toHaveLength(6);
  });
});

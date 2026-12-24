import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PieChart, type PieChartProps } from "./pie-chart.js";

interface Row {
  from: string;
  orders: number | null;
}
const rows: Row[] = [
  { from: "Search", orders: 420 },
  { from: "Direct", orders: 310 },
  { from: "Email", orders: 270 },
];
const chart = (props: Partial<PieChartProps<Row>> = {}) => (
  <PieChart
    data={rows}
    index="from"
    series={{ key: "orders", label: "Orders" }}
    label="Orders by source"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const parts = (...numbers: (number | null)[]): Row[] =>
  numbers.map((orders, i) => ({ from: `Part ${i + 1}`, orders }));
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="pie-chart-${name}"]`));
const legend = () => document.querySelector<HTMLElement>('[data-slot="chart-legend"]');
const table = () => screen.getByRole("table", { name: "Orders by source" });
const cells = () =>
  within(table())
    .getAllByRole("row")
    .map((row) => Array.from(row.children, (cell) => cell.textContent));
/** The side, the upper and the lower edge of each label, in pixels. */
const boxes = () =>
  slots("label").map((label) => {
    const middle = Number.parseFloat(label.style.top) * 16;
    const lines = Array.from(label.children).reduce(
      (sum, line) => sum + Number(/line-clamp-(\d)/.exec(line.className)?.[1] ?? 1),
      0,
    );
    const right = label.style.left !== "";
    return { right, top: middle - lines * 8, bottom: middle + lines * 8 };
  });

describe("PieChart", () => {
  it("draws a slice for each row, with its name and share beside it", () => {
    render(chart());
    expect(slots("slice")).toHaveLength(3);
    expect(
      slots("label")
        .map((label) => label.textContent)
        .sort(),
    ).toEqual(["Direct 31%", "Email 27%", "Search 42%"]);
    expect(slots("leader")).toHaveLength(3);
    // Search is on the right of the pie, and Email on the left.
    const side = (name: string) =>
      slots("label").find((label) => label.textContent?.startsWith(name))?.style.left !== "";
    expect([side("Search"), side("Email")]).toEqual([true, false]);
  });

  it("has every value in its table, and says which is the largest", () => {
    render(chart());
    expect(cells()).toEqual([
      ["from", "Orders", "Share"],
      ["Search", "420", "42%"],
      ["Direct", "310", "31%"],
      ["Email", "270", "27%"],
      ["Total", "1,000", "100%"],
    ]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Search is the largest with 42%.",
    );
  });

  it("draws one row as a full disc, and as a full half", () => {
    const { rerender } = render(chart({ data: parts(5) }));
    const path = () => slots("slice")[0]?.getAttribute("d");
    expect(path()).toBe("M0 -88A88 88 0 0 1 0 88A88 88 0 0 1 0 -88Z");
    rerender(chart({ data: parts(5), shape: "half" }));
    expect(path()).toMatch(/^M-104 0A.*L0 0Z$/);
  });

  it("writes shares that add up to 100, and never nothing for something", () => {
    render(chart({ data: parts(1, 1, 1) }));
    expect(slots("share").map((share) => Number.parseInt(share.textContent ?? "", 10))).toEqual(
      expect.arrayContaining([34, 33, 33]),
    );
  });

  it("keeps a tiny slice in sight, and says that it is tiny", () => {
    render(chart({ data: parts(100000, 1) }));
    expect(slots("slice")[1]?.getAttribute("d")).toMatch(/^M/);
    expect(cells()[2]).toEqual(["Part 2", "1", "<1%"]);
  });

  it("keeps rows without a slice in the table only", () => {
    render(chart({ data: parts(10, 0, -4, null, 30) }));
    expect(slots("slice")).toHaveLength(2);
    expect(slots("label")).toHaveLength(2);
    expect(cells().slice(1, -1)).toEqual([
      ["Part 1", "10", "25%"],
      ["Part 2", "0", ""],
      ["Part 3", "-4", ""],
      ["Part 4", "No data", ""],
      ["Part 5", "30", "75%"],
    ]);
  });

  it("shows the text for no data when nothing can be drawn", () => {
    render(chart({ data: parts(0, 0, null), emptyLabel: "No orders" }));
    expect(screen.getByText("No orders")).toBeVisible();
    expect(slots("slice")).toHaveLength(0);
  });

  it.each(["full", "half"] as const)("keeps close labels apart around a %s pie", (shape) => {
    render(
      chart({
        data: [...parts(1000, 9, 8, 7), { from: "A long name of five words", orders: 10 }],
        shape,
        size: "lg",
      }),
    );
    expect(slots("label")).toHaveLength(5);
    for (const right of [true, false]) {
      const column = boxes()
        .filter((box) => box.right === right)
        .sort((a, b) => a.top - b.top);
      column.forEach((box, i) => {
        expect(box.top).toBeGreaterThanOrEqual((column[i - 1]?.bottom ?? 0) - 0.05);
      });
    }
  });

  it("keeps ten close labels apart", () => {
    render(chart({ data: parts(5, 5, 5, 5, 5, 5, 5, 5, 5, 5), maxSegments: 10, size: "lg" }));
    expect(slots("label")).toHaveLength(10);
    for (const right of [true, false]) {
      const column = boxes()
        .filter((box) => box.right === right)
        .sort((a, b) => a.top - b.top);
      expect(column).toHaveLength(5);
      column.forEach((box, i) => {
        expect(box.top).toBeGreaterThanOrEqual((column[i - 1]?.bottom ?? 0) - 0.05);
      });
    }
  });

  it("lists crowded names in the order of their slices, so that no line crosses another", () => {
    render(chart({ data: parts(900, 12, 11, 10) }));
    const down = slots("label")
      .filter((label) => label.style.right !== "")
      .sort((a, b) => Number.parseFloat(a.style.top) - Number.parseFloat(b.style.top));
    // The last slice ends at the top of the pie.
    expect(down.map((label) => label.textContent?.slice(0, 6))).toEqual([
      "Part 4",
      "Part 3",
      "Part 2",
    ]);
  });

  it("puts all names in the legend when they don't fit beside the pie", () => {
    render(chart({ data: parts(900, 1, 1, 1, 1, 1, 1, 1, 1, 1), maxSegments: 10, size: "sm" }));
    expect(slots("label")).toHaveLength(0);
    expect(legend()?.className).not.toMatch(/hidden/);
    expect(within(legend() as HTMLElement).getAllByRole("row", { hidden: true })).toHaveLength(11);
  });

  it("writes on the slices that are wide enough, and beside the others", () => {
    render(chart({ data: parts(60, 37, 3), labels: "inside" }));
    expect(slots("inside").map((text) => text.textContent)).toEqual(["Part 160%", "Part 237%"]);
    expect(slots("label").map((text) => text.textContent)).toEqual(["Part 3 3%"]);
  });

  it("writes on a faded slice in the colour of the page's text", () => {
    render(chart({ labels: "inside", labelText: "share", value: "Direct" }));
    const colors = slots("inside").map((text) => text.style.getPropertyValue("--chart-text"));
    expect(colors).toHaveLength(3);
    expect(colors[0]).toBe("var(--card-foreground)");
    expect(colors[1]).not.toBe("var(--card-foreground)");
  });

  it("names the slices in a legend when only numbers stand at them", () => {
    render(chart({ labelText: "value" }));
    expect(
      slots("label")
        .map((label) => label.textContent)
        .sort(),
    ).toEqual([" 270", " 310", " 420"]);
    expect(legend()).toHaveTextContent("Search");
    expect(legend()?.className).not.toMatch(/@md:hidden/);
  });

  it("merges the smallest past maxSegments, last and in grey", () => {
    render(chart({ data: parts(5, 90, 4, 80, 3), maxSegments: 2 }));
    expect(cells().map(([name]) => name)).toEqual(["from", "Part 2", "Part 4", "Other", "Total"]);
    expect(cells()[3]).toEqual(["Other", "12", "7%"]);
    expect(slots("slice")[2]?.getAttribute("style")).toContain("--muted-foreground");
  });

  it("sorts by value when asked, and a slice keeps its colour", () => {
    render(chart({ data: parts(1, 5, 3), sort: "value" }));
    expect(cells().map(([name]) => name)).toEqual(["from", "Part 2", "Part 3", "Part 1", "Total"]);
    expect(slots("slice")[0]?.getAttribute("style")).toContain("--chart-2");
  });

  it("pulls slices out", () => {
    render(chart({ data: parts(1, 1), explode: ["Part 1"] }));
    expect(slots("slice").map((slice) => slice.style.transform)).toEqual([
      "translate(5.28px)",
      "translate(0px)",
    ]);
  });

  it("picks a slice by its label, by the slice itself, and lets go", async () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    // The legend for narrow places is there as well; CSS shows one of the two.
    const [direct] = screen.getAllByRole("button", { name: "Direct 31%" });
    await userEvent.click(direct as HTMLElement);
    expect(onValueChange).toHaveBeenLastCalledWith("Direct");
    expect(direct).toHaveAttribute("aria-pressed", "true");
    expect(slots("slice").map((slice) => slice.hasAttribute("data-dimmed"))).toEqual([
      true,
      false,
      true,
    ]);
    await userEvent.click(direct as HTMLElement);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    fireEvent.click(slots("slice")[2] as HTMLElement);
    expect(onValueChange).toHaveBeenLastCalledWith("Email");
  });

  it("selects and clears with the legend's buttons", async () => {
    const onValueChange = vi.fn();
    render(chart({ labels: "legend", onValueChange }));
    const email = screen.getByRole("button", { name: "Email" });
    await userEvent.click(email);
    expect(onValueChange).toHaveBeenLastCalledWith("Email");
    expect(email).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(email);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("shows the legend for picking when the names stand on the slices", () => {
    render(chart({ labels: "inside", defaultValue: null }));
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Search",
      "Direct",
      "Email",
    ]);
  });

  it("says nothing twice without buttons", () => {
    render(chart({ labels: "legend" }));
    expect(screen.getAllByRole("table")).toHaveLength(1);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("is finished on the server, and passes its props on", () => {
    expect(renderToString(chart({ animate: "enter" }))).toContain("Search");
    render(chart({ className: "w-80", id: "pie" }));
    const figure = screen.getByRole("figure");
    expect(figure).toHaveClass("w-80");
    expect(figure).toHaveAttribute("id", "pie");
    expect(figure).not.toHaveAttribute("size");
  });
});

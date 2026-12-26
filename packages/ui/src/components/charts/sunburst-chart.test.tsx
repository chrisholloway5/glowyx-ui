import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SunburstChart, type SunburstChartProps } from "./sunburst-chart.js";

const data = {
  name: "Year",
  children: [
    {
      name: "Home",
      children: [
        { name: "Rent", value: 50 },
        {
          name: "Bills",
          children: [
            { name: "Power", value: 6, children: [{ name: "Night", value: 2 }] },
            { name: "Water", value: 4 },
          ],
        },
      ],
    },
    { name: "Food", value: 30 },
    { name: "Fun", id: "fun", value: 10 },
    { name: "Unknown" },
  ],
};
const chart = (props: Partial<SunburstChartProps> = {}) => (
  <SunburstChart data={data} label="Spending" locale="en-US" animate="none" {...props} />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="sunburst-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Spending" });
const said = () => slider().getAttribute("aria-valuetext");
const press = (key: string) => fireEvent.keyDown(slider(), { key });
const middle = () => slots("middle").map((element) => element.textContent)[0];
const path = () =>
  Array.from(
    document.querySelectorAll('[data-slot="sunburst-chart-path-name"]'),
    (name) => name.textContent,
  );
const table = () =>
  within(screen.getByRole("table", { name: "Spending" }))
    .getAllByRole("row")
    .map((row) => Array.from(row.children, (cell) => cell.textContent));

/** Gives the plot a size, and points at a place in percent of it. */
function pointer(type: "pointerMove" | "click", x: number, y: number) {
  const plot = slots("plot")[0] as HTMLElement;
  plot.getBoundingClientRect = () => new DOMRect(0, 0, 200, 200);
  const at = { clientX: x * 2, clientY: y * 2 };
  if (type === "click") {
    fireEvent.pointerDown(plot, at);
    fireEvent.click(plot, at);
  } else fireEvent.pointerMove(plot, at);
}

/** A page that holds the open branch. */
function Page() {
  const [root, setRoot] = useState<string | null>("/Home");
  return (
    <>
      <button type="button" onClick={() => setRoot(null)}>
        Top
      </button>
      {chart({ rootId: root })}
    </>
  );
}

describe("SunburstChart", () => {
  it("draws a ring for each level, and nothing for what has no value", () => {
    render(chart());
    expect(slots("slice").map((slice) => slice.dataset.level)).toEqual(
      // Home, Rent, Bills, Power, Water, Food, Fun.
      ["1", "2", "2", "3", "3", "1", "1"],
    );
    expect(middle()).toBe("Year100");
  });

  it("says each slice by its way, with its share and its parts", () => {
    render(chart());
    expect(said()).toBe("Home: 60, 60% of all, Parts: 2");
    press("ArrowUp");
    expect(said()).toBe("Home, Rent: 50, 50% of all");
    press("ArrowRight");
    expect(said()).toBe("Home, Bills: 10, 10% of all, Parts: 2");
    press("ArrowUp");
    expect(said()).toBe("Home, Bills, Power: 6, 6% of all, Parts: 1");
    expect(middle()).toBe("Power66% of all");
    press("ArrowDown");
    press("ArrowDown");
    press("ArrowRight");
    expect(said()).toBe("Food: 30, 30% of all");
    press("ArrowLeft");
    press("ArrowLeft");
    // Round to the other end of the ring.
    expect(said()).toBe("Fun: 10, 10% of all");
  });

  it("keeps the way to a slice full and lets the rest fade", () => {
    render(chart());
    act(() => slider().focus());
    press("ArrowUp");
    const dimmed = slots("slice").map((slice) => slice.dataset.dimmed !== undefined);
    expect(dimmed).toEqual([false, false, true, true, true, true, true]);
  });

  it("opens a branch by Enter, and goes back with Backspace to the slice one came from", async () => {
    const onRootIdChange = vi.fn();
    render(chart({ onRootIdChange }));
    act(() => slider().focus());
    press("ArrowUp");
    press("ArrowRight");
    press("Enter");
    expect(onRootIdChange).toHaveBeenLastCalledWith("/Home/Bills");
    expect(path()).toEqual(["Year", "Home", "Bills"]);
    expect(said()).toBe("Power: 6, 6% of all, Parts: 1");
    expect(await screen.findByText("Bills: 10. Parts: 2")).toBeInTheDocument();
    press("Backspace");
    expect(path()).toEqual(["Year", "Home"]);
    expect(said()).toBe("Bills: 10, 10% of all, Parts: 2");
    press("Backspace");
    expect(onRootIdChange).toHaveBeenLastCalledWith(null);
    // At the top it stays on the page too: there are browsers that go back one with it.
    expect(press("Backspace")).toBe(false);
    expect(onRootIdChange).toHaveBeenCalledTimes(3);
  });

  it("opens what is clicked, and a click on the middle goes up", () => {
    render(chart());
    // Home fills the right half and more.
    pointer("pointerMove", 75, 50);
    expect(middle()).toBe("Home6060% of all");
    pointer("click", 75, 50);
    expect(path()).toEqual(["Year", "Home"]);
    // The pointer has nothing to do with the slice that the slider stands on now.
    expect(middle()).toBe("Home6060% of all");
    expect(slots("slice").some((slice) => slice.dataset.dimmed !== undefined)).toBe(false);
    pointer("click", 50, 50);
    expect(path()).toEqual(["Year"]);
  });

  it("does nothing where a slice has no parts", () => {
    const onRootIdChange = vi.fn();
    render(chart({ onRootIdChange }));
    press("ArrowLeft");
    press("Enter");
    expect(onRootIdChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("has a button for what a press does, and hands the focus to the slider", async () => {
    render(chart());
    expect(slots("action")[0]).toHaveTextContent("Point at a part to open it");
    act(() => slider().focus());
    await userEvent.click(screen.getByRole("button", { name: "Open Home" }));
    expect(path()).toEqual(["Year", "Home"]);
    expect(slider()).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Year" }));
    expect(path()).toEqual(["Year"]);
    expect(document.activeElement).toHaveAttribute("aria-current", "location");
  });

  it("keeps the focus in the chart when Backspace is pressed on its other buttons", async () => {
    render(chart({ defaultRootId: "/Home/Bills" }));
    act(() => slider().focus());
    act(() => screen.getByRole("button", { name: "Open Power" }).focus());
    await userEvent.keyboard("{Backspace}");
    expect(path()).toEqual(["Year", "Home"]);
    expect(slider()).toHaveFocus();
    expect(said()).toBe("Bills: 10, 10% of all, Parts: 2");
    act(() => screen.getByRole("button", { name: "Year" }).focus());
    await userEvent.keyboard("{Backspace}");
    expect(path()).toEqual(["Year"]);
    expect(document.activeElement).toHaveAttribute("aria-current", "location");
  });

  it("keeps the focus when the open branch leaves the data, and finds the branch again", () => {
    const less = {
      ...data,
      children: [
        { name: "Home", children: [{ name: "Rent", value: 50 }] },
        ...data.children.slice(1),
      ],
    };
    const props = { defaultRootId: "/Home/Bills" };
    const { rerender } = render(chart(props));
    act(() => slider().focus());
    rerender(chart({ ...props, data: less }));
    expect(path()).toEqual(["Year", "Home"]);
    expect(slider()).toHaveFocus();
    expect(said()).toMatch(/^Rent: 50/);
    act(() => screen.getByRole("button", { name: "Year" }).focus());
    rerender(chart({ ...props, data: { ...less, children: less.children.slice(1) } }));
    expect(path()).toEqual(["Year"]);
    expect(document.activeElement).toHaveAttribute("aria-current", "location");
    rerender(chart(props));
    expect(path()).toEqual(["Year", "Home", "Bills"]);
  });

  it("follows an open branch that the page holds", async () => {
    render(<Page />);
    expect(path()).toEqual(["Year", "Home"]);
    await userEvent.click(screen.getByRole("button", { name: "Top" }));
    expect(path()).toEqual(["Year"]);
  });

  it("draws a branch without parts as a ring of its own", () => {
    render(chart({ rootId: "fun" }));
    expect(slots("slice")).toHaveLength(1);
    expect(said()).toBe("Fun: 10, 10% of all");
    expect(path()).toEqual(["Year", "Fun"]);
  });

  it("shows as many rings as asked, with an edge where there is more inside", () => {
    const { rerender } = render(chart({ levels: 2 }));
    expect(slots("slice")).toHaveLength(5);
    expect(slots("edge")).toHaveLength(1);
    rerender(chart({ levels: 9 }));
    expect(slots("slice")).toHaveLength(8);
    expect(slots("edge")).toHaveLength(0);
    rerender(chart({ levels: 0 }));
    expect(slots("slice")).toHaveLength(3);
  });

  it("merges small neighbours, whose slice opens the branch around them", () => {
    render(chart({ least: 40, levels: 2 }));
    press("ArrowUp");
    press("ArrowRight");
    // Alone it keeps its name.
    expect(said()).toBe("Home, Bills: 10, 10% of all, Parts: 2");
    const many = {
      name: "All",
      children: [
        {
          name: "Big",
          children: [
            { name: "Most", value: 90 },
            { name: "One", value: 1 },
            { name: "Two", value: 1 },
            { name: "Three", value: 1 },
          ],
        },
        { name: "Other", value: 7 },
      ],
    };
    render(chart({ data: many, label: "Many", least: 5 }));
    const own = screen.getByRole("slider", { name: "Many" });
    fireEvent.change(own, { target: { value: "2" } });
    expect(own).toHaveAttribute("aria-valuetext", "Big, 3 more: 3, 3% of all");
    fireEvent.keyDown(own, { key: "Enter" });
    expect(path()).toEqual(["Year", "All", "Big"]);
  });

  it("picks a slice where nothing opens", async () => {
    const onValueChange = vi.fn();
    render(chart({ drill: false, onValueChange, defaultValue: "fun" }));
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(said()).toBe("Fun: 10, 10% of all");
    expect(middle()).toBe("Fun1010% of all");
    expect(screen.getByRole("button", { name: "Deselect Fun" })).toBeInTheDocument();
    press("ArrowLeft");
    press("Enter");
    expect(onValueChange).toHaveBeenLastCalledWith("/Food", data.children[1]);
    await userEvent.click(screen.getByRole("button", { name: "Deselect Food" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null, null);
    expect(slots("slice").some((slice) => slice.dataset.picked !== undefined)).toBe(false);
  });

  it("is a picture alone without drill and without a pick", () => {
    render(chart({ drill: false }));
    expect(slots("action")).toHaveLength(0);
    press("Enter");
    expect(slots("slice").some((slice) => slice.dataset.picked !== undefined)).toBe(false);
  });

  it("names slices in a tooltip where the middle doesn't", () => {
    const { rerender } = render(chart({ center: "total" }));
    act(() => slider().focus());
    expect(middle()).toBe("Year100");
    expect(document.querySelector('[data-slot="chart-tooltip"]')).toHaveTextContent("Home");
    rerender(chart({ center: "none" }));
    expect(slots("middle")).toHaveLength(0);
    rerender(chart());
    expect(document.querySelector('[data-slot="chart-tooltip"]')).toBeNull();
  });

  it("gives parts the colour of their family, lighter with each ring, or their own", () => {
    const own = {
      name: "All",
      children: [
        { name: "A", color: "red", children: [{ name: "B", value: 1 }] },
        { name: "C", children: [{ name: "D", value: 1, color: "green" }] },
      ],
    };
    render(chart({ data: own, legend: true }));
    const colors = slots("slice").map((slice) => slice.style.getPropertyValue("--chart-color"));
    expect(colors[0]).toBe("red");
    expect(colors[1]).toContain("red 75%");
    expect(colors[2]).toContain("--chart-2");
    expect(colors[3]).toBe("green");
    expect(document.querySelectorAll('[data-slot="chart-legend-item"]')).toHaveLength(2);
  });

  it("names the first ring in a legend, whose button everybody reaches when there are many", async () => {
    const { rerender } = render(chart({ legend: true }));
    const names = () =>
      Array.from(
        document.querySelectorAll('[data-slot="chart-legend-item"]'),
        (item) => item.textContent,
      );
    // Not the part without a value, which has no slice.
    expect(names()).toEqual(["Home", "Food", "Fun"]);
    const children = Array.from({ length: 10 }, (_, i) => ({ name: `Part ${i}`, value: 1 }));
    rerender(chart({ legend: true, data: { name: "Year", children } }));
    await userEvent.click(screen.getByRole("button", { name: "Show all 10" }));
    expect(names()).toHaveLength(10);
  });

  it("writes names only where they can have room", () => {
    const { rerender } = render(chart({ size: "lg" }));
    expect(slots("name").map((name) => name.textContent)).toEqual(
      expect.arrayContaining(["Home", "Rent", "Food", "Fun"]),
    );
    expect(slots("name")[0]?.style.maxWidth).toMatch(
      /^clamp\(0rem, 99900cqw - [\d.]+rem, 100cqw\)$/,
    );
    rerender(chart({ labels: "none" }));
    expect(slots("name")).toHaveLength(0);
  });

  it("has every node in its table, also what the rings leave out", () => {
    render(chart({ levels: 1, summary: true }));
    expect(table()).toEqual([
      ["Part", "Value", "Share"],
      ["Year", "100", "100%"],
      ["Home", "60", "60%"],
      ["Home, Rent", "50", "50%"],
      ["Home, Bills", "10", "10%"],
      ["Home, Bills, Power", "6", "6%"],
      ["Home, Bills, Power, Night", "2", "2%"],
      ["Home, Bills, Water", "4", "4%"],
      ["Food", "30", "30%"],
      ["Fun", "10", "10%"],
      ["Unknown", "No data", ""],
    ]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Year: 100 in all. Parts: 4. The largest is Home with 60%.",
    );
  });

  it("shows words for no data and takes words for all others", () => {
    const { rerender } = render(chart({ data: { name: "Empty" }, emptyLabel: "Nothing yet" }));
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
    rerender(
      chart({
        data: { name: "", children: data.children },
        text: { top: "Alles", share: "{share} von allem", parts: "Teile: {count}" },
      }),
    );
    expect(path()).toEqual(["Alles"]);
    expect(said()).toBe("Home: 60, 60% von allem, Teile: 2");
  });

  it("is whole on the server", () => {
    const html = renderToString(chart());
    expect(html.match(/data-slot="sunburst-chart-slice"/g)).toHaveLength(7);
    expect(html).toContain('d="M');
  });

  it("passes its ref, its class and other props to the figure", () => {
    const ref = vi.fn();
    render(<SunburstChart data={data} label="Spending" ref={ref} className="own" id="year" />);
    const figure = screen.getByRole("figure", { name: "Spending" });
    expect(ref).toHaveBeenCalledWith(figure);
    expect(figure).toHaveClass("own");
    expect(figure).toHaveAttribute("id", "year");
  });
});

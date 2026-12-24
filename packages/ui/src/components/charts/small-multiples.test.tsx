import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SmallMultiples, type SmallMultiplesProps } from "./small-multiples.js";

const orders = [
  { month: "Jan", city: "Leeds", orders: 10, returns: 1 },
  { month: "Feb", city: "Leeds", orders: 20, returns: 2 },
  { month: "Mar", city: "Leeds", orders: 30, returns: 3 },
  { month: "Jan", city: "York", orders: 300, returns: 30 },
  { month: "Mar", city: "York", orders: 200, returns: 20 },
  { month: "Jan", city: "Average", orders: 155, returns: 15 },
  { month: "Feb", city: "Average", orders: 20, returns: 2 },
  { month: "Mar", city: "Average", orders: 115, returns: 11 },
];
type Order = (typeof orders)[number];

const chart = (props: Partial<SmallMultiplesProps<Order>> = {}) => (
  <SmallMultiples
    data={orders}
    index="month"
    groupKey="city"
    series={[{ key: "orders", label: "Orders" }]}
    label="Orders by city"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const many = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    month: "Jan",
    city: `Shop ${i + 1}`,
    orders: i,
    returns: 0,
  }));
const panels = () =>
  within(screen.getByRole("list", { name: "Orders by city" })).getAllByRole("listitem");
const names = () =>
  within(screen.getByRole("list", { name: "Orders by city" }))
    .getAllByRole("figure")
    .map((panel) => panel.getAttribute("aria-labelledby"))
    .map((id) => document.getElementById(id ?? "")?.textContent);
const inPanel = (i: number, slot: string) =>
  Array.from(
    (panels()[i] as HTMLElement).querySelectorAll<HTMLElement>(
      `[data-slot="small-multiples-${slot}"]`,
    ),
  );
const ticks = (i: number) => inPanel(i, "tick").map((tick) => tick.textContent);
const lines = (i: number) => inPanel(i, "line").map((line) => line.getAttribute("d"));
const values = () =>
  panels().map((_, i) =>
    inPanel(i, "value-text")
      .map((value) => value.textContent)
      .join(" "),
  );
const slider = () => screen.getByRole("slider", { name: "Orders by city" });
const said = () => slider().getAttribute("aria-valuetext");

afterEach(() => vi.restoreAllMocks());

describe("SmallMultiples", () => {
  it("draws a panel for each group, all on one scale", () => {
    render(chart());
    expect(names()).toEqual(["Leeds", "York", "Average"]);
    expect(ticks(0)).toEqual(["0", "100", "200", "300"]);
    expect(ticks(1)).toEqual(ticks(0));
    // 30 of 300.
    expect(lines(0)[0]).toMatch(/L100 90$/);
    expect(document.querySelector('[data-slot="small-multiples-own-scale"]')).toBeNull();
  });

  it("gives each panel its own scale when asked, and says so", () => {
    render(chart({ scale: "own" }));
    expect(ticks(0)).toEqual(["0", "10", "20", "30"]);
    expect(ticks(1)).toEqual(["0", "100", "200", "300"]);
    expect(lines(0)[0]).toMatch(/L100 0$/);
    expect(screen.getByText("Scales differ")).toBeInTheDocument();
  });

  it("keeps a gap where a group has no row", () => {
    render(chart());
    // Jan and Mar alone, each between gaps: no line between them, but two dots.
    expect(lines(1)).toEqual([""]);
    expect(values()).toEqual(["30", "200", "115"]);
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(values()).toEqual(["20", "No data", "20"]);
  });

  it("has one Tab stop, which shows its row in every panel", async () => {
    const { container } = render(chart({ onValueChange: vi.fn() }));
    await userEvent.tab();
    expect(slider()).toHaveFocus();
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(values()).toEqual(["10", "300", "155"]);
    expect(container.querySelectorAll('[data-slot="small-multiples-guide"]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-slot="small-multiples-active-dot"]')).toHaveLength(3);
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  it("goes through the panels with Up and Down, and names one when it changes", async () => {
    render(chart());
    await userEvent.tab();
    expect(said()).toBe("Leeds, Mar: 30");
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(said()).toBe("Jan: 10");
    await userEvent.keyboard("{ArrowDown}");
    expect(said()).toBe("York, Jan: 300");
    expect(panels()[1]).toHaveAttribute("data-current");
    fireEvent.change(slider(), { target: { value: "2" } });
    expect(said()).toBe("Mar: 200");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(said()).toBe("Average, Mar: 115");
    await userEvent.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}");
    expect(said()).toBe("Leeds, Mar: 30");
  });

  it("follows a pointer in any panel", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 200, 100),
    );
    render(chart());
    fireEvent.pointerMove(inPanel(1, "plot")[0] as HTMLElement, { clientX: 5, clientY: 20 });
    expect(values()).toEqual(["10", "300", "155"]);
    expect(panels()[1]).toHaveAttribute("data-current");
    fireEvent.pointerMove(screen.getByRole("list", { name: "Orders by city" }), {
      clientX: 5,
      clientY: 20,
    });
    expect(document.querySelector('[data-slot="small-multiples-guide"]')).toBeNull();
  });

  it("picks the panel that is pressed, and lets go of it", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 200, 100),
    );
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    // Straight on another panel than the one one was in.
    fireEvent.click(inPanel(1, "plot")[0] as HTMLElement, { clientX: 5, clientY: 20 });
    expect(onValueChange).toHaveBeenLastCalledWith("York");
    expect(screen.getByRole("button", { name: "York" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "York" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it("picks with Enter, and leaves a value it is given alone", async () => {
    const onValueChange = vi.fn();
    render(chart({ value: "Leeds", onValueChange }));
    expect(panels()[0]).toHaveAttribute("data-selected");
    await userEvent.tab();
    expect(said()).toBe("Leeds, Mar: 30, selected");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("York");
    expect(panels()[0]).toHaveAttribute("data-selected");
  });

  it("has no buttons where nothing can be picked", () => {
    render(chart());
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("draws the reference in every panel and gives it none of its own", () => {
    render(chart({ reference: "Average" }));
    expect(names()).toEqual(["Leeds", "York"]);
    expect(inPanel(0, "path")).toHaveLength(1);
    expect(inPanel(1, "path")).toHaveLength(1);
    expect(said()).toBe("Leeds, Mar: 30, Average 115");
  });

  it("draws the others behind each, but not on scales that differ", () => {
    const { rerender } = render(chart({ ghost: true }));
    expect(inPanel(0, "ghost")).toHaveLength(1);
    expect(screen.getByText("All others")).toBeInTheDocument();
    rerender(chart({ ghost: true, scale: "own" }));
    expect(inPanel(0, "ghost")).toHaveLength(0);
    expect(screen.queryByText("All others")).toBeNull();
  });

  it("sorts by the change", () => {
    render(chart({ order: "change" }));
    expect(names()).toEqual(["Leeds", "Average", "York"]);
  });

  it("shows 24 of 40 groups, then the rest, then fewer again", async () => {
    render(chart({ data: many(40) }));
    expect(panels()).toHaveLength(24);
    const more = screen.getByRole("button", { name: "Show 16 more" });
    await userEvent.click(more);
    expect(panels()).toHaveLength(40);
    expect(more).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Show fewer" }));
    expect(panels()).toHaveLength(24);
  });

  it("doesn't draw the panels anew at every step of the cursor", () => {
    let read = 0;
    const text = {
      // Each panel's sentence asks for it.
      get change() {
        read += 1;
        return "{series}";
      },
    };
    render(chart({ text }));
    const before = read;
    expect(before).toBeGreaterThan(0);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(values()).toEqual(["10", "300", "155"]);
    expect(read).toBe(before);
  });

  it("is empty when the reference is the only group", () => {
    render(chart({ data: orders.filter(({ city }) => city === "York"), reference: "York" }));
    expect(screen.getByText("No data")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("has all groups in one table, those that don't show too", () => {
    render(chart({ data: many(30) }));
    expect(screen.getAllByRole("columnheader")).toHaveLength(31);
  });

  it("switches a series off in every panel", async () => {
    const onHiddenSeriesChange = vi.fn();
    render(
      chart({
        series: [
          { key: "orders", label: "Orders" },
          { key: "returns", label: "Returns" },
        ],
        legend: "toggle",
        onHiddenSeriesChange,
      }),
    );
    expect(said()).toBe("Leeds, Mar: Orders 30, Returns 3");
    expect(lines(0)).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: /Orders/ }));
    expect(onHiddenSeriesChange).toHaveBeenCalledWith(["orders"]);
    expect(lines(0)).toHaveLength(1);
    expect(values()[0]).toBe("3");
    expect(said()).toBe("Leeds, Mar: Returns 3");
  });

  it("lets the reference and the grey lines go with their series, and has no button for them", () => {
    render(
      chart({
        series: [
          { key: "orders", label: "Orders" },
          { key: "returns", label: "Returns" },
        ],
        legend: "toggle",
        reference: "Average",
        ghost: true,
      }),
    );
    expect(screen.getAllByRole("button").map(({ textContent }) => textContent)).toEqual([
      "Orders",
      "Returns",
    ]);
    expect(screen.getByText("All others")).toBeInTheDocument();
    expect(inPanel(0, "path")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Orders" }));
    // The scale is now one of returns, on which 115 orders would stand far above the panel.
    expect(inPanel(0, "path")).toHaveLength(0);
    expect(inPanel(0, "ghost")).toHaveLength(0);
    expect(screen.queryByText("All others")).toBeNull();
    expect(said()).toBe("Leeds, Mar: Returns 3");
    // The last one brings the other back, and nobody faces an empty chart.
    fireEvent.click(screen.getByRole("button", { name: "Returns" }));
    expect(lines(0)).toHaveLength(2);
  });

  it.each(["area", "bar", "step", "points"] as const)("draws %s", (kind) => {
    render(chart({ chart: kind }));
    const marks = { area: "area", bar: "bar", step: "line", points: "dot" }[kind];
    expect(inPanel(0, marks).length).toBeGreaterThan(0);
  });

  it("says of each panel what it does, and of an empty chart that it is empty", () => {
    const { rerender } = render(chart());
    const [leeds] = within(screen.getByRole("list", { name: "Orders by city" })).getAllByRole(
      "figure",
    );
    expect(leeds).toHaveAccessibleDescription(/from 10 to 30, highest 30 at Mar/);
    rerender(chart({ data: [] }));
    expect(screen.queryByRole("list", { name: "Orders by city" })).toBeNull();
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("writes the finished chart on the server, the slider's words too", () => {
    const html = renderToString(chart());
    expect(html).toContain('aria-valuetext="Leeds, Mar: 30"');
    expect(html).toContain("repeat(3");
  });
});

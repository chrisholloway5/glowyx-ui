import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ArcDiagram, type ArcDiagramProps } from "./arc-diagram.js";

const nodes = [
  { id: "a", name: "Ada", group: "North", value: 9 },
  { id: "b", name: "Bruno", group: "South", value: 1 },
  { id: "c", name: "Celia", group: "North" },
  { id: "d", name: "Dimitri" },
];
const links = [
  { source: "a", target: "b" },
  { source: "a", target: "c" },
  { source: "c", target: "a" },
];
const chart = (props: Partial<ArcDiagramProps> = {}) => (
  <ArcDiagram
    nodes={nodes}
    links={links}
    label="Who writes to whom"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="arc-diagram-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Who writes to whom" });
const go = (row: number) => fireEvent.change(slider(), { target: { value: String(row) } });
const names = () => slots("name").map((name) => name.textContent);
const lit = (name: string) =>
  slots(name)
    .filter((el) => el.hasAttribute("data-lit"))
    .map((el) => el.textContent);
const cells = () =>
  within(screen.getByRole("table", { name: "Who writes to whom" }))
    .getAllByRole("row")
    .map((row) => Array.from(row.children, (cell) => cell.textContent));

afterEach(() => vi.restoreAllMocks());

describe("ArcDiagram", () => {
  it("draws each pair once, and a dot for each name", () => {
    render(chart());
    expect(names()).toEqual(["Ada", "Bruno", "Celia", "Dimitri"]);
    // There and back is one link where the direction doesn't show.
    expect(slots("arc")).toHaveLength(2);
    expect(slots("arc")[0]?.style.getPropertyValue("--arc-from")).toBe("12.5%");
    expect(slots("arc")[0]?.style.getPropertyValue("--arc-span")).toBe("50%");
    expect(slots("dot")).toHaveLength(4);
    expect(slots("arcs")).toHaveLength(1);
  });

  it("draws links that go back on the other side, and tells them apart", () => {
    render(chart({ sides: "two" }));
    expect(slots("arcs").map((side) => side.children.length)).toEqual([2, 1]);
    expect(cells().slice(0, 2)).toEqual([
      ["Name", "Group", "Links", "To", "From"],
      ["Ada", "North", "3", "Bruno, Celia", "Celia"],
    ]);
  });

  it("says who is linked with whom, and lights them", () => {
    render(chart());
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Ada. Group: North. Links: 2. Linked with: Bruno, Celia",
    );
    go(1);
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Bruno. Group: South. Links: 1. Linked with: Ada",
    );
    expect(lit("name")).toEqual(["Ada", "Bruno"]);
    expect(slots("arc").filter((arc) => arc.hasAttribute("data-lit"))).toHaveLength(1);
    // What isn't known has no line.
    go(3);
    expect(slider()).toHaveAttribute("aria-valuetext", "Dimitri. Links: 0");
  });

  it("goes down the row with Arrow Down where the names stand below each other", () => {
    render(chart({ orientation: "vertical" }));
    const line = slots("line")[0] as HTMLElement;
    vi.spyOn(line, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1, 200));
    go(1);
    fireEvent.keyDown(slider(), { key: "ArrowDown" });
    expect(slider()).toHaveValue("2");
    fireEvent.keyDown(slider(), { key: "ArrowUp" });
    fireEvent.keyDown(slider(), { key: "ArrowUp" });
    expect(slider()).toHaveValue("0");
  });

  it("puts the names in the asked order, in the table too", () => {
    render(chart({ order: "group" }));
    expect(names()).toEqual(["Ada", "Celia", "Bruno", "Dimitri"]);
    expect(cells().map((row) => row[0])).toEqual(["Name", "Ada", "Celia", "Bruno", "Dimitri"]);
  });

  it("colours the groups and names them, or doesn't", () => {
    const { rerender } = render(chart());
    const color = (dot: number) => slots("dot")[dot]?.style.getPropertyValue("--chart-color");
    expect(color(0)).toBe(color(2));
    expect(color(0)).not.toBe(color(1));
    const legend = () => document.querySelector('[data-slot="chart-legend"]');
    expect(legend()).toHaveTextContent("NorthSouth");
    rerender(chart({ colorBy: "none" }));
    expect(color(0)).toBe(color(1));
    expect(legend()).toBeNull();
  });

  it("shows the colour in the legend that all names of a group have themselves", () => {
    const own = nodes.map((node) => ({
      ...node,
      color: node.group === "North" ? "teal" : undefined,
    }));
    render(chart({ nodes: own }));
    const swatches = Array.from(
      document.querySelectorAll<HTMLElement>('[data-slot="chart-swatch"]'),
      (swatch) => swatch.style.getPropertyValue("--chart-color"),
    );
    expect(swatches[0]).toBe("teal");
    expect(swatches[1]).toBe(slots("dot")[1]?.style.getPropertyValue("--chart-color"));
  });

  it.each([
    ["horizontal", "border-b-0"],
    ["vertical", "border-l-0"],
  ] as const)("leaves a lit arc open towards a %s row", (orientation, open) => {
    render(chart({ orientation, defaultValue: "a" }));
    // With an edge there it would draw a second line between the names, along the row.
    for (const arc of slots("arc")) expect(arc).toHaveClass("border-2", open);
  });

  it("sizes the dots by the nodes' own values, and says them", () => {
    render(chart({ sizeBy: "value", text: { value: "Letters" } }));
    const size = (dot: number) => slots("dot")[dot]?.style.getPropertyValue("--arc-dot");
    expect([size(0), size(3)]).toEqual(["0.875rem", "0.375rem"]);
    expect(cells()[1]).toEqual(["Ada", "North", "9", "2", "Bruno, Celia"]);
    expect(cells()[4]?.[2]).toBe("No data");
  });

  it("picks a name, and lets it go again", () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    go(1);
    fireEvent.click(screen.getByRole("button", { name: "Select Bruno" }));
    expect(onValueChange).toHaveBeenLastCalledWith("b");
    fireEvent.click(screen.getByRole("button", { name: "Deselect Bruno" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("starts at the picked name, whose arcs are lit", () => {
    render(chart({ defaultValue: "c" }));
    expect(lit("name")).toEqual(["Ada", "Celia"]);
    expect(slider()).toHaveValue("2");
    expect(screen.getByRole("button", { name: "Deselect Celia" })).toBeInTheDocument();
  });

  it("has no button where nothing can be picked", () => {
    render(chart());
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("draws a link to itself as a ring", () => {
    render(chart({ links: [{ source: "b", target: "b" }] }));
    expect(slots("arc")).toHaveLength(1);
    expect(slots("arc")[0]?.style.getPropertyValue("--arc-at")).toBe("37.5%");
    expect(cells()[2]).toEqual(["Bruno", "South", "1", ""]);
  });

  it("makes the names from the links, and leaves out what can't be drawn", () => {
    render(
      chart({
        nodes: undefined,
        links: [
          { source: "x", target: "y" },
          { source: "y", target: "z", value: 0 },
        ],
      }),
    );
    expect(names().slice(0, 2)).toEqual(["x", "y"]);
    expect(slots("arc")).toHaveLength(1);
  });

  it("says how much there is, in the app's words", () => {
    const { rerender } = render(chart());
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/Ada/);
    rerender(chart({ text: { summary: "{names} Namen, {links} Verbindungen" } }));
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("4 Namen, 2 Verbindungen");
    // Nobody has the most of none.
    rerender(chart({ links: [] }));
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("Names: 4. No links.");
  });

  it("cuts a long list of names, and says how many more there are", () => {
    render(
      chart({
        nodes: undefined,
        links: Array.from({ length: 15 }, (_, i) => ({ source: "hub", target: `n${i}` })),
      }),
    );
    expect(cells()[1]?.at(-1)).toMatch(/n11.*3/);
    expect(cells()[1]?.at(-1)).not.toContain("n12");
  });

  it("shows its empty text without any names", () => {
    render(chart({ nodes: [], links: [] }));
    expect(screen.queryByRole("slider")).toBeNull();
    expect(slots("arc")).toHaveLength(0);
  });

  it("is drawn by a server already", () => {
    const html = renderToString(chart());
    expect(html).toContain("--arc-span:50%");
    expect(html).toContain("Dimitri");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(chart({ defaultValue: "a" }));
    go(1);
    await expectNoA11yViolations(container);
  });
});

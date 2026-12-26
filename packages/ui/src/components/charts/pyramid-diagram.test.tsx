import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PyramidDiagram, type PyramidDiagramProps } from "./pyramid-diagram.js";

const tests = [
  { id: "e2e", label: "End to end", detail: "A few." },
  { id: "integration", label: "Integration" },
  { id: "unit", label: "Unit", detail: "Many." },
];
const plans = [
  { id: "team", label: "Team", value: 100 },
  { id: "pro", label: "Pro", value: 300 },
  { id: "free", label: "Free", value: 600 },
];
const diagram = (props: Partial<PyramidDiagramProps> = {}) => (
  <PyramidDiagram layers={tests} label="Kinds of tests" locale="en-US" {...props} />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="pyramid-diagram-${name}"]`));
const items = () => screen.getAllByRole("listitem").map((item) => item.textContent);
const depths = () =>
  slots("layer").map((layer) => {
    const all = Array.from((layer.getAttribute("d") ?? "").matchAll(/Q[-\d.]+ ([-\d.]+)/g), (at) =>
      Number(at[1]),
    );
    return Math.max(...all) - Math.min(...all);
  });

describe("PyramidDiagram", () => {
  it("lists every layer from the top, with its detail", () => {
    render(diagram());
    expect(screen.getByRole("figure", { name: "Kinds of tests" })).toBeInTheDocument();
    expect(items()).toEqual(["1End to end A few.", "2Integration", "3Unit Many."]);
    expect(slots("number").every((each) => each.getAttribute("aria-hidden") === "true")).toBe(true);
    expect(slots("layer")).toHaveLength(3);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("has layers of one height without values, and true areas with them", () => {
    const { rerender } = render(diagram());
    const [first = 0, , last = 0] = depths();
    expect(first).toBeCloseTo(last, 1);
    rerender(diagram({ layers: plans }));
    const [top = 0, middle = 0, base = 0] = depths();
    expect(middle).toBeLessThan(top);
    expect(base).toBeGreaterThan(middle);
    rerender(diagram({ layers: plans, heights: "equal" }));
    expect(depths()[0]).toBeCloseTo(depths()[2] ?? 0, 1);
  });

  it("writes values, shares or neither", () => {
    const { rerender } = render(diagram({ layers: plans }));
    expect(items()[1]).toBe("2Pro 300");
    rerender(diagram({ layers: plans, showValues: "share" }));
    expect(items()[1]).toBe("2Pro 30%");
    rerender(diagram({ layers: plans, showValues: "none" }));
    expect(items()[1]).toBe("2Pro");
  });

  it("tells zero from a missing value, and keeps a layer for both", () => {
    const layers = [
      { id: "a", label: "A", value: 0 },
      { id: "b", label: "B" },
      { id: "c", label: "C", value: 5 },
    ];
    const { rerender } = render(diagram({ layers }));
    expect(items()).toEqual(["1A 0", "2B No data", "3C 5"]);
    expect(slots("layer")).toHaveLength(3);
    rerender(diagram({ layers, showValues: "share" }));
    expect(items()[0]).toBe("1A 0%");
  });

  it("is the strongest at its base, whichever way it points", () => {
    const { rerender } = render(diagram());
    const colors = () =>
      slots("layer").map((layer) => layer.style.getPropertyValue("--chart-color"));
    const up = colors();
    expect(new Set(up).size).toBe(3);
    rerender(diagram({ direction: "down" }));
    expect(colors()).toEqual([...up].reverse());
  });

  it("leaves the palest colour out up to six layers: a tip in it would hardly show on the card", () => {
    for (const count of [1, 2, 3, 4, 5, 6]) {
      const layers = Array.from({ length: count }, (_, i) => ({ id: `${i}`, label: `Layer ${i}` }));
      const { unmount } = render(diagram({ layers }));
      const colors = slots("layer").map((layer) => layer.style.getPropertyValue("--chart-color"));
      expect(new Set(colors).size).toBe(count);
      expect(colors.join()).not.toContain("--chart-scale-1,");
      unmount();
    }
  });

  it("stands with one layer, and with nine", () => {
    const { rerender } = render(diagram({ layers: tests.slice(0, 1) }));
    expect(slots("layer")).toHaveLength(1);
    const many = Array.from({ length: 9 }, (_, i) => ({ id: `${i}`, label: `Layer ${i}` }));
    rerender(diagram({ layers: many }));
    expect(slots("layer").every((layer) => layer.style.getPropertyValue("--chart-color"))).toBe(
      true,
    );
  });

  it("lets people pick a layer by its name or on the pyramid, and let go of it", async () => {
    const onValueChange = vi.fn();
    render(diagram({ onValueChange }));
    const unit = screen.getByRole("button", { name: "Unit Many." });
    await userEvent.click(unit);
    expect(unit).toHaveAttribute("aria-pressed", "true");
    expect(slots("layer").map((layer) => "dimmed" in layer.dataset)).toEqual([true, true, false]);
    await userEvent.click(unit);
    fireEvent.click(slots("layer")[0] as HTMLElement);
    expect(onValueChange.mock.calls).toEqual([["unit"], [null], ["e2e"]]);
  });

  it("keeps to the value that the page holds", async () => {
    render(diagram({ value: "e2e" }));
    await userEvent.click(screen.getByRole("button", { name: "Integration" }));
    expect(screen.getByRole("button", { name: "End to end A few." })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("says that there is nothing", () => {
    render(diagram({ layers: [], emptyLabel: "No layers yet" }));
    expect(screen.getByText("No layers yet")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("draws the same on a server", () => {
    expect(renderToString(diagram())).toContain("Integration");
  });
});

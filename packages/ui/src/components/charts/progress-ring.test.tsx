import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type ChartHandle, ChartPanelContext } from "../../hooks/chart-context.js";
import { ProgressRing, type ProgressRingProps } from "./progress-ring.js";

const steps = { id: "steps", label: "Steps", value: 9000, goal: 10_000, unit: "steps" };
const move = { id: "move", label: "Move", value: 40, goal: 60, unit: "minutes" };

const ring = (props: Partial<ProgressRingProps> = {}) => (
  <ProgressRing label="Today" rings={[steps]} locale="en-US" animate="none" {...props} />
);
const all = (slot: string) =>
  Array.from(document.querySelectorAll<SVGElement>(`[data-slot=progress-ring-${slot}]`));
const only = (slot: string) => all(slot)[0] as SVGElement;
/** How much of the ring's whole length a stroke covers. */
const covered = (circle: Element) => {
  const [dash = 0, gap = 0] = (circle.getAttribute("stroke-dasharray") ?? "")
    .split(" ")
    .map(Number);
  return dash / (dash + gap);
};
const cells = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => Array.from(row.children, (cell) => cell.textContent));

describe("ProgressRing", () => {
  it("draws the share of the goal, and says both in the legend", () => {
    render(ring());
    expect(screen.getByRole("figure", { name: "Today" })).toBeInTheDocument();
    expect(covered(only("arc"))).toBeCloseTo(0.9, 2);
    expect(cells()).toEqual([["Steps", "9,000 of 10,000 steps", "90%"]]);
    expect(only("center")).toHaveTextContent(/^90%$/);
  });

  it("goes round again past the goal", () => {
    const { rerender } = render(ring({ rings: [{ ...steps, value: 13_000 }] }));
    // Closed below, and three tenths of a second lap on top, with a head.
    expect(only("arc")).not.toHaveAttribute("stroke-dasharray");
    expect(covered(only("lap"))).toBeCloseTo(0.3, 2);
    expect(only("head")).toHaveAttribute("transform", "rotate(108 50 50)");
    expect(only("center")).toHaveTextContent("130%");

    // It stops at three laps, and the number doesn't.
    rerender(ring({ rings: [{ ...steps, value: 52_000 }] }));
    expect(only("head")).toHaveAttribute("transform", "rotate(0 50 50)");
    expect(only("center")).toHaveTextContent("520%");

    rerender(ring({ rings: [{ ...steps, value: 13_000 }], over: "stop" }));
    expect(all("lap")).toHaveLength(0);
    expect(only("center")).toHaveTextContent("130%");
  });

  it("closes at the goal and never before it", () => {
    const { rerender } = render(ring({ rings: [{ ...steps, value: 10_000 }] }));
    expect(only("arc")).not.toHaveAttribute("stroke-dasharray");
    expect(all("head")).toHaveLength(0);
    expect(only("ring")).toHaveAttribute("data-closed");

    // Its round ends would meet from about 97% on.
    rerender(ring({ rings: [{ ...steps, value: 9996 }] }));
    const width = Number(only("arc").getAttribute("stroke-width"));
    const [dash = 0, gap = 0] = (only("arc").getAttribute("stroke-dasharray") ?? "")
      .split(" ")
      .map(Number);
    expect(dash).toBeGreaterThan(0);
    expect(gap).toBeGreaterThan(width);
    expect(only("center")).toHaveTextContent("99%");
    expect(only("ring")).not.toHaveAttribute("data-closed");
  });

  it("tells zero, a little and nothing apart", () => {
    render(
      ring({
        rings: [
          { ...steps, id: "zero", value: 0 },
          { ...steps, id: "little", value: 30 },
          { ...steps, id: "missing", value: null },
          { ...steps, id: "below", value: -500 },
        ],
      }),
    );
    // A dash without a length and with round ends is a dot.
    expect(all("arc").map((arc) => arc.getAttribute("stroke-dasharray")?.split(" ")[0])).toEqual([
      "0",
      expect.stringMatching(/^0\.\d+$/),
      "0",
    ]);
    expect(cells().map((row) => row.slice(1))).toEqual([
      ["0 of 10,000 steps", "0%"],
      ["30 of 10,000 steps", "<1%"],
      ["No data", ""],
      ["-500 of 10,000 steps", "-5%"],
    ]);
  });

  it("doesn't divide by a goal of zero", () => {
    render(ring({ rings: [{ ...steps, goal: 0 }] }));
    expect(all("arc")).toHaveLength(0);
    expect(only("track")).toHaveAttribute("stroke-dasharray");
    expect(cells()).toEqual([["Steps", "9,000 steps", "No goal"]]);
    expect(only("center")).toHaveTextContent("9,000steps");
    expect(document.body).not.toHaveTextContent(/NaN|∞|Infinity/);
  });

  it("is a meter when it is a single ring without a legend", () => {
    const { rerender } = render(ring({ legend: "none" }));
    const meter = screen.getByRole("meter", { name: "Steps" });
    expect(meter).toHaveAttribute("aria-valuenow", "90");
    expect(meter).toHaveAttribute("aria-valuetext", "9,000 of 10,000 steps, 90%");
    expect(screen.queryByRole("table")).toBeNull();

    rerender(ring({ legend: "none", rings: [{ ...steps, value: 13_000 }] }));
    expect(meter).toHaveAttribute("aria-valuenow", "100");
    expect(meter).toHaveAttribute("aria-valuetext", "13,000 of 10,000 steps, 130%");

    // A meter has to have a number. The table says that there is none.
    rerender(ring({ legend: "none", rings: [{ ...steps, value: null }] }));
    expect(screen.queryByRole("meter")).toBeNull();
    expect(cells()).toEqual([["Steps", "No data", "10,000 steps", ""]]);

    rerender(ring({ legend: "none", rings: [steps, move] }));
    expect(screen.queryByRole("meter")).toBeNull();
    expect(cells()).toHaveLength(2);
  });

  it("counts like people do, where the sum is a hair off", () => {
    const { rerender } = render(
      ring({ legend: "none", rings: [{ ...steps, value: 29, goal: 100 }] }),
    );
    const meter = screen.getByRole("meter");
    expect(meter).toHaveAttribute("aria-valuenow", "29");
    expect(meter).toHaveAttribute("aria-valuetext", "29 of 100 steps, 29%");
    const tenTenths = Array.from({ length: 10 }, () => 0.1).reduce((sum, part) => sum + part, 0);
    rerender(ring({ legend: "none", rings: [{ ...steps, value: tenTenths, goal: 1 }] }));
    expect(only("ring")).toHaveAttribute("data-closed");
  });

  it("draws four rings from the outside in, and lists all of them", () => {
    const rings = ["a", "b", "c", "d", "e"].map((id) => ({ ...move, id, label: id }));
    render(ring({ rings, thickness: "thick" }));
    const tracks = all("track").map((track) => ({
      radius: Number(track.getAttribute("r")),
      width: Number(track.getAttribute("stroke-width")),
    }));
    expect(tracks).toHaveLength(4);
    for (const [i, { radius, width }] of tracks.entries()) {
      const inner = tracks[i + 1];
      expect(radius - width / 2).toBeGreaterThan(inner ? inner.radius + inner.width / 2 : 5);
    }
    expect(cells().map(([name]) => name)).toEqual(["a", "b", "c", "d", "e"]);
    // Only a single ring has something in the middle.
    expect(all("center")).toHaveLength(0);
  });

  it("writes the value or nothing in the middle, and nothing in the smallest", () => {
    const { rerender } = render(ring({ center: "value" }));
    expect(only("center-value")).toHaveTextContent("9,000");
    expect(only("center-note")).toHaveTextContent("of 10,000 steps");
    rerender(ring({ center: "none" }));
    expect(all("center")).toHaveLength(0);
    rerender(ring({ size: "sm" }));
    expect(all("center")).toHaveLength(0);
  });

  it("takes a format for each ring, and words in another language", () => {
    render(
      ring({
        rings: [
          { ...steps, format: { style: "currency", currency: "EUR", maximumFractionDigits: 0 } },
          { id: "kg", label: "Gewicht", value: 0.5, goal: 1.25, unit: "kg" },
        ],
        locale: "de-DE",
        valueText: "{value} von {goal} {unit}",
      }),
    );
    expect(cells()[0]?.[1]?.replaceAll("\u00a0", " ")).toBe("9.000 € von 10.000 € steps");
    expect(cells()[1]?.[1]).toBe("0,5 von 1,25 kg");
  });

  it("lets the others fade while a name in the legend is pointed at", () => {
    render(ring({ rings: [steps, move] }));
    const faded = () => all("ring").map((mark) => mark.hasAttribute("data-dimmed"));
    fireEvent.pointerEnter(screen.getByText("Move"));
    expect(faded()).toEqual([true, false]);
    fireEvent.pointerLeave(screen.getByText("Move"));
    expect(faded()).toEqual([false, false]);
  });

  it("says how many goals are reached, unless it is described", () => {
    const rings = [{ ...steps, value: 10_000 }, move];
    const { rerender } = render(ring({ rings }));
    const figure = screen.getByRole("figure");
    expect(figure).toHaveAccessibleDescription("1 of 2 goals reached.");
    rerender(ring({ rings, description: "So far" }));
    expect(figure).toHaveAccessibleDescription("So far");
  });

  it("shows its words for no rings, and waits for them", () => {
    const { rerender } = render(ring({ rings: [], emptyLabel: "No goals yet" }));
    expect(screen.getByText("No goals yet")).toBeInTheDocument();
    rerender(ring({ rings: [], loading: true }));
    expect(screen.getByRole("figure")).toHaveAttribute("aria-busy", "true");
  });

  it("hands its numbers to a panel around it", () => {
    const handles: (Omit<ChartHandle, "element"> | null)[] = [];
    render(
      <ChartPanelContext.Provider
        value={{ register: (handle: ChartHandle) => void handles.push(handle) } as never}
      >
        {ring({ rings: [steps, move] })}
      </ChartPanelContext.Provider>,
    );
    expect(handles.at(-1)?.rows).toEqual(["Steps", "Move"]);
    expect(handles.at(-1)?.values).toEqual([
      [9000, 40],
      [10_000, 60],
    ]);
  });

  it("merges className last, forwards ref and draws on a server", () => {
    const ref = createRef<HTMLElement>();
    render(<ProgressRing ref={ref} label="Today" rings={[steps]} className="w-40" legend="none" />);
    expect(ref.current).toBe(screen.getByRole("figure"));
    expect(ref.current).toHaveClass("w-40");
    expect(ref.current).not.toHaveClass("w-(--glowyx-progress-ring-width,--spacing(28))");
    expect(renderToString(ring())).toContain("9,000 of 10,000 steps");
  });

  it("has no axe violations", async () => {
    const { rerender } = render(ring({ rings: [steps, move] }));
    await expectNoA11yViolations(document.body);
    expect(within(screen.getByRole("figure")).getAllByRole("table")).toHaveLength(1);
    rerender(ring({ legend: "none" }));
    await expectNoA11yViolations(document.body);
  });
});

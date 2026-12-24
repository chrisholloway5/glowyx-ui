import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartAreas, ChartLines, type ChartLinesProps } from "./chart-lines.js";

const rows = [
  { month: "Jan", a: 40, b: 5 },
  { month: "Feb", a: null, b: 6 },
  { month: "Mar", a: 50, b: 7 },
  { month: "Apr", a: 20, b: 8 },
];
const frame = (marks: ReactNode) => (
  <ChartFrame
    data={rows}
    index="month"
    series={[
      { key: "a", label: "A" },
      { key: "b", label: "B" },
    ]}
    label="Shop"
    locale="en-US"
    animate="none"
  >
    <ChartPlot>{marks}</ChartPlot>
  </ChartFrame>
);
const lines = (props: ChartLinesProps = {}) => frame(<ChartLines {...props} />);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="chart-frame-${name}"]`));
const runs = (path: Element | undefined) => (path?.getAttribute("d")?.match(/M/g) ?? []).length;

describe("ChartLines", () => {
  it("breaks at a missing value, and draws a lone one as a point", () => {
    render(lines());
    expect(slots("line").map((line) => [line.dataset.series, runs(line)])).toEqual([
      ["a", 1],
      ["b", 1],
    ]);
    expect(slots("point").map((point) => point.style.left)).toEqual(["0%"]);
  });

  it("goes on over a gap when asked", () => {
    render(lines({ gaps: "join", points: "last" }));
    expect(slots("point").map((point) => point.style.left)).toEqual(["100%", "100%"]);
    expect(slots("line")[0]?.getAttribute("d")?.match(/[LM]/g)).toHaveLength(3);
  });

  it("draws the series that it is told, with a dash each", () => {
    render(lines({ keys: ["b"], points: "all" }));
    expect(slots("line")).toHaveLength(1);
    expect(slots("line")[0]).toHaveAttribute("stroke-dasharray");
    expect(slots("point")).toHaveLength(4);
  });

  it("draws nothing for an unknown key", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(lines({ keys: ["c"] }));
    expect(slots("line")).toHaveLength(0);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("changes no line while the reader moves on", async () => {
    render(lines());
    const changes = vi.fn();
    const watch = new MutationObserver(changes);
    watch.observe(slots("marks")[0] as Node, { subtree: true, attributes: true, childList: true });
    await act(async () => {
      fireEvent.change(screen.getByRole("slider"), { target: { value: "0" } });
    });
    expect(changes).not.toHaveBeenCalled();
    watch.disconnect();
  });
});

describe("ChartAreas", () => {
  it("fills down to the baseline, for each run", () => {
    render(frame(<ChartAreas keys={["a"]} fill="soft" />));
    const [area] = slots("area");
    expect(area?.dataset.series).toBe("a");
    expect(area?.getAttribute("d")).toMatch(/ 100(?!\d)/);
  });
});

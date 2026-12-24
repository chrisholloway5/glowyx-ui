import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ChartFrame, type ChartFrameProps, ChartPlot } from "./chart-frame.js";
import {
  ChartAreas,
  ChartEndLabels,
  ChartLines,
  type ChartLinesProps,
  ChartPath,
} from "./chart-lines.js";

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

describe("ChartPath", () => {
  it("draws a way of its own, in pieces, with the look of a series", () => {
    const points = [{ x: 0, y: 50 }, { x: 40, y: 20 }, null, { x: 60, y: 20 }, { x: 100, y: 0 }];
    const { rerender } = render(frame(<ChartPath points={points} area={100} series="b" />));
    const [line] = slots("path");
    expect(line?.getAttribute("d")).toBe("M0 50L40 20M60 20L100 0");
    expect(line).toHaveAttribute("stroke-dasharray", "6 4");
    expect(runs(slots("path-area")[0])).toBe(2);
    rerender(frame(<ChartPath d="M0 0L100 100" color="red" dash="1 1" />));
    expect(slots("path")[0]).toHaveAttribute("d", "M0 0L100 100");
    expect(slots("path-area")).toHaveLength(0);
  });
});

describe("ChartEndLabels", () => {
  const many = Array.from({ length: 24 }, (_, i) => ({ key: `s${i}`, label: `Name ${i}` }));
  const named = (props: Partial<ChartFrameProps<object>>, count = 24, side?: "start") => (
    <ChartFrame
      data={[
        { month: "Jan", ...Object.fromEntries(many.map(({ key }, i) => [key, i + 1])) },
        {
          month: "Feb",
          ...Object.fromEntries(many.map(({ key }, i) => [key, i === 0 ? null : i])),
        },
      ]}
      index={"month" as never}
      series={many.slice(0, count) as never}
      label="Shop"
      locale="en-US"
      legend={false}
      gutters={{ end: many.map(({ label }) => label) }}
      {...props}
    >
      <ChartPlot />
      <ChartEndLabels side={side} />
    </ChartFrame>
  );
  const tops = () => slots("end-label").map((label) => Number.parseFloat(label.style.top));

  it("names each line where it ends, and leads back from where it had to move", () => {
    render(named({}, 4));
    // The first one ends in January, with the least.
    expect(slots("end-label").map((label) => label.textContent)).toEqual([
      "Name 0",
      "Name 1",
      "Name 2",
      "Name 3",
    ]);
    const all = tops();
    expect(all[3]).toBeLessThan(all[2] as number);
    // 1 and 1 are at the same height, 16 of 200 pixels apart at least.
    expect(Math.abs((all[0] as number) - (all[1] as number))).toBeGreaterThanOrEqual(7.9);
    expect(slots("end-label-lead").length).toBeGreaterThan(0);
  });

  it("keeps the largest where there is no height for all, and none of a hidden series", () => {
    render(named({ defaultHiddenSeries: ["s23"] }));
    const names = slots("end-label").map((label) => label.textContent);
    expect(names.length).toBeLessThan(23);
    expect(names).toContain("Name 22");
    expect(names).not.toContain("Name 23");
    expect(names).not.toContain("Name 1");
    expect(Math.max(...tops())).toBeLessThanOrEqual(100);
  });

  it("stands at the first values, too, where the chart is wide enough", () => {
    render(named({ gutters: { start: 6, end: 6 } }, 2, "start"));
    expect(slots("end-labels")[0]).toHaveClass("invisible", "@md:visible");
    expect(slots("stage-grid")[0]?.style.getPropertyValue("--chart-names-start")).toContain(
      "var(--chart-both)",
    );
  });
});

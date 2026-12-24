import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartPoints, type ChartPointsProps } from "./chart-points.js";

const rows = [
  { month: "Jan", a: 1, b: 2 },
  { month: "Feb", a: 2, b: 3 },
];
const chart = (props: ChartPointsProps) => (
  <ChartFrame
    data={rows}
    index="month"
    series={[
      { key: "a", label: "A" },
      { key: "b", label: "B" },
    ]}
    swatch="point"
    label="Shop"
    locale="en-US"
    animate="none"
  >
    <ChartPlot>
      <ChartPoints {...props} />
    </ChartPlot>
  </ChartFrame>
);
const dots = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-slot="chart-frame-dot"]'));
const some = [
  { id: "x", x: 20, y: 30, series: 0, text: "Ada" },
  { id: "y", x: 90, y: 60, series: 1, size: 20, text: "Grace" },
];

describe("ChartPoints", () => {
  it("draws 1,500 points as one element each", () => {
    const points = Array.from({ length: 1500 }, (_, i) => ({
      id: String(i),
      x: i / 15,
      y: i / 15,
      series: 0,
    }));
    render(chart({ points }));
    expect(dots()).toHaveLength(1500);
    expect(document.querySelector('[data-slot="chart-frame-dots"]')?.children).toHaveLength(1500);
  });

  it("keeps a point round in a plot of any shape: its size is in pixels", () => {
    render(chart({ points: some, size: "lg" }));
    expect(dots().map(({ style }) => [style.width, style.height])).toEqual([
      ["12px", "12px"],
      ["20px", "20px"],
    ]);
    // The second series has a shape of its own.
    expect(dots().map((dot) => dot.localName)).toEqual(["span", "svg"]);
  });

  it("writes names to the side with room", () => {
    render(chart({ points: some }));
    const labels = document.querySelectorAll<HTMLElement>('[data-slot="chart-frame-dot-label"]');
    expect(Array.from(labels, (label) => label.dataset.side)).toEqual(["right", "left"]);
  });

  it("leaves the plain point when its picture doesn't load", () => {
    render(chart({ points: [{ id: "x", x: 20, y: 30, series: 1, image: "/ada.png" }] }));
    const image = document.querySelector("img") as HTMLImageElement;
    expect(image).not.toHaveClass("invisible");
    fireEvent.error(image);
    expect(image).toHaveClass("invisible");
    expect(dots()[0]?.className).toContain("bg-(--chart-color)");
  });

  it("moves the halo and touches no point", async () => {
    const dim = () => false;
    const { rerender } = render(chart({ points: some, active: 0, dim }));
    const changes = vi.fn();
    const watch = new MutationObserver(changes);
    for (const dot of dots()) watch.observe(dot, { attributes: true, childList: true });
    const halo = () => document.querySelector<HTMLElement>('[data-slot="chart-frame-halo"]');
    expect(halo()?.style.left).toBe("20%");
    rerender(chart({ points: some, active: 1, dim }));
    await Promise.resolve();
    expect(halo()?.style.left).toBe("90%");
    expect(changes).not.toHaveBeenCalled();
    watch.disconnect();
  });
});

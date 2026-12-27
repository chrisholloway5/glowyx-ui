import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChartSkeleton } from "./chart-skeleton.js";

const marks = () => document.querySelectorAll<HTMLElement>("[data-slot=chart-skeleton-mark]");

describe("ChartSkeleton", () => {
  it("is as high as a chart of its size, and hidden from screen readers", () => {
    const ref = createRef<HTMLElement>();
    const { rerender } = render(<ChartSkeleton ref={ref} className="mt-2" />);
    expect(ref.current).toHaveClass("h-(--glowyx-chart-frame-height,--spacing(64))", "mt-2");
    expect(ref.current).toHaveAttribute("aria-hidden", "true");
    rerender(<ChartSkeleton ref={ref} size="sm" />);
    expect(ref.current).toHaveClass("h-(--glowyx-chart-frame-height,--spacing(40))");
  });

  it("draws the shape it is asked for", () => {
    const { rerender } = render(<ChartSkeleton shape="bar" />);
    expect(marks()).toHaveLength(8);
    expect(marks()[0]?.style.height).toBe("46%");
    rerender(<ChartSkeleton shape="rows" />);
    expect(marks()[0]?.style.width).toBe("94%");
    rerender(<ChartSkeleton shape="scatter" />);
    expect(marks()).toHaveLength(13);
    rerender(<ChartSkeleton shape="area" />);
    expect(marks()[0]?.querySelectorAll("path")).toHaveLength(2);
    rerender(<ChartSkeleton />);
    expect(marks()[0]?.querySelectorAll("path")).toHaveLength(1);
  });

  it("is the same on every server and in every browser", () => {
    const html = () => renderToString(<ChartSkeleton shape="bar" />);
    expect(html()).toBe(html());
    expect(html()).toContain("height:46%");
  });
});

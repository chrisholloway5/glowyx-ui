import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { MeasureBand } from "../../lib/measure-scale.js";
import { Gauge, type GaugeProps } from "./gauge.js";

const bands: MeasureBand[] = [
  { to: 50, label: "Poor", tone: "error" },
  { to: 100, label: "Good", tone: "success" },
];
const gauge = (props: Partial<GaugeProps> = {}) => (
  <Gauge label="Score" value={72} locale="en-US" {...props} />
);
const part = (name: string) => document.querySelector<SVGElement>(`[data-slot=gauge-${name}]`);
const box = () => part("dial")?.getAttribute("viewBox")?.split(" ").map(Number) ?? [];

describe("Gauge", () => {
  it("is a meter that says the value and its zone", () => {
    render(gauge({ bands, caption: "Since Monday", target: 80 }));
    const meter = screen.getByRole("meter", { name: "Score" });
    expect(meter).toHaveAttribute("aria-valuetext", "72 of 100, Good");
    expect(meter).toHaveAttribute("aria-valuenow", "72");
    expect(meter).toHaveAccessibleDescription("Target 80. Since Monday");
    expect(part("zone")).toHaveTextContent("Good");
    expect(part("target")?.style.rotate).toBe("72deg");
  });

  it.each([
    [140, "100", "above", "120deg"],
    [-20, "0", "below", "-120deg"],
  ])(
    "keeps the true number of %i, stops the pointer and shows an arrow",
    (value, now, way, turn) => {
      render(gauge({ value, indicator: "needle" }));
      expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", now);
      expect(part("value")).toHaveTextContent(String(value));
      expect(part("needle")?.style.rotate).toBe(turn);
      expect(part("overflow")).toHaveAttribute("data-overflow", way);
    },
  );

  it("fills from zero on a range with negative numbers", () => {
    const { rerender } = render(gauge({ min: -50, max: 50, value: -25 }));
    expect(part("fill")).toHaveAttribute("stroke-dasharray", "0 25 25 200");
    rerender(gauge({ min: -50, max: 50, value: 20 }));
    expect(part("fill")).toHaveAttribute("stroke-dasharray", "0 50 20 200");
  });

  it.each([
    [180, -114, -114, 228, 128, "-90deg"],
    [240, -114, -114, 228, 178, "-120deg"],
    [300, -114, -114, 228, 214.603, "-150deg"],
  ] as const)("crops %i degrees to what is drawn", (sweep, x, y, width, height, start) => {
    render(gauge({ sweep, value: 0, indicator: "marker" }));
    expect(box()).toEqual([x, y, width, height]);
    expect(part("marker")?.style.rotate).toBe(start);
  });

  it("is a group with words, and no needle, without a value or a range", () => {
    for (const props of [{ value: null }, { min: 5, max: 5 }, { value: Number.NaN }]) {
      const { unmount } = render(gauge({ indicator: "needle", ...props }));
      expect(screen.queryByRole("meter")).toBeNull();
      expect(screen.getByRole("group", { name: "Score" })).toHaveTextContent("No data");
      expect(part("needle")).toBeNull();
      unmount();
    }
  });

  it("shrinks a long number and holds still with reduced motion", () => {
    const { rerender } = render(gauge());
    const size = () => part("value")?.style.fontSize;
    expect(size()).toBe("min(2rem, 15.5cqi)");
    rerender(gauge({ value: 1234567, max: 2_000_000, indicator: "needle" }));
    expect(size()).toBe("min(2rem, 6.889cqi)");
    expect(part("needle")?.getAttribute("class")).toContain("motion-reduce:transition-none");
  });

  it("draws ticks, bands and segments", () => {
    const tracks = () => document.querySelectorAll("[data-slot=gauge-track]").length;
    const { rerender } = render(gauge({ bands, ticks: true }));
    expect(tracks()).toBe(2);
    expect(document.querySelectorAll("[data-slot=gauge-tick]")).toHaveLength(5);
    rerender(gauge({ track: "segments" }));
    expect(tracks()).toBe(20);
    rerender(gauge({ showValue: false }));
    expect(part("reading")).toBeNull();
  });

  it("merges className last, forwards ref, and renders on a server", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(gauge({ ref, className: "opacity-50" } as never));
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
    expect(renderToString(gauge())).toContain("meter");
  });

  it("writes for a German reader once the page has hydrated, without a complaint", async () => {
    const container = document.body.appendChild(document.createElement("div"));
    const chart = <Gauge label="Score" value={72.5} />;
    container.innerHTML = renderToString(chart);
    const Numbers = Intl.NumberFormat;
    // A call with no locale formats in German, as a visitor's browser would.
    vi.spyOn(Intl, "NumberFormat").mockImplementation(
      class extends Numbers {
        constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
          super(locales ?? "de-DE", options);
        }
      },
    );
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      hydrateRoot(container, chart);
    });
    expect(complaint).not.toHaveBeenCalled();
    expect(container).toHaveTextContent("72,5");
    vi.restoreAllMocks();
    container.remove();
  });

  it("has no axe violations", async () => {
    render(gauge({ bands, caption: "Since Monday" }));
    await expectNoA11yViolations(document.body);
  });
});

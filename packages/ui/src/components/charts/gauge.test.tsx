import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { arcPath } from "../../lib/arc-path.js";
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
    expect(size()).toBe("clamp(0.75rem, 21.491cqi, 2rem)");
    rerender(gauge({ value: 1234567, max: 2_000_000, indicator: "needle" }));
    expect(size()).toBe("clamp(0.75rem, 9.552cqi, 2rem)");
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

  it("says nothing of a browser that writes numbers in other words than the server", async () => {
    const container = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => container.remove());
    const chart = (
      <Gauge label="Score" value={72.5} target={90} caption="Of all pages" ticks locale="en-US" />
    );
    container.innerHTML = renderToString(chart);
    const Numbers = Intl.NumberFormat;
    // As if its language data were of another version: other words for the same locale.
    vi.spyOn(Intl, "NumberFormat").mockImplementation(
      class extends Numbers {
        constructor(_: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
          super("ar-EG", options);
        }
      },
    );
    onTestFinished(() => void vi.restoreAllMocks());
    const complaint = vi.fn();
    vi.spyOn(console, "error").mockImplementation(complaint);
    await act(async () => {
      // React 19 tells of a text that differs here, not in the console.
      hydrateRoot(container, chart, { onRecoverableError: complaint });
    });
    expect(complaint).not.toHaveBeenCalled();
  });

  const slots = (name: string) => document.querySelectorAll(`[data-slot=gauge-${name}]`);
  const attr = (name: string, key: string) => part(name)?.getAttribute(key) ?? "";

  it("draws only the pointer that is asked for", () => {
    for (const indicator of ["fill", "needle", "marker"] as const) {
      const { unmount } = render(gauge({ indicator, value: 140 }));
      expect(["fill", "needle", "marker"].filter((name) => part(name))).toEqual([indicator]);
      unmount();
      render(gauge({ indicator, value: null }));
      for (const name of ["fill", "needle", "marker", "overflow", "zone", "target"])
        expect(part(name)).toBeNull();
      document.body.innerHTML = "";
    }
  });

  it("draws zones as they are asked for", () => {
    const { rerender } = render(gauge({ bands: [{ to: 50, label: "Low", tone: "error" }] }));
    const classes = () => Array.from(slots("track"), (p) => p.getAttribute("class"));
    expect(classes()[0]).toContain("fill-destructive");
    expect(classes()[1]).toContain("fill-muted");
    expect(attr("fill", "stroke-width")).toBe("8");
    expect(attr("fill", "class")).toContain("stroke-foreground");
    expect(part("zone")).toBeNull();
    const gapped = attr("track", "d");
    rerender(gauge({ bands, track: "solid" }));
    expect(slots("track")).toHaveLength(1);
    expect(attr("fill", "stroke-width")).toBe("20");
    expect(attr("fill", "class")).toContain("stroke-primary");
    expect(attr("track", "d")).not.toBe(gapped);
    rerender(gauge({ bands, track: "segments" }));
    expect(slots("track")).toHaveLength(20);
    expect(attr("fill", "stroke-width")).toBe("20");
    rerender(gauge({ track: "bands" }));
    expect(slots("track")).toHaveLength(1);
  });

  it("turns the large arc the long way, and points the arrow outwards", () => {
    const { rerender } = render(gauge({ sweep: 180, value: 140 }));
    expect(attr("fill", "d")).toContain("0 0 1");
    const above = [attr("overflow", "d"), part("overflow")?.style.rotate];
    rerender(gauge({ sweep: 240, value: -5 }));
    expect(attr("fill", "d")).toContain("0 1 1");
    expect([attr("overflow", "d"), part("overflow")?.style.rotate]).not.toEqual(above);
    expect(above).toEqual(["M-5 -98L7 -90L-5 -82Z", "98deg"]);
  });

  it("writes the ticks it is given, each on its own side", () => {
    render(gauge({ ticks: [0, 50, 100] }));
    const ticks = Array.from(slots("tick"), (t) => t.getAttribute("text-anchor"));
    expect(ticks).toEqual(["end", "middle", "start"]);
    // Wide enough for the longest text, and as wide on the other side.
    expect(box()[0]).toBe(-126.199);
    expect(box()[2]).toBe(252.398);
  });

  it("places the number by the shape of the dial, and hides it from a second reading", () => {
    const style = () => part("reading")?.getAttribute("style") ?? "";
    const seen = new Set<string>();
    for (const sweep of [180, 240] as const)
      for (const indicator of ["fill", "needle"] as const) {
        const { unmount } = render(gauge({ sweep, indicator }));
        expect(part("reading")).toHaveAttribute("aria-hidden", "true");
        seen.add(`${style()} ${part("plot")?.getAttribute("class")}`);
        unmount();
      }
    expect(seen.size).toBe(4);
    render(gauge({ value: null }));
    expect(part("reading")).not.toHaveAttribute("aria-hidden");
    expect(screen.getByRole("group")).not.toHaveAttribute("aria-describedby");
    expect(part("caption")).toBeNull();
  });

  const percent = { style: "percent" } as const;
  const spoken = () => screen.getByRole("meter").getAttribute("aria-valuetext");

  it("never writes a value as an end, a target or a border that it hasn't reached", () => {
    const { rerender } = render(gauge({ value: 0.99995, max: 1, format: percent }));
    expect(part("value")).toHaveTextContent(/^99\.995%$/);
    expect(spoken()).toBe("99.995%");
    rerender(gauge({ value: 89.7, target: 90, format: { maximumFractionDigits: 0 } }));
    expect(part("value")).toHaveTextContent(/^89\.7$/);
    rerender(gauge({ value: 49.996, bands }));
    expect(spoken()).toBe("49.996 of 100, Poor");
    rerender(gauge({ value: 100, target: 99.996 }));
    expect(screen.getByRole("meter")).toHaveAccessibleDescription("Target 99.996");
    rerender(gauge({ value: -0 }));
    expect(part("value")).toHaveTextContent(/^0$/);
  });

  it("marks no target that lies past the ends of the arc, but still says it", () => {
    const { rerender } = render(gauge({ target: 120 }));
    expect(part("target")).toBeNull();
    expect(screen.getByRole("meter")).toHaveAccessibleDescription("Target 120");
    rerender(gauge({ target: -1 }));
    expect(part("target")).toBeNull();
    rerender(gauge({ target: 100 }));
    expect(part("target")).not.toBeNull();
  });

  it("says what it is of only where the end is a whole", () => {
    const celsius = { style: "unit", unit: "celsius" } as const;
    const { rerender } = render(gauge({ value: 21, min: -20, max: 40, format: celsius }));
    expect(spoken()).toBe("21°C");
    rerender(gauge({ value: 0.72, max: 1, format: percent }));
    expect(spoken()).toBe("72%");
    const labels = { valueText: (v: string, m: string | null) => `${v}/${m}` };
    rerender(gauge({ labels }));
    expect(spoken()).toBe("72/100");
    rerender(gauge({ labels, min: 1 }));
    expect(spoken()).toBe("72/null");
  });

  it("writes the words for no reading at the size of words", () => {
    render(gauge({ value: null, noValueLabel: "Sensor offline since Monday" }));
    expect(part("value")?.style.fontSize).toBe("");
    expect(part("value")?.getAttribute("class")).not.toContain("whitespace-nowrap");
  });

  it("marks about as many round numbers as it is told, in the short form of an axis", () => {
    const ticks = () => Array.from(slots("tick"), (t) => t.textContent);
    const { rerender } = render(gauge({ ticks: 3 }));
    expect(ticks()).toEqual(["0", "50", "100"]);
    rerender(gauge({ ticks: true, max: 2_000_000 }));
    expect(ticks()).toEqual(["0", "500K", "1M", "1.5M", "2M"]);
    rerender(gauge({ ticks: [1500], max: 2000 }));
    expect(ticks()).toEqual(["1,500"]);
    // The number in the dial has the unit: round the arc it would only take the room.
    const format = { style: "unit", unit: "celsius" } as const;
    rerender(gauge({ ticks: [0, 40], format }));
    expect(ticks()).toEqual(["0", "40"]);
    rerender(gauge({ ticks: [0, 40], format, showValue: false }));
    expect(ticks()).toEqual(["0°C", "40°C"]);
  });

  it("writes its name under the dial when it is asked to", () => {
    const { rerender } = render(gauge());
    expect(part("label")).toBeNull();
    rerender(gauge({ showLabel: true }));
    expect(part("label")).toHaveTextContent("Score");
  });

  it("draws a whole track in the primary colour, and leaves a gap between zones", () => {
    const { rerender } = render(gauge());
    const arc = (start: number, end: number, gap: number) =>
      arcPath({ start, end, inner: 80, outer: 100, gap });
    expect(attr("fill", "class")).toContain("stroke-primary");
    expect(attr("track", "d")).toBe(arc(-120, 120, 0));
    expect(part("overflow")).toBeNull();
    rerender(gauge({ bands }));
    expect(attr("track", "d")).toBe(arc(-120, 0, 2.5));
  });

  it("turns the arc of the fill and the arrow the way they go", () => {
    const { rerender } = render(gauge({ sweep: 180 }));
    expect(attr("fill", "d")).toMatch(/A90 90 0 0 1 /);
    rerender(gauge({ value: -5 }));
    expect(attr("fill", "d")).toMatch(/A90 90 0 1 1 /);
    expect(attr("overflow", "d")).toBe("M5 -98L-7 -90L5 -82Z");
    expect(part("overflow")?.style.rotate).toBe("-128deg");
  });

  it("keeps the signs of a percentage and the digits of its own places round the arc", () => {
    const ticks = () => Array.from(slots("tick"), (t) => t.textContent);
    const { rerender } = render(gauge({ value: 0.5, max: 1, format: percent, ticks: 3 }));
    expect(ticks()).toEqual(["0%", "50%", "100%"]);
    rerender(gauge({ max: 2000, ticks: [0, 1500] }));
    expect(ticks()).toEqual(["0", "1,500"]);
    const size = () => slots("tick")[0]?.getAttribute("font-size");
    expect(size()).toBe("13");
    rerender(gauge({ ticks: [0, 50, 100], size: "sm" }));
    expect(size()).toBe("16");
    // Room above for the number at the top, and beside for the widest: "100" at the end side.
    expect(box()[0]).toBe(-132.139);
    expect(box()[1]).toBe(-126);
  });

  it("lifts the number of a needle into the gap of 240 degrees alone", () => {
    const lift = (sweep: 180 | 240 | 300) => {
      const { unmount } = render(gauge({ sweep, indicator: "needle" }));
      const margin = Number.parseFloat(part("reading")?.style.marginTop || "0");
      unmount();
      return Math.abs(margin);
    };
    expect([lift(180), lift(240), lift(300)]).toEqual([0, 8.772, 0]);
  });

  it("gives a meter its ends, and a group none of its numbers", () => {
    const { rerender } = render(gauge({ min: 10, max: 90 }));
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuemin", "10");
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuemax", "90");
    expect(part("plot")).toHaveAttribute("dir", "ltr");
    expect(part("dial")).toHaveAttribute("aria-hidden", "true");
    rerender(gauge({ value: null, showValue: false }));
    const group = screen.getByRole("group");
    expect(group).toHaveTextContent("No data");
    expect(group.getAttributeNames().filter((name) => name.startsWith("aria-value"))).toEqual([]);
  });

  it("has no axe violations", async () => {
    render(gauge({ bands, caption: "Since Monday" }));
    await expectNoA11yViolations(document.body);
  });
});

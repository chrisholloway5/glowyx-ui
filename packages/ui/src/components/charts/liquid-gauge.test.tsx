import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { triggerIntersection } from "../../../test/observers.js";
import { LiquidGauge, type LiquidGaugeProps } from "./liquid-gauge.js";

const gauge = (props: Partial<LiquidGaugeProps> = {}) => (
  <LiquidGauge value={40} label="Water" locale="en-US" {...props} />
);
const part = (name: string) =>
  document.querySelector<SVGElement>(`[data-slot=liquid-gauge-${name}]`);
/** Where the surface lies, from 0 at the top of the drawing to 100. */
const level = () =>
  Number(/translateY\((-?[\d.]+)px\)/.exec(part("liquid")?.style.transform ?? "")?.[1]);
/** How far the crests stand out. */
const crest = () =>
  Number(/q[\d.]+ (-?[\d.]+)/.exec(part("surface")?.getAttribute("d") ?? "")?.[1]);

const bands = [
  { to: 20, label: "Low", tone: "error" },
  { to: 100, label: "Charged", tone: "success" },
] as const;

const yen = { style: "currency", currency: "JPY", currencyDisplay: "name" } as const;

describe("LiquidGauge", () => {
  it("is a meter that says its value, its band and its target in words", () => {
    render(gauge({ value: 12, bands, target: 80 }));
    const meter = screen.getByRole("meter", { name: "Water" });
    expect(meter).toHaveAttribute("aria-valuenow", "12");
    expect(meter).toHaveAttribute("aria-valuemin", "0");
    expect(meter).toHaveAttribute("aria-valuemax", "100");
    expect(meter).toHaveAttribute("aria-valuetext", "12 of 100, Low, Target 80");
    // Not by its colour alone.
    expect(part("band")).toHaveTextContent("Low");
  });

  it("takes the words for them from the caller", () => {
    render(
      gauge({
        value: 0.4,
        max: 1,
        format: { style: "percent" },
        locale: "de-DE",
        valueText: ({ value, max }) => `zu ${value} voll${max ?? ""}`,
      }),
    );
    expect(screen.getByRole("meter").getAttribute("aria-valuetext")).toMatch(/^zu 40\s%\svoll$/);
  });

  it("has no meter without a value, but a group that says so", () => {
    render(gauge({ value: null, noValueLabel: "Sensor is off", target: 80 }));
    expect(screen.queryByRole("meter")).toBeNull();
    expect(screen.getByRole("group", { name: "Water" })).toHaveTextContent(/^Sensor is off$/);
    expect(part("liquid")).toBeNull();
    expect(part("glass")).toHaveAttribute("stroke-dasharray", "4 4");
  });

  it.each([
    ["a value that is no number", { value: Number.NaN }],
    ["an end before its start", { min: 10, max: 10 }],
  ])("treats %s as none", (_, props) => {
    render(gauge(props));
    expect(screen.queryByRole("meter")).toBeNull();
    expect(screen.getByRole("group")).toHaveTextContent("No data");
  });

  it("fills a circle by its height, and by its area when asked", () => {
    const { rerender } = render(gauge({ value: 25 }));
    expect(level()).toBeCloseTo(95.5 - 91 / 4, 1);
    rerender(gauge({ value: 25, fillBy: "area" }));
    // A quarter of the area takes 29.8% of the height.
    expect(level()).toBeCloseTo(95.5 - 91 * 0.298, 1);
    rerender(gauge({ value: 50, fillBy: "area" }));
    expect(level()).toBeCloseTo(50, 1);
    rerender(gauge({ value: 25, fillBy: "area", shape: "tank" }));
    expect(level()).toBeCloseTo(95.5 - 91 / 4, 1);
  });

  it("has no film when empty, nor a wave over the rim when full", () => {
    const { rerender } = render(gauge({ value: 0, wave: "moving" }));
    expect(level()).toBeGreaterThan(95.5);
    expect(crest()).toBeCloseTo(0);
    rerender(gauge({ value: 100, wave: "moving" }));
    expect(level()).toBeLessThan(4.5);
    expect(crest()).toBeCloseTo(0);
    expect(part("second-wave")).toBeNull();
  });

  it("shows the least drop, and the least that is missing", () => {
    const { rerender } = render(gauge({ value: 0.1 }));
    expect(level()).toBe(94);
    // The trough stays above the ground.
    expect(Math.abs(crest()) / 2).toBeLessThan(1.5);
    rerender(gauge({ value: 99.9 }));
    expect(level()).toBe(6);
  });

  it("holds the liquid at the rim, and tells the true value", () => {
    render(gauge({ value: 130 }));
    expect(level()).toBeLessThan(4.5);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "130 of 100");
    expect(part("value")).toHaveTextContent("130");
  });

  it("writes the value on the liquid and above it, in one place", () => {
    render(gauge());
    const [above, under] = [part("value"), part("value-under")];
    expect(under).toHaveTextContent("40");
    for (const name of ["x", "y", "font-size"]) {
      expect(under?.getAttribute(name)).toBe(above?.getAttribute(name));
    }
    // What moves the liquid down is taken back for the text in it.
    expect(part("steady")?.style.transform).toBe(`translateY(${-level()}px)`);
    expect(part("steady")?.closest("[clip-path]")?.getAttribute("clip-path")).toMatch(
      /^url\(#[\w-]+-under\)$/,
    );
  });

  it("leaves the value out when asked, and makes room for a long one", () => {
    const { rerender } = render(gauge({ showValue: false }));
    expect(part("value")).toBeNull();
    rerender(gauge({ value: 1_234_567, max: 2_000_000 }));
    expect(Number(part("value")?.getAttribute("font-size"))).toBeLessThan(15);
  });

  it("writes smaller where the signs are wide, or they would touch the glass", () => {
    const size = () => Number(part("value")?.getAttribute("font-size"));
    // A digit is about 0.6 of the size wide, a % 0.9 and a 円 1. The inside of a battery is 45 wide, that of a tank 61.
    const { rerender } = render(
      gauge({ value: 0.86, max: 1, format: { style: "percent" }, shape: "battery" }),
    );
    expect(size() * (0.6 * 2 + 0.9)).toBeLessThan(43);
    rerender(gauge({ value: 888, max: 999, locale: "ja-JP", format: yen, shape: "tank" }));
    expect(size() * (0.6 * 3 + 1)).toBeLessThan(57);
  });

  it("stands still by default, and comes to rest by itself otherwise", () => {
    const { rerender } = render(gauge());
    expect(part("wave")?.getAttribute("class") ?? "").not.toContain("animate");
    rerender(gauge({ wave: "moving" }));
    expect(part("wave")?.getAttribute("class")).toContain("motion-safe:animate-");
    expect(part("wave")?.style.animationIterationCount).toBe("1");
    // It waits until somebody can see it.
    expect(part("wave")?.style.animationPlayState).toBe("paused");
    act(() => triggerIntersection(screen.getByRole("meter"), true));
    expect(part("wave")?.style.animationPlayState).toBe("running");
  });

  it("goes on and stops as the page says", () => {
    const { rerender } = render(gauge({ wave: "moving", playing: true }));
    expect(part("wave")?.style.animationIterationCount).toBe("infinite");
    act(() => triggerIntersection(screen.getByRole("meter"), true));
    expect(part("wave")?.style.animationPlayState).toBe("running");
    rerender(gauge({ wave: "moving", playing: false }));
    expect(part("wave")?.style.animationPlayState).toBe("paused");
    expect(part("held")?.style.animationPlayState).toBe("paused");
  });

  it("takes a shape of the caller's, and a circle where it is missing", () => {
    const { rerender } = render(gauge({ shape: "custom", path: "M20 0H80L70 100H30Z" }));
    expect(part("glass")).toHaveAttribute("d", "M20 0H80L70 100H30Z");
    expect(level()).toBe(60);
    rerender(gauge({ shape: "custom" }));
    expect(screen.getByRole("meter")).toHaveAttribute("data-shape", "circle");
  });

  it("draws all of it on a server, and hands on what else it gets", () => {
    expect(renderToString(gauge({ locale: undefined, value: 1234.5, max: 2000 }))).toContain(
      "1,234.5",
    );
    render(gauge({ id: "tank-1", className: "w-full", showLabel: true }));
    expect(screen.getByRole("meter")).toHaveAttribute("id", "tank-1");
    expect(screen.getByRole("meter")).toHaveClass("w-full");
    expect(part("label")).toHaveTextContent("Water");
  });
});

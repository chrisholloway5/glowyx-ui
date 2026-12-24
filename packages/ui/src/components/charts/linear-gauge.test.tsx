import { render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { MeasureBand } from "../../lib/measure-scale.js";
import { LinearGauge, type LinearGaugeOwnProps } from "./linear-gauge.js";

const bands: MeasureBand[] = [
  { to: 18, label: "Cold", tone: "neutral" },
  { to: 24, label: "Comfortable", tone: "success" },
  { to: 40, label: "Hot", tone: "error" },
];
const celsius = { style: "unit", unit: "celsius" } as const;

const gauge = ({ values, value = 21, ...props }: Partial<LinearGaugeOwnProps> = {}) => (
  <LinearGauge
    label="Living room"
    max={40}
    format={celsius}
    locale="en-US"
    {...(values ? { values } : { value })}
    {...props}
  />
);
const all = (slot: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot=linear-gauge-${slot}]`));
const only = (slot: string) => all(slot)[0] as HTMLElement;

describe("LinearGauge", () => {
  it("is a meter that says its value and its band", () => {
    render(gauge({ bands, target: 22 }));
    const meter = screen.getByRole("meter", { name: "Living room" });
    expect(meter).toHaveAttribute("aria-valuemin", "0");
    expect(meter).toHaveAttribute("aria-valuemax", "40");
    expect(meter).toHaveAttribute("aria-valuenow", "21");
    expect(meter).toHaveAttribute("aria-valuetext", "21°C, Comfortable");
    expect(meter).toHaveAccessibleDescription(
      "Cold up to 18°C, Comfortable up to 24°C, Hot up to 40°C, Target 22°C",
    );
    expect(only("pointer").style.left).toBe("52.5%");
    expect(only("label")).toHaveTextContent("21°CComfortable");
    expect(only("target").style.left).toBe("55%");
  });

  it("marks round numbers, all that are asked for, or none", () => {
    const { rerender } = render(gauge());
    const numbers = () => all("number").map((number) => number.textContent);
    expect(numbers()).toEqual(["0°C", "10°C", "20°C", "30°C", "40°C"]);
    rerender(gauge({ ticks: [0, 37, 40, 90] }));
    // 37 is too near to 40 on a phone, and has room on a wide screen.
    expect(numbers()).toEqual(["0°C", "37°C", "40°C"]);
    expect(all("number").map((number) => number.className.includes("hidden"))).toEqual([
      false,
      true,
      false,
    ]);
    expect(all("tick")).toHaveLength(3);
    rerender(gauge({ tickLabels: "ends" }));
    expect(numbers()).toEqual(["0°C", "40°C"]);
    rerender(gauge({ tickLabels: "none" }));
    expect(numbers()).toEqual([]);
    rerender(gauge({ ticks: 0 }));
    expect(all("tick")).toHaveLength(0);
  });

  it("has no pointer and is no meter without a value", () => {
    const { rerender } = render(gauge({ value: null, bands, noValueLabel: "Offline" }));
    expect(screen.queryByRole("meter")).toBeNull();
    const group = screen.getByRole("group", { name: "Living room" });
    expect(group).toHaveTextContent("Offline");
    expect(all("pointer")).toHaveLength(0);
    expect(all("tick")).toHaveLength(5);
    for (const props of [{ value: Number.NaN }, { min: 40, max: 40 }]) {
      rerender(gauge(props));
      expect(screen.queryByRole("meter")).toBeNull();
      expect(document.body).not.toHaveTextContent("NaN");
    }
  });

  it("rests at the end with an arrow, and tells the true value", () => {
    const { rerender } = render(gauge({ value: 47, bands }));
    const meter = screen.getByRole("meter");
    expect(meter).toHaveAttribute("aria-valuenow", "40");
    expect(meter).toHaveAttribute("aria-valuetext", "47°C, Hot");
    expect(only("pointer")).toHaveAttribute("data-overflow", "above");
    expect(only("pointer").style.left).toBe("100%");
    rerender(gauge({ value: -5, indicator: "fill" }));
    expect(only("pointer")).toHaveAttribute("data-overflow", "below");
    expect(only("label")).toHaveTextContent("-5°C");
  });

  it("begins a fill at zero when the scale has negatives", () => {
    const { rerender } = render(gauge({ min: -40, value: -20, indicator: "fill" }));
    expect(only("fill").style).toMatchObject({ left: "25%", width: "25%" });
    rerender(gauge({ min: -40, value: 20, indicator: "fill" }));
    expect(only("fill").style).toMatchObject({ left: "50%", width: "25%" });
    // A liquid rises from the foot.
    rerender(gauge({ min: -40, value: 20, indicator: "bulb" }));
    expect(only("fill").style).toMatchObject({ bottom: "0%", height: "75%" });
    expect(all("foot")).toHaveLength(1);
    expect(screen.getByRole("meter")).toHaveAttribute("data-orientation", "vertical");
  });

  it("has a meter for each of several, and moves close labels apart", () => {
    render(
      gauge({
        values: [
          { id: "low", label: "Low", value: 20 },
          { id: "now", label: "Now", value: 21 },
          { id: "high", label: "High", value: 22 },
          { id: "attic", label: "Attic", value: null },
        ],
      }),
    );
    const figure = screen.getByRole("figure", { name: "Living room" });
    expect(
      within(figure)
        .getAllByRole("meter")
        .map((meter) => [meter.getAttribute("aria-label"), meter.getAttribute("aria-valuetext")]),
    ).toEqual([
      ["Low", "20°C"],
      ["Now", "21°C"],
      ["High", "22°C"],
    ]);
    const moves = all("label").map((label) =>
      Number(/(-? ?[\d.]+)rem/.exec(label.style.left)?.[1]?.replace(" ", "") ?? 0),
    );
    expect(moves[0]).toBeLessThan(-1);
    expect(moves[2]).toBeGreaterThan(1);
    expect(all("leader")).toHaveLength(3);
    expect(figure).toHaveAccessibleDescription("Attic: No data");
  });

  it("writes a second scale on the other side, also one that runs backwards", () => {
    const { rerender } = render(
      gauge({
        second: {
          format: { style: "unit", unit: "fahrenheit" },
          convert: { factor: 1.8, offset: 32 },
        },
      }),
    );
    expect(all("second-number").map((number) => number.textContent)).toEqual([
      "40°F",
      "60°F",
      "80°F",
      "100°F",
    ]);
    // 40 °F is 4.4 °C.
    expect(Number.parseFloat(only("second-number").style.left)).toBeCloseTo(11.11, 1);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "21°C, 69.8°F");
    rerender(gauge({ second: { convert: { factor: -1, offset: 40 } } }));
    expect(all("second-number")[0]).toHaveTextContent("0");
    expect(only("second-number").style.left).toBe("100%");
  });

  it("leaves out the value and the key when asked, and goes on saying both", () => {
    render(gauge({ bands, showValue: false, legend: false }));
    expect(all("label")).toHaveLength(0);
    expect(all("key")).toHaveLength(0);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "21°C, Comfortable");
    expect(screen.getByRole("meter")).toHaveAccessibleDescription(/^Cold up to/);
  });

  it("says No data for no readings at all, and where the value isn't shown", () => {
    const { rerender } = render(gauge({ values: [] }));
    expect(screen.getByRole("figure", { name: "Living room" })).toHaveTextContent("No data");
    rerender(gauge({ value: null, showValue: false }));
    expect(all("no-value")).toHaveLength(0);
    expect(screen.getByRole("group")).toHaveAccessibleDescription("No data");
  });

  it("reads a band without an end up to the end of the scale", () => {
    render(
      gauge({
        bands: [
          { to: 18, label: "Cold", tone: "neutral" },
          { to: Number.POSITIVE_INFINITY, label: "Warm", tone: "success" },
        ],
      }),
    );
    expect(screen.getByRole("meter")).toHaveAccessibleDescription(
      "Cold up to 18°C, Warm up to 40°C",
    );
  });

  it("merges className last, forwards ref and draws on a server", () => {
    const ref = createRef<HTMLElement>();
    render(<LinearGauge ref={ref} label="Charge" value={40} className="w-40" />);
    expect(ref.current).toBe(screen.getByRole("meter"));
    expect(ref.current).toHaveClass("w-40");
    expect(ref.current).not.toHaveClass("w-full");
    expect(renderToString(gauge({ locale: undefined }))).toContain("21°C");
  });

  it("takes a value or values, and not both", () => {
    // @ts-expect-error one or the other
    render(<LinearGauge label="x" value={1} values={[]} />);
  });

  it("has no axe violations", async () => {
    const { rerender } = render(gauge({ bands, target: 22, orientation: "vertical" }));
    await expectNoA11yViolations(document.body);
    rerender(gauge({ values: [{ id: "a", label: "Now", value: 20 }], bands }));
    await expectNoA11yViolations(document.body);
    rerender(gauge({ value: null }));
    await expectNoA11yViolations(document.body);
  });
});

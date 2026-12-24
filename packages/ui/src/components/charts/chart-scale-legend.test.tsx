import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type ColorScaleOptions, colorSteps } from "../../lib/chart-color-scale.js";
import { ChartScaleLegend, type ChartScaleLegendProps } from "./chart-scale-legend.js";

const whole = new Intl.NumberFormat("en-US");

function Legend({
  values = [0, 100],
  options,
  ...props
}: Partial<ChartScaleLegendProps> & {
  values?: (number | null)[];
  options?: ColorScaleOptions;
}) {
  return (
    <ChartScaleLegend
      slot="heatmap-legend"
      scale={colorSteps(values, options)}
      format={whole.format}
      {...props}
    />
  );
}

const ranges = () => screen.getAllByRole("listitem").map((item) => item.textContent);
/** The numbers people see, in order along the steps. */
const numbers = () =>
  Array.from(document.querySelectorAll("[data-slot=heatmap-legend-number]"))
    .map((el) => el.textContent)
    .filter(Boolean);

describe("ChartScaleLegend", () => {
  it("writes each step's range for a screen reader", () => {
    render(<Legend />);
    expect(ranges()).toEqual(["0 to 20", "20 to 40", "40 to 60", "60 to 80", "80 to 100"]);
  });

  it("shows the number of every border, and hides them from a screen reader", () => {
    render(<Legend />);
    expect(new Set(numbers())).toEqual(new Set(["0", "20", "40", "60", "80", "100"]));
    expect(document.querySelector("[data-slot=heatmap-legend-numbers]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("puts each number under its border, from the inline start", () => {
    render(<Legend />);
    const at = Array.from(
      document.querySelectorAll<HTMLElement>("[data-slot=heatmap-legend-border]"),
      (el) => [el.textContent, el.style.insetInlineStart],
    );
    expect(at).toEqual([
      ["20", "20%"],
      ["40", "40%"],
      ["60", "60%"],
      ["80", "80%"],
    ]);
  });

  it("thins numbers that would collide, evenly from both ends, and keeps the ends", () => {
    const options = { type: "diverging", steps: 7 } as const;
    const { rerender } = render(<Legend values={[-70, 70]} options={options} />);
    expect(new Set(numbers())).toEqual(new Set(["-70", "-30", "30", "70"]));
    rerender(<Legend values={[0, 12_500_000]} options={{ steps: 7 }} />);
    expect(numbers()).toEqual(["0", "14,000,000"]);
    expect(ranges()).toHaveLength(7);
  });

  it("shows the no-data swatch only when a value is missing", () => {
    const { rerender } = render(<Legend />);
    expect(screen.queryByText("No data")).toBeNull();
    rerender(<Legend noValue />);
    expect(screen.getByText("No data")).toBeVisible();
    rerender(<Legend noValue noValueLabel="Not measured" />);
    expect(screen.getByText("Not measured")).toBeVisible();
  });

  it("shows the ends alone, or words in place of numbers", () => {
    const { rerender } = render(<Legend labels="ends" />);
    expect(numbers()).toEqual(["0", "100"]);
    rerender(<Legend labels="words" />);
    expect(numbers()).toEqual([]);
    expect(screen.getByText("Less")).toBeVisible();
    expect(screen.getByText("More")).toBeVisible();
    // The words name the ends, so the ranges stay for a screen reader.
    expect(ranges()[0]).toBe("0 to 20");
    rerender(<Legend labels="words" words={["Quiet", "Busy"]} />);
    expect(screen.getByText("Busy")).toBeVisible();
  });

  it("says which steps are open", () => {
    render(<Legend values={[15]} options={{ thresholds: [10, 20] }} />);
    expect(ranges()).toEqual(["under 10", "10 to 20", "20 and over"]);
    expect(numbers()).toEqual(["10", "20"]);
  });

  it("takes other words for a range", () => {
    render(
      <Legend
        values={[15]}
        options={{ thresholds: [10, 20] }}
        rangeLabel={(from, to) =>
          from === null ? `unter ${to}` : to === null ? `ab ${from}` : `${from} bis ${to}`
        }
      />,
    );
    expect(ranges()).toEqual(["unter 10", "10 bis 20", "ab 20"]);
  });

  it("writes a single number for one value, and for a step that holds one", () => {
    const { rerender } = render(<Legend values={[7, 7]} />);
    expect(ranges()).toEqual(["7"]);
    expect(numbers()).toEqual(["7"]);
    rerender(<Legend values={[1, 2, 3]} options={{ method: "quantile" }} />);
    expect(ranges()).toEqual(["1 to 2", "2 to 3", "3"]);
    expect(new Set(numbers())).toEqual(new Set(["1", "2", "3"]));
    expect(numbers()).toHaveLength(3);
  });

  it("draws nothing without values, but for the no-data swatch", () => {
    const { container, rerender } = render(<Legend values={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Legend values={[null]} noValue />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText("No data")).toBeVisible();
  });

  it("merges className last and marks its parts", () => {
    render(<Legend className="gap-x-8" noValue />);
    const root = document.querySelector("[data-slot=heatmap-legend]");
    expect(root).toHaveClass("gap-x-8");
    expect(root).not.toHaveClass("gap-x-4");
    for (const el of root?.querySelectorAll("[class]") ?? []) {
      expect(el).toHaveAttribute("data-slot");
    }
  });

  it("draws on a server", () => {
    expect(renderToString(<Legend noValue />)).toContain("80 to 100");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Legend noValue />);
    await expectNoA11yViolations(container);
  });
});

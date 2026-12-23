import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Sparkline } from "./sparkline.js";

const trend = [12, 18, 15, 21, 26];

const all = (slot: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot=${slot}]`));
const part = (slot: string) => {
  const found = all(slot)[0];
  if (!found) throw new Error(`no ${slot} was drawn`);
  return found;
};
/** Every coordinate a path names, control points included, as [x, y] pairs in the viewBox's percent. */
const pointsOf = (path: Element) => {
  const numbers = (path.getAttribute("d")?.match(/-?[\d.]+/g) ?? []).map(Number);
  return Array.from({ length: numbers.length / 2 }, (_, i) => [
    numbers[2 * i] as number,
    numbers[2 * i + 1] as number,
  ]);
};

describe("Sparkline", () => {
  it("is hidden from screen readers without a label", () => {
    render(<Sparkline data={trend} />);
    expect(part("sparkline")).toHaveAttribute("aria-hidden", "true");
    expect(part("sparkline")).not.toHaveAttribute("role");
    expect(part("sparkline")).not.toHaveAttribute("aria-label");
  });

  it("is an image named by its label", () => {
    render(<Sparkline data={trend} label="Revenue, rising over 30 days" />);
    const image = screen.getByRole("img", { name: "Revenue, rising over 30 days" });
    expect(image).toBe(part("sparkline"));
    expect(image).not.toHaveAttribute("aria-hidden");
  });

  it("is an image named by the caller's aria-label or aria-labelledby too", () => {
    const { rerender } = render(<Sparkline data={trend} aria-label="Orders, falling" />);
    expect(screen.getByRole("img", { name: "Orders, falling" })).toBe(part("sparkline"));
    rerender(
      <>
        <h2 id="revenue">Revenue, rising over 30 days</h2>
        <Sparkline data={trend} aria-labelledby="revenue" />
      </>,
    );
    const image = screen.getByRole("img", { name: "Revenue, rising over 30 days" });
    expect(image).toBe(part("sparkline"));
  });

  it("spans the lowest value to the highest, wherever zero is", () => {
    const { rerender } = render(<Sparkline data={[20, 30, 25]} />);
    for (const data of [
      [20, 30, 25],
      [-20, 10, -5],
    ]) {
      rerender(<Sparkline data={data} />);
      const points = pointsOf(part("sparkline-line"));
      expect(points[0], String(data)).toEqual([0, 100]);
      expect(points.at(-1), String(data)).toEqual([100, 50]);
      expect(Math.min(...points.map(([, y]) => y as number)), String(data)).toBe(0);
    }
  });

  it("leaves a gap for a missing value", () => {
    render(<Sparkline data={[1, 2, null, 3, 4]} area />);
    for (const slot of ["sparkline-line", "sparkline-area"]) {
      expect(part(slot).getAttribute("d")?.match(/M/g), slot).toHaveLength(2);
    }
  });

  it("counts anything but a finite number as missing", () => {
    const { rerender } = render(<Sparkline data={[1, 2, null, 3, null]} />);
    const drawing = () => [
      part("sparkline-line").getAttribute("d"),
      part("sparkline-dot").getAttribute("style"),
    ];
    const withNulls = drawing();
    for (const missing of [Number.NaN, Number.POSITIVE_INFINITY, undefined, "9"] as number[]) {
      rerender(<Sparkline data={[1, 2, missing, 3, missing]} />);
      expect(drawing(), String(missing)).toEqual(withNulls);
    }
    // Filled in by index, with holes where nothing was counted.
    const holes = [1, 2];
    holes[3] = 3;
    holes.length = 5;
    rerender(<Sparkline data={holes} />);
    expect(drawing(), "holes").toEqual(withNulls);
  });

  it("draws a value alone between gaps as a point", () => {
    const spots = (slot: string) => all(slot).map(({ style }) => [style.left, style.top]);
    const { rerender } = render(<Sparkline data={[1, null, 3, null, 2]} area />);
    expect(spots("sparkline-point")).toEqual([
      ["0%", "100%"],
      ["50%", "0%"],
    ]);
    // The latest value stands alone too, and has the dot.
    expect(spots("sparkline-dot")).toEqual([["100%", "50%"]]);
    expect(document.querySelectorAll("path")).toHaveLength(0);

    rerender(<Sparkline data={[1, 2, null, 3, null, 2, 1]} />);
    expect(spots("sparkline-point")).toEqual([["50%", "0%"]]);
    expect(part("sparkline-line").getAttribute("d")?.match(/M/g)).toHaveLength(2);
  });

  it("draws a flat line at mid-height when every value is equal", () => {
    render(<Sparkline data={[7, 7, 7]} />);
    const ys = pointsOf(part("sparkline-line")).map(([, y]) => y);
    expect(ys.length).toBeGreaterThanOrEqual(3);
    expect(new Set(ys)).toEqual(new Set([50]));
    expect(part("sparkline-dot").style.top).toBe("50%");
  });

  it("draws a flat line when the values differ only by rounding", () => {
    // Every order cost $9.99, so each day's average does too, but for the last digits of the sum.
    const averages = [12, 14, 11, 15, 17, 13].map((orders) => {
      let sum = 0;
      for (let i = 0; i < orders; i++) sum += 9.99;
      return sum / orders;
    });
    expect(new Set(averages).size).toBeGreaterThan(1);
    const heights = () => new Set(pointsOf(part("sparkline-line")).map(([, y]) => y));
    const { rerender } = render(<Sparkline data={averages} />);
    expect(heights()).toEqual(new Set([50]));
    rerender(<Sparkline data={averages.map((average) => -average)} />);
    expect(heights()).toEqual(new Set([50]));
    // A real change, however small beside the value, still fills the height: here a cent.
    for (const data of [
      [9.99, 10, 9.99],
      [1_000_000, 1_000_000.01],
    ]) {
      rerender(<Sparkline data={data} />);
      expect(heights(), String(data)).toContain(0);
      expect(heights(), String(data)).toContain(100);
    }
  });

  it("puts the dot on the latest value", () => {
    const { rerender } = render(<Sparkline data={[1, 3, null]} />);
    const onLatest = (x: number, y: number) => {
      expect(pointsOf(part("sparkline-line")).at(-1)).toEqual([x, y]);
      expect(part("sparkline-dot").style.left).toBe(`${x}%`);
      expect(part("sparkline-dot").style.top).toBe(`${y}%`);
    };
    onLatest(50, 0);
    rerender(<Sparkline data={[1, 4, 2, null]} />);
    onLatest(66.667, 66.667);
    // 6px, parted from the line by a ring in the card's colour.
    expect(part("sparkline-dot")).toHaveClass("size-1.5", "ring-2", "ring-card");
  });

  it("draws one value as a centred dot, and nothing for no data, keeping its size", () => {
    const { rerender } = render(<Sparkline data={[5]} area />);
    expect(document.querySelectorAll("path")).toHaveLength(0);
    expect(part("sparkline-dot").style.left).toBe("50%");
    expect(part("sparkline-dot").style.top).toBe("50%");
    for (const data of [[], [null, null]]) {
      rerender(<Sparkline data={data} area />);
      expect(document.querySelectorAll("path")).toHaveLength(0);
      expect(all("sparkline-dot")).toHaveLength(0);
      expect(part("sparkline")).toHaveClass("h-8", "w-24");
    }
  });

  it("stretches its line without distorting the stroke", () => {
    render(<Sparkline data={trend} />);
    const svg = part("sparkline-svg");
    expect(svg).toHaveAttribute("viewBox", "0 0 100 100");
    expect(svg).toHaveAttribute("preserveAspectRatio", "none");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    // The highest and lowest values sit on its edges, where half the stroke is outside.
    expect(svg).toHaveClass("overflow-visible");
    expect(part("sparkline-line")).toHaveClass(
      "fill-none",
      "stroke-[1.5]",
      "stroke-(--chart-color)",
      "[vector-effect:non-scaling-stroke]",
      "forced-colors:stroke-[CanvasText]",
    );
  });

  it("curves smoothly through its values, and its glow follows the same curve", () => {
    render(<Sparkline data={trend} area />);
    const line = part("sparkline-line").getAttribute("d") ?? "";
    expect(line).toMatch(/^M[\d. ]+(C[\d. ]+){4}$/);
    expect(part("sparkline-area")).toHaveAttribute("d", `${line}L100 100L0 100Z`);
  });

  it("draws in the first chart colour, or in its own", () => {
    const data = [1, null, 3, 4];
    const { rerender } = render(<Sparkline data={data} />);
    const colours = () =>
      ["sparkline-line", "sparkline-point", "sparkline-dot"].map((slot) =>
        part(slot).style.getPropertyValue("--chart-color"),
      );
    const first = "var(--chart-1, oklch(0.5 0.22 265))";
    expect(colours()).toEqual([first, first, first]);
    rerender(<Sparkline data={data} color="tomato" />);
    expect(colours()).toEqual(["tomato", "tomato", "tomato"]);
    // `color` is also an attribute a span takes: it must not land there.
    expect(part("sparkline")).not.toHaveAttribute("color");
  });

  it("fills its area from its own gradient, only when asked", () => {
    const { container } = render(
      <>
        <Sparkline data={trend} area />
        <Sparkline data={trend} area color="tomato" />
        <Sparkline data={trend} />
      </>,
    );
    const areas = all("sparkline-area");
    expect(areas).toHaveLength(2);
    expect(container.querySelectorAll("linearGradient")).toHaveLength(2);
    const ids = areas.map((area) => /^url\(#(.+)\)$/.exec(area.getAttribute("fill") ?? "")?.[1]);
    expect(ids[0]).toBeTruthy();
    expect(ids[0]).not.toBe(ids[1]);
    for (const [i, color] of ["var(--chart-1, oklch(0.5 0.22 265))", "tomato"].entries()) {
      const gradient = areas[i]?.closest("svg")?.querySelector(`[id="${ids[i]}"]`);
      expect(gradient?.tagName).toBe("linearGradient");
      const stops = Array.from(gradient?.querySelectorAll<SVGElement>("stop") ?? []);
      expect(
        stops.map(({ style }) => [
          style.getPropertyValue("stop-color"),
          style.getPropertyValue("stop-opacity"),
        ]),
      ).toEqual([
        [color, "0.24"],
        [color, "0"],
      ]);
      // It closes along the drawing's foot, under the first and the latest value.
      expect(pointsOf(areas[i] as Element).slice(-2)).toEqual([
        [100, 100],
        [0, 100],
      ]);
    }
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(<Sparkline ref={ref} className="h-6 w-16" data={trend} />);
    const sparkline = part("sparkline");
    expect(sparkline.tagName).toBe("SPAN");
    expect(sparkline).toHaveClass("relative", "inline-block", "shrink-0", "align-middle");
    expect(sparkline).toHaveClass("h-6", "w-16");
    expect(sparkline).not.toHaveClass("h-8");
    expect(sparkline).not.toHaveClass("w-24");
    expect(ref.current).toBe(sparkline);
  });

  it("renders as another element through the render prop", () => {
    render(<Sparkline data={trend} label="Visits, rising" render={<div id="visits" />} />);
    const sparkline = part("sparkline");
    expect(sparkline.tagName).toBe("DIV");
    expect(sparkline).toHaveAttribute("id", "visits");
    expect(sparkline).toBe(screen.getByRole("img", { name: "Visits, rising" }));
    expect(sparkline).toContainElement(part("sparkline-line"));
    expect(sparkline).toContainElement(part("sparkline-dot"));
  });

  it("puts data-slot on every part", () => {
    const { container, rerender } = render(<Sparkline data={trend} area />);
    const slots = () =>
      Array.from(container.querySelectorAll("[data-slot]")).map((el) =>
        el.getAttribute("data-slot"),
      );
    expect(slots()).toEqual([
      "sparkline",
      "sparkline-plot",
      "sparkline-svg",
      "sparkline-area",
      "sparkline-line",
      "sparkline-dot",
    ]);
    // With a value alone between gaps.
    rerender(<Sparkline data={[1, 2, null, 3, null, 2, 1]} />);
    expect(slots()).toEqual([
      "sparkline",
      "sparkline-plot",
      "sparkline-svg",
      "sparkline-line",
      "sparkline-point",
      "sparkline-dot",
    ]);
  });

  it("server-renders without touching window", () => {
    const html = renderToString(<Sparkline data={trend} area label="Visits, rising" />);
    expect(html).toContain('aria-label="Visits, rising"');
    for (const slot of ["sparkline-area", "sparkline-line", "sparkline-dot"]) {
      expect(html).toContain(`data-slot="${slot}"`);
    }
    expect(() => renderToString(<Sparkline data={[]} />)).not.toThrow();
  });

  it("has no axe violations", async () => {
    const { rerender } = render(<Sparkline data={trend} area />);
    await expectNoA11yViolations(document.body);
    for (const data of [trend, [5], []]) {
      rerender(<Sparkline data={data} area label="Visits, rising" />);
      await expectNoA11yViolations(document.body);
    }
  });
});

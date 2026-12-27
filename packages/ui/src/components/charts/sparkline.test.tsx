import { render, screen } from "@testing-library/react";
import { createRef, type ReactElement } from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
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
    expect(part("sparkline-dot")).toHaveClass(
      "size-(--glowyx-sparkline-dot-size,--spacing(1.5))",
      "ring-2",
      "ring-card",
    );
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
      expect(part("sparkline")).toHaveClass(
        "h-(--glowyx-sparkline-height,--spacing(8))",
        "w-(--glowyx-sparkline-width,--spacing(24))",
      );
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
    expect(sparkline).not.toHaveClass("h-(--glowyx-sparkline-height,--spacing(8))");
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

  it("draws the same markup as ever without its newer props", () => {
    // The id is React's own.
    const html = (sparkline: ReactElement) =>
      renderToStaticMarkup(sparkline).replace(/(id="|#)[^")]+/g, "$1id");
    expect(html(<Sparkline data={[12, 18, 15]} />)).toMatchInlineSnapshot(
      `"<span data-slot="sparkline" aria-hidden="true" class="relative inline-block h-(--glowyx-sparkline-height,--spacing(8)) w-(--glowyx-sparkline-width,--spacing(24)) shrink-0 align-middle"><span data-slot="sparkline-plot" class="absolute inset-0.75 [print-color-adjust:exact]"><svg data-slot="sparkline-svg" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" class="absolute inset-0 size-full overflow-visible"><path data-slot="sparkline-line" d="M0 100C16.667 50 33.333 0 50 0C66.667 0 83.333 25 100 50" class="fill-none stroke-[1.5] stroke-(--chart-color) [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]" style="--chart-color:var(--chart-1, oklch(0.5 0.22 265))"></path></svg><span data-slot="sparkline-dot" class="absolute size-(--glowyx-sparkline-dot-size,--spacing(1.5)) -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) ring-2 ring-card forced-colors:bg-[CanvasText]" style="--chart-color:var(--chart-1, oklch(0.5 0.22 265));left:100%;top:50%"></span></span></span>"`,
    );
    expect(
      html(<Sparkline data={[1, null, 3, 4]} area color="tomato" label="Visits" />),
    ).toMatchInlineSnapshot(
      `"<span data-slot="sparkline" role="img" aria-label="Visits" class="relative inline-block h-(--glowyx-sparkline-height,--spacing(8)) w-(--glowyx-sparkline-width,--spacing(24)) shrink-0 align-middle"><span data-slot="sparkline-plot" class="absolute inset-0.75 [print-color-adjust:exact]"><svg data-slot="sparkline-svg" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" class="absolute inset-0 size-full overflow-visible"><linearGradient id="id" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:tomato;stop-opacity:0.24"></stop><stop offset="1" style="stop-color:tomato;stop-opacity:0"></stop></linearGradient><path data-slot="sparkline-area" d="M66.667 33.333C77.778 22.222 88.889 11.111 100 0L100 100L66.667 100Z" fill="url(#id)"></path><path data-slot="sparkline-line" d="M66.667 33.333C77.778 22.222 88.889 11.111 100 0" class="fill-none stroke-[1.5] stroke-(--chart-color) [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]" style="--chart-color:tomato"></path></svg><span data-slot="sparkline-point" class="absolute size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) forced-colors:bg-[CanvasText]" style="--chart-color:tomato;left:0%;top:100%"></span><span data-slot="sparkline-dot" class="absolute size-(--glowyx-sparkline-dot-size,--spacing(1.5)) -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) ring-2 ring-card forced-colors:bg-[CanvasText]" style="--chart-color:tomato;left:100%;top:0%"></span></span></span>"`,
    );
  });

  /** The bars of a path, each as [left, right, top, bottom] in percent. */
  const barsOf = (path: Element) =>
    (path.getAttribute("d")?.match(/M[^Z]+/g) ?? []).map((bar) => {
      const [x, y, width, to] = (bar.match(/-?[\d.]+/g) ?? []).map(Number) as [
        number,
        number,
        number,
        number,
      ];
      return [x, x + width, Math.min(y, to), Math.max(y, to)];
    });
  const bars = () => all("sparkline-bars").flatMap(barsOf);

  it("stands its bars on zero, also when the scale is said to begin higher", () => {
    const { rerender } = render(<Sparkline variant="bar" data={[50, 100, 75]} />);
    const feet = () => new Set(bars().map(([, , , bottom]) => bottom));
    expect(feet()).toEqual(new Set([100]));
    expect(bars().map(([, , top]) => top)).toEqual([50, 0, 25]);
    rerender(<Sparkline variant="bar" data={[50, 100, 75]} min={40} />);
    expect(feet()).toEqual(new Set([100]));
    expect(bars().map(([, , top]) => top)).toEqual([50, 0, 25]);
    // Below zero they hang from it.
    rerender(<Sparkline variant="bar" data={[50, -50]} mark="none" />);
    expect(bars().map(([, , ...ends]) => ends)).toEqual([
      [0, 50],
      [50, 100],
    ]);
  });

  it("singles out the last bar, the extremes or none", () => {
    const counts = () => [
      all("sparkline-bars")
        .filter((path) => path.hasAttribute("data-marked"))
        .flatMap(barsOf).length,
      bars().length,
    ];
    const data = [3, 9, 1, 5];
    const { rerender } = render(<Sparkline variant="bar" data={data} />);
    expect(counts()).toEqual([1, 4]);
    rerender(<Sparkline variant="bar" data={data} mark="extremes" />);
    expect(counts()).toEqual([2, 4]);
    rerender(<Sparkline variant="bar" data={data} mark="none" />);
    expect(counts()).toEqual([4, 4]);
  });

  it("joins neighbours when there are too many bars for a word", () => {
    const data = Array.from({ length: 100 }, (_, i) => (i < 50 ? 10 : 20));
    const { rerender } = render(<Sparkline variant="bar" size="lg" data={data} />);
    expect(bars()).toHaveLength(60);
    // By their mean: none is higher than the highest value.
    expect(new Set(bars().map(([, , top]) => top))).toEqual(new Set([50, 0]));
    rerender(<Sparkline variant="bar" size="sm" data={data} />);
    expect(bars()).toHaveLength(20);
  });

  it("never joins wins and losses, which would make draws or hide a loss", () => {
    const data = Array.from({ length: 90 }, (_, i) => (i % 3 === 0 ? -1 : 1));
    render(<Sparkline variant="win-loss" size="sm" mark="none" data={data} />);
    expect(bars()).toHaveLength(90);
    expect(bars().filter(([, , top]) => top === 55)).toHaveLength(30);
  });

  it("draws wins and losses as long as each other, and a zero as a short line", () => {
    render(
      <Sparkline
        variant="win-loss"
        data={[3, -1, 0, null, 120]}
        mark="none"
        band={{ from: 0, to: 9 }}
      />,
    );
    const heights = bars().map(([, , top = 0, bottom = 0]) => bottom - top);
    // Losses are a path of their own, because they are hollow.
    expect(heights).toEqual([45, 4, 45, 45]);
    expect(all("sparkline-bars")[1]).toHaveClass("fill-none");
    expect(all("sparkline-band")).toHaveLength(0);
  });

  it("holds each value until the next in steps", () => {
    render(<Sparkline variant="step" data={[1, 3, 2]} />);
    expect(pointsOf(part("sparkline-line"))).toHaveLength(5);
    expect(part("sparkline-line").getAttribute("d")).toBe("M0 100L50 100L50 0L100 0L100 50");
  });

  it("keeps a target and a normal range in sight, wherever the data is", () => {
    render(<Sparkline data={[4, 6]} target={10} band={{ from: 0, to: 5 }} />);
    expect(part("sparkline-target").getAttribute("d")).toBe("M0 0H100");
    expect(part("sparkline-band").getAttribute("d")).toBe("M0 50H100V100H0Z");
    expect(part("sparkline-dot").style.top).toBe("40%");
  });

  it("cuts at the edge what lies outside a scale it is given", () => {
    render(<Sparkline data={[0, 200]} min={0} max={100} />);
    expect(part("sparkline-dot").style.top).toBe("0%");
    expect(part("sparkline-svg")).toHaveClass("overflow-hidden");
  });

  it("marks the highest and the lowest value, or none", () => {
    const places = () => all("sparkline-dot").map(({ style }) => style.top);
    const { rerender } = render(<Sparkline data={[2, 5, 1, 3]} mark="extremes" />);
    expect(places()).toEqual(["0%", "100%"]);
    rerender(<Sparkline data={[4, 4]} mark="extremes" />);
    expect(places()).toEqual(["50%"]);
    rerender(<Sparkline data={[1, 2, null, 3]} mark="none" />);
    expect(places()).toEqual([]);
    // Nothing else would show the last one.
    expect(all("sparkline-point")).toHaveLength(1);
  });

  it("takes the colour of the sign", () => {
    const colours = (slot: string) =>
      all(slot).map(({ style }) => style.getPropertyValue("--chart-color"));
    const { rerender } = render(<Sparkline data={[1, 2]} tone="sign" />);
    const [up] = colours("sparkline-line");
    rerender(<Sparkline data={[2, 1]} tone="sign" />);
    const [down] = colours("sparkline-line");
    expect(up).not.toBe(down);
    rerender(<Sparkline variant="bar" data={[2, -1]} tone="sign" mark="none" />);
    expect(colours("sparkline-bars")).toEqual([up, down]);
  });

  it("names itself by its data when asked", () => {
    const name = () => screen.getByRole("img").getAttribute("aria-label");
    const { rerender } = render(<Sparkline data={[12, 40, null, 31]} summary />);
    expect(name()).toBe("From 12 to 31, highest 40");
    rerender(<Sparkline data={[1, -1, 0, 2]} variant="win-loss" summary />);
    expect(name()).toBe("2 above zero, 1 below, 1 at zero");
    rerender(<Sparkline data={[]} summary />);
    expect(name()).toBe("No data");
    rerender(<Sparkline data={[7, 7]} summary format={{ style: "currency", currency: "USD" }} />);
    expect(name()).toBe("$7.00 throughout");
    rerender(
      <Sparkline
        data={[1.5, 2.5]}
        summary
        locale="de-DE"
        text={{ change: "Von {first} auf {last}" }}
      />,
    );
    expect(name()).toBe("Von 1,5 auf 2,5");
    // A name of one's own goes first.
    rerender(<Sparkline data={[1, 2]} summary label="Orders" />);
    expect(name()).toBe("Orders");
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

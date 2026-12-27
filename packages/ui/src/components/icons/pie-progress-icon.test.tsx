import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { PieProgressIcon } from "./pie-progress-icon.js";

const slot = (name: string) => `[data-slot=pie-progress-icon${name}]`;
const icon = () => document.querySelector(slot("")) as SVGSVGElement;
const cuts = () => icon().querySelectorAll(slot("-cut"));
const ticked = () => !icon().querySelector(slot("-tick"))?.classList.contains("opacity-0");

/** How much of the disc is filled, from 0 to 1, and whether it says that all is done. */
const drawn = () => {
  const line = icon().querySelector(slot("-filled")) as Element;
  const [filled] = (line.getAttribute("stroke-dasharray") ?? "").split(" ").map(Number);
  const share = Number(filled) / (2 * Math.PI * Number(line.getAttribute("r")));
  return [Math.round(share * 1000) / 1000, icon().hasAttribute("data-done") && ticked()];
};

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  document.body.innerHTML = "";
});

const pies = [
  [0, 0, false],
  [0.004, 0.06, false],
  [0.25, 0.25, false],
  [0.5, 0.5, false],
  [0.75, 0.75, false],
  [0.996, 0.92, false],
  [1, 1, true],
] as const;

describe("PieProgressIcon", () => {
  it("is never empty after a start, and never full before the end", () => {
    const { rerender } = render(<PieProgressIcon />);
    expect(drawn()).toEqual([0, false]);
    for (const [value, ...wanted] of [...pies].reverse()) {
      rerender(<PieProgressIcon value={value} />);
      expect(drawn(), `${value}`).toEqual(wanted);
    }
  });

  it("draws every value on the server as it is", () => {
    for (const [value, ...wanted] of pies) {
      document.body.innerHTML = renderToString(<PieProgressIcon value={value} />);
      expect(drawn(), `${value}`).toEqual(wanted);
      expect(icon().outerHTML).not.toMatch(/animat/);
    }
  });

  it("takes values that make no sense for the nearest that does", () => {
    const { rerender } = render(<PieProgressIcon />);
    for (const [value, ...wanted] of [
      [-1, 0, false],
      [2, 1, true],
      [Number.POSITIVE_INFINITY, 1, true],
      [Number.NaN, 0, false],
      [null as never, 0, false],
    ] as const) {
      rerender(<PieProgressIcon value={value} />);
      expect(drawn(), `${value}`).toEqual(wanted);
    }
  });

  it("keeps the same air to the line around it in every weight", () => {
    const { rerender } = render(<PieProgressIcon value={0.5} />);
    const radius = () => Number(icon().querySelector(slot("-disc"))?.getAttribute("r"));
    for (const [weight, line] of [
      ["light", 1.5],
      ["regular", 2],
      ["bold", 2.5],
    ] as const) {
      rerender(<PieProgressIcon value={0.5} weight={weight} />);
      expect(9 - line / 2 - radius(), weight).toBe(1.5);
    }
  });

  it("counts whole parts, at least one after a start and at most all but one", () => {
    const { rerender } = render(<PieProgressIcon steps={4} />);
    expect(cuts()).toHaveLength(4);
    for (const [value, parts] of [
      [0, 0],
      [0.01, 1],
      [0.25, 1],
      [0.49, 1],
      [0.5, 2],
      [0.999, 3],
    ] as const) {
      rerender(<PieProgressIcon value={value} steps={4} />);
      expect(drawn(), `${value}`).toEqual([parts / 4, false]);
    }
    rerender(<PieProgressIcon value={1} steps={4} />);
    expect(drawn()).toEqual([1, true]);
  });

  it("is done where all parts were added up, though the sum is a hair under 1", () => {
    const sum = Array.from({ length: 10 }, () => 0.1).reduce((all, one) => all + one, 0);
    expect(sum).toBeLessThan(1);
    const { rerender } = render(<PieProgressIcon value={sum} />);
    expect(drawn()).toEqual([1, true]);
    rerender(<PieProgressIcon value={sum} steps={5} />);
    expect(drawn()).toEqual([1, true]);
    // One of a hundred million is still missing.
    rerender(<PieProgressIcon value={1 - 1e-8} />);
    expect(drawn()).toEqual([0.92, false]);
  });

  it("counts every part of a value that was divided", () => {
    for (const steps of [2, 3, 4, 5, 6, 7, 8]) {
      for (let done = 1; done < steps; done++) {
        const { unmount } = render(<PieProgressIcon value={done / steps} steps={steps} />);
        expect(cuts()).toHaveLength(steps);
        expect(drawn(), `${done} of ${steps}`).toEqual([
          Math.round((done / steps) * 1000) / 1000,
          false,
        ]);
        unmount();
      }
    }
  });

  it("fills evenly where there are too many parts to see, or none", () => {
    const { rerender } = render(<PieProgressIcon value={0.4} />);
    for (const steps of [undefined, 0, 1, 9, 120, 2.5, -3, Number.NaN]) {
      rerender(<PieProgressIcon value={0.4} steps={steps} />);
      expect(cuts(), `${steps}`).toHaveLength(0);
      expect(drawn(), `${steps}`).toEqual([0.4, false]);
    }
  });

  it("keeps its elements from value to value, so that CSS can move them", () => {
    const { rerender } = render(<PieProgressIcon steps={3} />);
    const before = Array.from(icon().querySelectorAll("*"));
    for (const value of [0.4, 1, 0.7, 0]) {
      rerender(<PieProgressIcon steps={3} value={value} />);
      expect(Array.from(icon().querySelectorAll("*"))).toEqual(before);
    }
  });

  it("is hidden beside a text and named where it stands alone", () => {
    const { rerender } = render(<PieProgressIcon value={0.5} />);
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    rerender(<PieProgressIcon value={0.5} label="Half done" />);
    expect(icon()).toHaveAttribute("aria-label", "Half done");
    expect(icon()).toHaveAttribute("role", "img");
  });

  it("hands its ref, its size and other attributes to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    render(<PieProgressIcon ref={ref} size={32} weight="bold" className="text-info" id="pie" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("width", "2rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAttribute("id", "pie");
    expect(icon()).toHaveClass("text-info");
    for (const name of ["value", "steps", "data-on", "data-off", "data-done"]) {
      expect(icon()).not.toHaveAttribute(name);
    }
  });
});

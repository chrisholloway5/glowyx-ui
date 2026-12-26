import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { MoodFaceIcon } from "./mood-face-icon.js";

const slot = (name: string) => `[data-slot=mood-face-icon${name}]`;
const icon = () => document.querySelector(slot("")) as SVGSVGElement;
const part = (name: string) => icon().querySelector(slot(`-${name}`)) as SVGPathElement;
const numbers = (name: string) =>
  (
    part(name)
      .getAttribute("d")
      ?.match(/-?[\d.]+/g) ?? []
  ).map(Number);
const face = () => [part("mouth").getAttribute("d"), part("eyes").getAttribute("d")];

/** How far the middle of the mouth hangs below its ends, in units of the grid. */
const smile = () => {
  const [, end = 0, , bend = 0] = numbers("mouth");
  return Math.round((bend - end) * 0.75 * 100) / 100;
};

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  document.body.innerHTML = "";
});

describe("MoodFaceIcon", () => {
  it("bends the mouth more, the better the mood", () => {
    const { rerender } = render(<MoodFaceIcon value={0.5} />);
    expect(smile()).toBe(0);
    const smiles = [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1].map((value) => {
      rerender(<MoodFaceIcon value={value} />);
      return smile();
    });
    expect(smiles).toEqual([...smiles].sort((a, b) => a - b));
    expect(new Set(smiles).size).toBe(smiles.length);
    expect(smiles[0]).toBeLessThan(-1.5);
    expect(smiles.at(-1)).toBeGreaterThan(1.5);
  });

  it("has the same mouth and eyes on both sides", () => {
    const { rerender } = render(<MoodFaceIcon />);
    for (const value of [0, 0.3, 0.5, 0.8, 1]) {
      rerender(<MoodFaceIcon value={value} />);
      const [x1 = 0, y1, x2 = 0, y2, x3 = 0, y3, x4 = 0, y4] = numbers("mouth");
      expect([x1 + x4, x2 + x3, y1, y2].map((n) => Number(n).toFixed(2))).toEqual(
        [24, 24, y4, y3].map((n) => Number(n).toFixed(2)),
      );
      const eyes = numbers("eyes");
      eyes.slice(0, 6).forEach((n, index) => {
        const other = Number(eyes[index + 6]);
        expect(index % 2 ? other : 24 - other).toBeCloseTo(n, 5);
      });
    }
  });

  it("follows a scale of its own", () => {
    const at = (props: { value: number; min?: number; max?: number }) => {
      const { unmount } = render(<MoodFaceIcon {...props} />);
      const drawn = face();
      unmount();
      return drawn;
    };
    for (const [stars, value] of [
      [1, 0],
      [2, 0.25],
      [3, 0.5],
      [4.5, 0.875],
      [5, 1],
    ] as const) {
      expect(at({ value: stars, min: 1, max: 5 }), `${stars}`).toEqual(at({ value }));
      expect(at({ value: stars - 3, min: -2, max: 2 }), `${stars}`).toEqual(at({ value }));
    }
  });

  it("follows a scale on which less is better", () => {
    const { rerender } = render(<MoodFaceIcon value={0} min={10} max={0} />);
    const at = (value: number) => {
      rerender(<MoodFaceIcon value={value} min={10} max={0} />);
      return smile();
    };
    expect(at(0)).toBeGreaterThan(1.5);
    expect(at(5)).toBe(0);
    expect(at(10)).toBeLessThan(-1.5);
    expect(at(12)).toBe(at(10));
    expect(at(-1)).toBe(at(0));
  });

  it("stays on its scale, and is neutral where there is no value", () => {
    const { rerender } = render(<MoodFaceIcon />);
    const neutral = face();
    expect(smile()).toBe(0);
    for (const value of [Number.NaN, null as never, "good" as never]) {
      rerender(<MoodFaceIcon value={value} />);
      expect(face(), `${value}`).toEqual(neutral);
    }
    rerender(<MoodFaceIcon value={1} min={3} max={3} />);
    expect(face()).toEqual(neutral);
    rerender(<MoodFaceIcon value={7} />);
    expect(smile()).toBeGreaterThan(1.5);
    rerender(<MoodFaceIcon value={0} min={1} max={5} />);
    expect(smile()).toBeLessThan(-1.5);
    rerender(<MoodFaceIcon value={Number.POSITIVE_INFINITY} />);
    expect(smile()).toBeGreaterThan(1.5);
  });

  it("draws every mood on the server as it is, with nothing that plays", () => {
    const { rerender } = render(<MoodFaceIcon />);
    const values = [0, 0.25, 0.5, 0.75, 1, 1 / 3];
    const wanted = values.map((value) => {
      rerender(<MoodFaceIcon value={value} />);
      return face();
    });
    values.forEach((value, index) => {
      document.body.innerHTML = renderToString(<MoodFaceIcon value={value} />);
      expect(face()).toEqual(wanted[index]);
      expect(icon().outerHTML).not.toMatch(/animat|<style/);
    });
  });

  it("cuts the mouth and the eyes out of a solid face", () => {
    const { rerender } = render(<MoodFaceIcon value={1} />);
    const drawn = face();
    const head = () => part("head").getAttribute("fill");
    expect(icon().querySelector("mask")).toBeNull();
    expect(head()).toBeNull();
    rerender(<MoodFaceIcon value={1} look="solid" />);
    expect(face()).toEqual(drawn);
    expect(head()).toBe("currentColor");
    const mask = icon().querySelector("mask");
    expect(mask?.contains(part("mouth")) && mask.contains(part("eyes"))).toBe(true);
    expect(icon().querySelectorAll(`${slot("-mouth")},${slot("-eyes")}`)).toHaveLength(2);
    expect(part("head").closest("g,circle")?.getAttribute("mask")).toBe(`url(#${mask?.id})`);
  });

  it("blinks only when asked, and never with reduced motion", () => {
    render(<MoodFaceIcon blink />);
    expect(part("eyes").getAttribute("class")).toContain(
      "motion-safe:[animation:glowyx-mood-face-icon-blink_",
    );
    expect(part("mouth").getAttribute("class")).not.toContain("animation");
    expect(document.documentElement.innerHTML).toContain("@keyframes glowyx-mood-face-icon-blink");
    // React hoists no style out of an svg: there each face would have a copy of its own.
    expect(document.querySelector("svg style")).toBeNull();
  });

  it("keeps its elements from mood to mood, so that CSS can move them", () => {
    const { rerender } = render(<MoodFaceIcon />);
    const before = Array.from(icon().querySelectorAll("*"));
    for (const value of [0, 1, 0.3]) {
      rerender(<MoodFaceIcon value={value} />);
      expect(Array.from(icon().querySelectorAll("*"))).toEqual(before);
    }
  });

  it("is hidden beside a text and named where it stands alone", () => {
    const { rerender } = render(<MoodFaceIcon value={1} />);
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    rerender(<MoodFaceIcon value={1} label="Very good" />);
    expect(icon()).toHaveAttribute("aria-label", "Very good");
    expect(icon()).toHaveAttribute("role", "img");
  });

  it("hands its ref, its size and other attributes to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    render(<MoodFaceIcon ref={ref} size={32} weight="bold" className="text-info" id="mood" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("width", "2rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAttribute("id", "mood");
    expect(icon()).toHaveClass("text-info");
    for (const name of ["value", "min", "max", "look", "blink", "data-on", "data-off"]) {
      expect(icon()).not.toHaveAttribute(name);
    }
  });
});

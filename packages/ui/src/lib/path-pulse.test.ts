import { describe, expect, it } from "vitest";
import { pathMask, pulseAxis, pulseCss } from "./path-pulse.js";

/** The svg inside the CSS image, read as a browser reads it. */
function drawing(image: string): Document {
  const address = /^url\(data:image\/svg\+xml,([^()]+)\)$/.exec(image)?.[1];
  if (!address) throw new Error(`${image} is no data address`);
  return new DOMParser().parseFromString(decodeURIComponent(address), "image/svg+xml");
}
const lines = (image: string) =>
  Array.from(drawing(image).querySelectorAll("path"), (path) => path.getAttribute("d"));

describe("pathMask", () => {
  it("stretches the drawing and keeps the lines' width", () => {
    const svg = drawing(pathMask(["M0 5H100", "M0,9 l10-3e1"], 100, 10, 1.5)).documentElement;
    expect(svg.getAttribute("viewBox")).toBe("0 0 100 10");
    expect(svg.getAttribute("preserveAspectRatio")).toBe("none");
    expect(svg.querySelector("g")?.getAttribute("stroke-width")).toBe("1.5");
    const paths = svg.querySelectorAll("path");
    expect(Array.from(paths, (path) => path.getAttribute("d"))).toEqual([
      "M0 5H100",
      "M0,9 l10-3e1",
    ]);
    for (const path of paths) expect(path.getAttribute("vector-effect")).toBe("non-scaling-stroke");
  });

  it("holds no sign that ends an address, a style or an attribute", () => {
    const address = pathMask(["M0 0L9 9"], 10, 10, 1).slice(4, -1);
    expect(address).not.toMatch(/[\s"'()<>&#\\]/);
    expect(address).toContain("%23000");
    expect(address).toContain("%27");
  });

  it("draws no more than lines, whatever a path holds", () => {
    const image = pathMask(
      ["M0 0L5 5'/><script>x</script><path d='", "M0 0\n  L9 9", "é%#"],
      9,
      9,
      1,
    );
    expect(drawing(image).querySelector("script, parsererror")).toBeNull();
    expect(lines(image)).toHaveLength(2);
    expect(lines(image)[1]).toBe("M0 0 L9 9");
  });

  // `none` would show the whole light.
  it("is an empty picture without a path", () => {
    expect(lines(pathMask([], 10, 10, 1))).toEqual([]);
    expect(lines(pathMask([" "], 10, 10, 1))).toEqual([]);
  });
});

describe("pulseAxis", () => {
  it("is the longer side", () => {
    expect(pulseAxis({ width: 300, height: 40 })).toBe("x");
    expect(pulseAxis({ width: 40, height: 300 })).toBe("y");
    expect(pulseAxis({ width: 40, height: 40 })).toBe("x");
  });
});

// What it draws is in e2e/items/path-pulse.spec.ts.
describe("pulseCss", () => {
  const css = pulseCss("[data-glowyx-test]");

  it("holds nothing that React 18 escapes in a style element", () => {
    expect(css).not.toMatch(/[&<>"']/);
  });

  it("moves by transform alone, and only without reduced motion", () => {
    const frames = [...css.matchAll(/@keyframes [\w-]+\{(from\{.*?\})(to\{.*?\})\}/g)];
    expect(frames).toHaveLength(2);
    for (const [, from, to] of frames) {
      expect(`${from}${to}`).toMatch(/^from\{transform:[^;]+\}to\{transform:[^;]+\}$/);
    }
    expect(css.indexOf("animation:")).toBeGreaterThan(css.indexOf("prefers-reduced-motion"));
  });

  it("keeps every rule to the component's own root", () => {
    const selectors = css
      .replace(/@keyframes [\w-]+\{.*?\}\}/g, "")
      .replace(/@media [^{]+\{/g, "")
      .matchAll(/([^{}]+)\{/g);
    for (const [, selector] of selectors) {
      for (const one of selector?.split(",") ?? []) expect(one).toMatch(/^\[data-glowyx-test\]/);
    }
  });
});

import { describe, expect, it } from "vitest";
import { gradientFill, inkAttributes, inkOf } from "./chart-export-paint.js";

describe("inkOf", () => {
  it("writes every kind of computed colour as six digits", () => {
    expect(inkOf("rgb(205, 79, 36)")).toEqual({ color: "#cd4f24", alpha: 1 });
    expect(inkOf("rgba(0, 0, 0, 0.5)")).toEqual({ color: "#000000", alpha: 0.5 });
    expect(inkOf("oklch(1 0 0)")).toEqual({ color: "#ffffff", alpha: 1 });
    expect(inkOf("oklab(0 0 0 / 0.25)")).toEqual({ color: "#000000", alpha: 0.25 });
    expect(inkOf("color(srgb 1 0.5 0 / 0.4)")).toEqual({ color: "#ff8000", alpha: 0.4 });
    expect(inkOf("#CD4F24").color).toBe("#cd4f24");
  });

  // Checked against what Chromium paints for the same texts.
  it.each([
    ["color(xyz-d65 0 0 0)", "#000000"],
    ["color(xyz-d65 0.9505 1 1.089)", "#ffffff"],
    ["color(xyz-d50 0.964296 1 0.825105)", "#ffffff"],
    ["color(srgb-linear 0.5 0.5 0.5)", "#bcbcbc"],
    ["color(display-p3 0 1 0)", "#00ff00"],
    ["lab(100 0 0)", "#ffffff"],
    ["lab(54.29 80.8 69.89)", "#ff0000"],
    ["lch(54.29 106.84 40.86)", "#ff0000"],
    ["color(display-p3 0.8 0.3 0.2)", "#dd4025"],
    ["color(xyz-d50 0.3 0.2 0.1)", "#c65660"],
  ])("reads %s", (css, hex) => {
    expect(inkOf(css)).toEqual({ color: hex, alpha: 1 });
  });

  it("says that nothing is nothing", () => {
    for (const css of ["", "none", "transparent"]) expect(inkOf(css).alpha).toBe(0);
  });
});

describe("inkAttributes", () => {
  it("keeps the opacity beside the colour, for programs that know no alpha", () => {
    expect(inkAttributes("fill", "rgb(255 0 0)")).toBe(' fill="#ff0000"');
    expect(inkAttributes("stroke", "rgb(255 0 0 / 0.5)", 0.5)).toBe(
      ' stroke="#ff0000" stroke-opacity="0.25"',
    );
    expect(inkAttributes("fill", "rgb(0 0 0 / 0)")).toBe(' fill="none"');
  });
});

describe("gradientFill", () => {
  const box = { x: 0, y: 0, width: 100, height: 50 };
  const collect = () => {
    const made: string[] = [];
    const define = (tag: string, attributes: string, inside: string) => {
      made.push(`<${tag} ${attributes}>${inside}</${tag}>`);
      return `g${made.length}`;
    };
    return { made, define };
  };

  it("draws a gradient from the top down as CSS does", () => {
    const { made, define } = collect();
    expect(
      gradientFill("linear-gradient(rgb(255, 0, 0), rgba(0, 0, 0, 0))", box, "auto", define),
    ).toBe(' fill="url(#g1)"');
    expect(made[0]).toContain('x1="50" y1="0" x2="50" y2="50"');
    // Faded out in its own colour and not by way of black.
    expect(made[0]).toContain('<stop offset="1" stop-color="#ff0000" stop-opacity="0"/>');
  });

  it("repeats stripes with hard edges", () => {
    const { made, define } = collect();
    gradientFill(
      "repeating-linear-gradient(135deg, rgb(0, 0, 0) 0px, rgb(0, 0, 0) 2px, rgba(0, 0, 0, 0) 2px, rgba(0, 0, 0, 0) 6px)",
      box,
      undefined,
      define,
    );
    expect(made[0]).toContain('spreadMethod="repeat"');
    expect(made[0]?.match(/offset="[^"]+"/g)).toEqual([
      'offset="0"',
      'offset="0.3333"',
      'offset="0.3333"',
      'offset="1"',
    ]);
  });

  it("makes tiles of a layer with a size", () => {
    const { made, define } = collect();
    const fill = gradientFill(
      "radial-gradient(rgb(0, 0, 0) 1px, rgba(0, 0, 0, 0) 1px)",
      box,
      "4px 4px",
      define,
    );
    expect(fill).toBe(' fill="url(#g2)"');
    expect(made[1]).toMatch(/^<pattern .*width="4" height="4"/);
  });

  it("knows a tint, and leaves out a photo", () => {
    const { define } = collect();
    expect(
      gradientFill("linear-gradient(rgb(1, 2, 3) 0px, rgb(1, 2, 3) 0px)", box, undefined, define),
    ).toBe(' fill="#010203"');
    expect(gradientFill('url("photo.jpg")', box, undefined, define)).toBeNull();
  });
});

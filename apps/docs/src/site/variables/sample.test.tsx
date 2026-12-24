import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { VariableRow } from "./rows.ts";
import { curveOf, Sample } from "./sample";

describe("the curve of an easing", () => {
  it("is drawn from a cubic-bezier() and from the steps of a linear()", () => {
    expect(curveOf("cubic-bezier(0.2, 0, 0, 1)")).toBe("M4 20C7.2 20 4 4 20 4");
    expect(curveOf("linear(0, 1.25, 1)")).toBe("M4 20L12 0L20 4");
  });

  it("is nothing for what has none of its own", () => {
    for (const value of ["linear", "ease-in", "cubic-bezier(0.2, 0)", "linear(1)", "var(--ease)"])
      expect(curveOf(value), value).toBeUndefined();
  });
});

describe("a sample", () => {
  const sample = (type: VariableRow[1], value: string) =>
    renderToStaticMarkup(<Sample row={["glowyx-one", type, "What it is.", value]} />);

  it("shows a gradient as a fill, by the variable itself", () => {
    expect(sample("gradient", "linear-gradient(red, blue)")).toContain(
      'data-type="gradient"><span style="background:var(--glowyx-one, linear-gradient(red, blue))"',
    );
  });

  it("is left out where there is nothing to see", () => {
    expect(sample("number", "1.5") + sample("keyword", "pointer")).toBe("");
  });
});

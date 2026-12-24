import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { AspectRatio, type AspectRatioProps } from "./aspect-ratio.js";

const box = () => screen.getByTestId("box");
const cssVar = (name: string) => box().style.getPropertyValue(`--glowyx-${name}`);
const show = (props: AspectRatioProps = {}) =>
  render(<AspectRatio data-testid="box" {...props} />).rerender;

describe("AspectRatio", () => {
  it("is 16 to 9 and has no role", () => {
    show();
    expect(box()).toHaveAttribute("data-slot", "aspect-ratio");
    expect(box()).toHaveClass("aspect-(--glowyx-ratio)", "overflow-clip", "bg-muted");
    expect(cssVar("ratio")).toBe("16 / 9");
    expect(box()).not.toHaveAttribute("role");
  });

  it.each([
    ["square", "1"],
    ["photo", "3 / 2"],
    ["portrait", "3 / 4"],
    ["wide", "21 / 9"],
    [1.85, "1.85"],
  ] as const)("takes %s", (ratio, css) => {
    show({ ratio });
    expect(cssVar("ratio")).toBe(css);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, "round" as never, null as never])(
    "falls back from %s",
    (ratio) => {
      show({ ratio });
      expect(cssVar("ratio")).toBe("16 / 9");
    },
  );

  it("changes at a width, and leaves out a broken one", () => {
    show({ ratio: { base: "square", md: "wide", lg: 0 } });
    expect(cssVar("ratio")).toBe("var(--glowyx-ratio-md, 1)");
    expect(cssVar("ratio-md")).toBe("var(--glowyx-at-md) 21 / 9");
    expect(cssVar("ratio-lg")).toBe("");
    expect(box().className).toContain("md:[--glowyx-at-md:");
  });

  it("is 16 to 9 below the first width that was given", () => {
    show({ ratio: { md: "square" }, respondTo: "container" });
    expect(cssVar("ratio")).toBe("var(--glowyx-ratio-md, 16 / 9)");
    expect(box().className).toContain("@min-[48rem]:");
  });

  it("fits a picture, and leaves it alone with none", () => {
    const rerender = show({ position: "top" });
    expect(box().className).toContain("object-cover");
    expect(cssVar("position")).toBe("top");
    rerender(<AspectRatio data-testid="box" fit="contain" />);
    expect(box().className).toContain("object-contain");
    expect(box().className).not.toContain("object-cover");
    rerender(<AspectRatio data-testid="box" fit="none" position="top" />);
    expect(box().className).not.toMatch(/object-|&>:is\(img/);
  });

  it("puts a least height in the cell, so that the box can still grow", () => {
    show({ minHeight: { base: 40, md: "20vh" } });
    expect(cssVar("min-height")).toBe(
      "var(--glowyx-min-height-md, calc(var(--spacing, 0.25rem) * 40))",
    );
    expect(box().className).not.toMatch(/(^|\s)min-h-/);
  });

  it("merges className last and keeps the caller's style", () => {
    show({ ratio: "square", className: "aspect-4/3 rounded-none", style: { color: "red" } });
    expect(box()).toHaveClass("aspect-4/3", "rounded-none");
    expect(box()).not.toHaveClass("aspect-(--glowyx-ratio)", "rounded-md");
    expect(box().style.color).toBe("red");
  });

  it("renders as another element", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <AspectRatio ref={ref} render={<a href="/lake" />}>
        <img src="data:," alt="A lake at dawn" />
      </AspectRatio>,
    );
    expect(ref.current).toBe(screen.getByRole("link", { name: "A lake at dawn" }));
    expect(ref.current).toHaveClass("focus-visible:ring-ring");
    await expectNoA11yViolations(container);
  });

  it("renders on a server", () => {
    expect(renderToString(<AspectRatio ratio={{ base: 1, lg: 2 }}>x</AspectRatio>)).toContain(
      "--glowyx-ratio-lg:var(--glowyx-at-lg) 2",
    );
  });
});

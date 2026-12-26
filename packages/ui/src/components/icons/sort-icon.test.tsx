import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SortIcon, type SortIconProps } from "./sort-icon.js";

const part = (name: string) => document.querySelector(`[data-slot=${name}]`);
const icon = () => part("sort-icon") as SVGSVGElement;

// The movements, the colours and the widths themselves: e2e/items/sort-icon.spec.ts.
describe("SortIcon", () => {
  it("follows the heading around it by CSS alone, and a direction goes before that", () => {
    const html = renderToString(<SortIcon />);
    expect(html).toContain("aria-sort=ascending");
    expect(html).toContain("aria-sort=descending");
    const { rerender } = render(<SortIcon direction="descending" />);
    expect(icon()).toHaveClass("[--glowyx-sort-icon-up:0]", "[--glowyx-sort-icon-down:1]");
    expect(icon().getAttribute("class")).not.toContain("aria-sort");
    rerender(<SortIcon direction="none" />);
    expect(icon()).toHaveClass("[--glowyx-sort-icon-up:0]", "[--glowyx-sort-icon-down:0]");
  });

  it("draws four kinds, and numbers in place of letters", () => {
    const drawn = (props: SortIconProps) =>
      renderToString(<SortIcon {...props} />)
        .match(/ d="[^"]+"/g)
        ?.join();
    const kinds = (["arrows", "chevrons", "bars", "letters"] as const).map((kind) =>
      drawn({ kind }),
    );
    expect(new Set([...kinds, drawn({ kind: "letters", numeric: true })]).size).toBe(5);
    expect(drawn({})).toBe(kinds[0]);
  });

  it("takes the same room for a number, for none and for one it can't draw", () => {
    const { rerender } = render(<SortIcon size="lg" order={2} direction="ascending" />);
    const room = () => [icon().getAttribute("width"), icon().getAttribute("viewBox")];
    const wide = room();
    expect(wide).toEqual(["1.9375rem", "0 0 31 24"]);
    expect(part("sort-icon-order")).toBeInTheDocument();
    for (const order of [null, 0, 10, 1.5]) {
      rerender(<SortIcon size="lg" order={order} direction="ascending" />);
      expect(room()).toEqual(wide);
      expect(part("sort-icon-order")).toBeNull();
    }
    rerender(<SortIcon size="lg" direction="ascending" />);
    expect(room()).toEqual(["1.5rem", "0 0 24 24"]);
  });

  it("passes props, a ref and classes to the svg, and is hidden without a label", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<SortIcon ref={ref} id="mine" className="text-primary" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("id", "mine");
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    expect(icon()).toHaveClass("text-primary");
    // The colour of its own gives way.
    expect(icon().getAttribute("class")).not.toContain("color-mix");
    rerender(<SortIcon label="Sorted upwards" />);
    expect(icon()).toHaveAccessibleName("Sorted upwards");
    rerender(<SortIcon aria-label="Sorted downwards" />);
    expect(icon()).toHaveAccessibleName("Sorted downwards");
    expect(icon()).not.toHaveAttribute("aria-hidden");
  });
});

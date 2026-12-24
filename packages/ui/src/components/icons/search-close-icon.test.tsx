import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SearchCloseIcon } from "./search-close-icon.js";

const part = (name = "") => document.querySelector(`[data-slot=search-close-icon${name}]`);

// The movement and right-to-left text: e2e/items/search-close-icon.spec.ts.
describe("SearchCloseIcon", () => {
  it("is drawn in either state by the server, and follows its button without `on`", () => {
    expect(renderToString(<SearchCloseIcon on />)).toContain("[--glowyx-icon-on:1]");
    expect(renderToString(<SearchCloseIcon on={false} />)).toContain("[--glowyx-icon-on:0]");
    expect(renderToString(<SearchCloseIcon />)).toContain("aria-expanded");
  });

  it("keeps its elements from state to state, so that CSS can turn it back in mid-flight", () => {
    const { rerender } = render(<SearchCloseIcon on={false} />);
    const before = Array.from(part()?.children ?? []);
    expect(before).toHaveLength(3);
    for (const on of [true, false, true]) rerender(<SearchCloseIcon on={on} />);
    expect(Array.from(part()?.children ?? [])).toEqual(before);
    expect(part()).toHaveClass("[--glowyx-icon-on:1]");
  });

  it("turns into a cross or an arrow, of which only the head changes sides", () => {
    const { rerender } = render(<SearchCloseIcon />);
    expect(part("-stroke")).toBeInTheDocument();
    expect(part("-head")).toBeNull();
    rerender(<SearchCloseIcon to="back" />);
    expect(part("-stroke")).toBeNull();
    expect(part("-head")).toHaveClass("rtl:-scale-x-100");
    for (const name of ["", "-glass", "-handle"]) {
      expect(part(name)?.getAttribute("class")).not.toContain("rtl:");
    }
  });

  it("is hidden without a label, and passes props, classes and a ref to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<SearchCloseIcon ref={ref} id="search" className="text-primary" />);
    expect(ref.current).toBe(part());
    expect(ref.current).toHaveAttribute("id", "search");
    expect(ref.current).toHaveClass("text-primary");
    expect(ref.current).toHaveAttribute("aria-hidden", "true");
    rerender(<SearchCloseIcon label="Search" />);
    expect(part()).toHaveAccessibleName("Search");
  });
});

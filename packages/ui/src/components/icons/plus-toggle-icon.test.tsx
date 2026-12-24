import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PlusToggleIcon } from "./plus-toggle-icon.js";

const icon = () => document.querySelector("[data-slot=plus-toggle-icon]") as SVGSVGElement;
const lines = () => icon().querySelectorAll("[data-slot=plus-toggle-icon-line]");

describe("PlusToggleIcon", () => {
  it("is drawn in its state by the server, whatever it turns into", () => {
    for (const to of ["minus", "cross", "check"] as const) {
      const html = renderToString(<PlusToggleIcon to={to} on />);
      expect(html, to).toContain('data-on=""');
      expect(html, to).toContain("[--glowyx-icon-on:1]");
    }
  });

  it("starts from the same two lines for all three", () => {
    const { rerender } = render(<PlusToggleIcon />);
    const drawn = () => Array.from(lines(), (line) => line.getAttribute("d"));
    const plus = drawn();
    expect(plus).toHaveLength(2);
    for (const to of ["cross", "check"] as const) {
      rerender(<PlusToggleIcon to={to} />);
      expect(drawn(), to).toEqual(plus);
    }
  });

  it("has shorter lines inside a frame, and the frame has no movement", () => {
    const { rerender } = render(<PlusToggleIcon />);
    const frame = () => icon().querySelector("[data-slot=plus-toggle-icon-frame]");
    expect(frame()).toBeNull();
    expect(icon()).toHaveClass("[--glowyx-plus-toggle-icon-half:7px]");
    for (const [framed, tag] of [
      ["circle", "circle"],
      ["square", "rect"],
    ] as const) {
      rerender(<PlusToggleIcon framed={framed} on />);
      expect(frame()?.tagName).toBe(tag);
      expect(frame()).not.toHaveAttribute("class");
      expect(icon()).toHaveClass("[--glowyx-plus-toggle-icon-half:5px]");
    }
  });

  it("passes props, a ref and classes to the svg, and is hidden without a label", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<PlusToggleIcon ref={ref} id="plus" className="text-primary" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("id", "plus");
    expect(icon()).toHaveClass("text-primary");
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    rerender(<PlusToggleIcon label="On the list" />);
    expect(screen.getByRole("img", { name: "On the list" })).toBe(icon());
  });
});

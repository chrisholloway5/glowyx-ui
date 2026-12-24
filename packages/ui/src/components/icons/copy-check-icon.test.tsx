import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CopyCheckIcon } from "./copy-check-icon.js";

const icon = () => document.querySelector("[data-slot=copy-check-icon]") as SVGSVGElement;

describe("CopyCheckIcon", () => {
  it("draws the state it is given on the server, both drawings in one svg", () => {
    for (const shape of ["sheets", "link", "clipboard"] as const) {
      const html = renderToString(<CopyCheckIcon on shape={shape} />);
      expect(html).toContain('data-on=""');
      expect(html).toContain("[--glowyx-icon-on:1]");
      expect(html.match(/<svg/g)).toHaveLength(1);
      expect(html).toContain("copy-check-icon-drawing");
      expect(html).toContain("copy-check-icon-tick");
    }
  });

  it("switches with `on` and keeps its elements, so that CSS can move them", () => {
    const { rerender } = render(<CopyCheckIcon on={false} />);
    const tick = document.querySelector("[data-slot=copy-check-icon-tick]");
    expect(icon()).toHaveAttribute("data-off");
    rerender(<CopyCheckIcon on />);
    expect(icon()).toHaveAttribute("data-on");
    expect(icon()).not.toHaveAttribute("data-off");
    expect(document.querySelector("[data-slot=copy-check-icon-tick]")).toBe(tick);
  });

  it("keeps the board of the clipboard out of what gives way", () => {
    render(<CopyCheckIcon shape="clipboard" />);
    expect(icon().querySelectorAll(":scope > path, :scope > rect")).toHaveLength(3);
  });

  it("passes props, a ref and classes to the svg, and has no name of its own", () => {
    const ref = createRef<SVGSVGElement>();
    render(<CopyCheckIcon ref={ref} id="copy" className="text-success" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("id", "copy");
    expect(icon()).toHaveClass("text-success");
    expect(icon()).toHaveAttribute("aria-hidden", "true");
  });

  it("takes no children: the drawing is its own", () => {
    // @ts-expect-error the drawing is the icon's own.
    render(<CopyCheckIcon>x</CopyCheckIcon>);
    expect(icon().textContent).toBe("");
  });
});

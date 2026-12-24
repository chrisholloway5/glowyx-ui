import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createIcon } from "./create-icon.js";

const Line = createIcon("LineIcon", { stroke: { d: "M3 12h18", width: 1.5 } });
const Tone = createIcon("ToneIcon", {
  tone: { d: "M3 3h18v18H3Z", opacity: 0.25 },
  stroke: { d: "M3 12h18", width: 1.5 },
  fill: "M6 6h3v3H6Z",
  mirror: true,
});
const svgOf = (container: HTMLElement) => container.querySelector("svg") as SVGSVGElement;

describe("createIcon", () => {
  it("is as large as the text, or as large as it is told", () => {
    const { container, rerender } = render(<Line />);
    expect(svgOf(container).getAttribute("width")).toBe("1em");
    rerender(<Line size={20} />);
    expect(svgOf(container).getAttribute("height")).toBe("20");
    rerender(<Line size="2rem" />);
    expect(svgOf(container).getAttribute("width")).toBe("2rem");
  });

  it("is skipped by screen readers until it has something to say", () => {
    const { container, rerender } = render(<Line />);
    expect(svgOf(container).getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByRole("img")).toBeNull();
    rerender(<Line title="Remove" />);
    expect(screen.getByRole("img", { name: "Remove" }).hasAttribute("aria-hidden")).toBe(false);
    rerender(<Line aria-label="Close" />);
    expect(screen.getByRole("img", { name: "Close" })).toBe(svgOf(container));
  });

  it("passes on everything an svg takes, and its ref", () => {
    const ref = createRef<SVGSVGElement>();
    const { container } = render(<Line ref={ref} className="size-6" id="line" />);
    expect(ref.current).toBe(svgOf(container));
    expect(ref.current?.id).toBe("line");
    expect(ref.current?.getAttribute("class")).toBe("size-6");
  });

  it("turns round with the reading direction only where the drawing says so", () => {
    const { container, rerender } = render(<Tone className="size-6" />);
    expect(svgOf(container).getAttribute("class")).toBe("rtl:-scale-x-100 size-6");
    rerender(<Line />);
    expect(svgOf(container).hasAttribute("class")).toBe(false);
  });

  it("renders on a server, the tone at the back with an opacity that CSS can change", () => {
    const html = renderToStaticMarkup(<Tone />);
    expect(html).toContain('style="opacity:var(--glowyx-icon-tone, 0.25)"');
    expect(html.indexOf("M3 3h18")).toBeLessThan(html.indexOf("M3 12h18"));
    expect(html.indexOf("M3 12h18")).toBeLessThan(html.indexOf("M6 6h3"));
  });
});

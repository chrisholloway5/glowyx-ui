import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Illustration, type IllustrationProps } from "./illustration.js";

const picture = () => document.querySelector("[data-slot=illustration]") as SVGSVGElement;

function Sheet(props: Omit<IllustrationProps, "children">) {
  return (
    <Illustration {...props}>
      <rect x="50" y="30" width="100" height="90" fill="var(--glowyx-art-surface)" />
      <path data-detail="" d="M20 20h4" />
    </Illustration>
  );
}

describe("Illustration", () => {
  it("is hidden without a label, and an image with one", () => {
    const { rerender } = render(<Sheet />);
    expect(picture()).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).toBeNull();
    rerender(<Sheet label="An empty sheet" />);
    expect(screen.getByRole("img", { name: "An empty sheet" })).toBe(picture());
    expect(picture()).not.toHaveAttribute("aria-hidden");
  });

  it("draws its shapes on a grid of 200 by 150, in lines without a fill", () => {
    render(<Sheet />);
    expect(picture()).toHaveAttribute("viewBox", "0 0 200 150");
    expect(picture()).toHaveAttribute("fill", "none");
    expect(picture()).toHaveAttribute("stroke", "var(--glowyx-art-line)");
    expect(picture().querySelectorAll("rect, path")).toHaveLength(2);
  });

  it("sets its five colours in each tone, all of them from the theme", () => {
    for (const tone of ["primary", "neutral", "warm"] as const) {
      const { unmount } = render(<Sheet tone={tone} />);
      const names = [...picture().classList].filter((name) => name.startsWith("[--glowyx-art-"));
      const set = names.map((name) => name.slice(14, name.indexOf(":"))).sort();
      expect(set, tone).toEqual(["accent", "glow", "line", "soft", "surface"]);
      // A colour written out stands only behind a variable, as its fallback.
      for (const name of names) expect(name).not.toMatch(/(?<!var\(--glow-\d,)oklch|#|rgb/);
      expect(picture()).toHaveAttribute("data-tone", tone);
      unmount();
    }
  });

  it("leaves the details out of a small picture only", () => {
    const hides = "[&_[data-detail]]:hidden";
    const wide = (steps: number) => `w-(--glowyx-illustration-width,--spacing(${steps}))`;
    const { rerender } = render(<Sheet size="sm" />);
    expect(picture()).toHaveClass(wide(24), "max-w-full", hides);
    rerender(<Sheet />);
    expect(picture()).toHaveClass(wide(40), "max-w-full");
    expect(picture()).not.toHaveClass(hides);
    rerender(<Sheet size="lg" />);
    expect(picture()).toHaveClass(wide(60));
  });

  it("moves only when asked to, and is whole on the server either way", () => {
    expect(renderToString(<Sheet />)).not.toContain("@keyframes");
    const html = renderToString(<Sheet animated />);
    expect(html).toContain('data-animated=""');
    expect(html).toContain("@media (prefers-reduced-motion: no-preference)");
    expect(html).toContain("<rect");
    // React doesn't hoist a style out of an svg, so what is for that would only be stray attributes.
    expect(html).toContain("<style>");
    expect(html).not.toMatch(/style="[^"]*(opacity|visibility)/);
  });

  it("passes a ref, props and classes to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    render(<Illustration ref={ref} id="art" className="w-32" />);
    expect(ref.current).toBe(picture());
    expect(picture()).toHaveAttribute("id", "art");
    expect(picture()).toHaveClass("w-32");
    expect(picture()).not.toHaveClass("w-40");
  });

  it("has no axe violations", async () => {
    render(<Sheet label="An empty sheet" />);
    await expectNoA11yViolations(document.body);
  });
});

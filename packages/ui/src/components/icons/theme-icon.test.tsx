import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ThemeIcon } from "./theme-icon.js";

const icon = () => document.querySelector("[data-slot=theme-icon]") as SVGSVGElement;

// That it follows the page's theme, and what it then draws: e2e/items/theme-icon.spec.ts.
describe("ThemeIcon", () => {
  it("reads the theme in CSS when none is given, and names no state", () => {
    const html = renderToString(<ThemeIcon />);
    expect(html).toContain("[--glowyx-icon-on:var(--glow-dark,0)]");
    // Neither the button around it nor a fixed state decides.
    expect(html).not.toContain("aria-pressed");
    expect(html).not.toContain("[--glowyx-icon-on:0]");
    expect(html).not.toContain("data-off");
    expect(html).not.toContain("theme-icon-system");
  });

  it("shows the theme it is given, whatever is around it", () => {
    const { rerender } = render(<ThemeIcon theme="dark" />);
    expect(icon()).toHaveClass("[--glowyx-icon-on:1]");
    expect(icon()).toHaveAttribute("data-on");
    expect(icon().getAttribute("class")).not.toContain("--glow-dark");
    rerender(<ThemeIcon theme="light" />);
    expect(icon()).toHaveClass("[--glowyx-icon-on:0]");
    expect(icon()).toHaveAttribute("data-off");
  });

  it("shows what comes next", () => {
    const { rerender } = render(<ThemeIcon theme="dark" shows="next" />);
    expect(icon()).toHaveAttribute("data-off");
    rerender(<ThemeIcon theme="light" shows="next" />);
    expect(icon()).toHaveAttribute("data-on");
    rerender(<ThemeIcon shows="next" />);
    expect(icon()).toHaveClass("[--glowyx-icon-on:calc(1_-_var(--glow-dark,0))]");
  });

  it("draws the screen for system, in place of the sun, and keeps its elements", () => {
    const part = (name: string) => document.querySelector(`[data-slot=theme-icon-${name}]`);
    const { rerender } = render(<ThemeIcon theme="light" />);
    const [sky, screenOf] = [part("sky"), part("system")];
    expect(screenOf).toHaveClass("opacity-0");
    rerender(<ThemeIcon theme="system" shows="next" />);
    expect(part("system")).toBe(screenOf);
    expect(screenOf).not.toHaveClass("opacity-0");
    expect(sky).toHaveClass("opacity-0");
    expect(icon()).not.toHaveAttribute("data-on");
    expect(icon()).not.toHaveAttribute("data-off");
  });

  // Ids would have to differ, and a mask in a closed menu takes the drawing from every other icon.
  it("has no ids, so that any number of them stand on one page", () => {
    expect(renderToString(<ThemeIcon theme="system" />)).not.toMatch(/ id=|url\(#/);
  });

  it("is hidden, or an image with a label, and passes props, a ref and classes on", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<ThemeIcon ref={ref} id="theme" className="text-warning" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    expect(icon()).toHaveAttribute("id", "theme");
    expect(icon()).toHaveClass("text-warning");
    rerender(<ThemeIcon theme="dark" label="Dark theme" size="lg" weight="bold" />);
    expect(screen.getByRole("img", { name: "Dark theme" })).toBe(icon());
    expect(icon()).toHaveAttribute("width", "1.5rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
  });
});

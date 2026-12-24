import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  DensityToggleIcon,
  FullscreenToggleIcon,
  SidebarToggleIcon,
  ViewToggleIcon,
  WrapToggleIcon,
} from "./layout-toggle-icons.js";

const icons = [
  ["sidebar", SidebarToggleIcon],
  ["fullscreen", FullscreenToggleIcon],
  ["view", ViewToggleIcon],
  ["density", DensityToggleIcon],
  ["wrap", WrapToggleIcon],
] as const;

const slots = (name: string) => document.querySelectorAll(`[data-slot="${name}"]`);
const mirrored = (name: string) => slots(name)[0]?.classList.contains("rtl:-scale-x-100");

// The movements themselves: e2e/items/layout-toggle-icons.spec.ts.
describe.each(icons)("the %s", (name, Icon) => {
  it("is drawn in either state by the server, and follows its button without `on`", () => {
    expect(renderToString(<Icon on />)).toContain("[--glowyx-icon-on:1]");
    expect(renderToString(<Icon on={false} />)).toContain("[--glowyx-icon-on:0]");
    expect(renderToString(<Icon />)).toContain("aria-expanded");
  });

  it("passes props, a ref and classes to the svg, and is hidden without a label", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<Icon ref={ref} id="mine" className="text-primary" />);
    expect(ref.current).toBe(slots(`${name}-toggle-icon`)[0]);
    expect(ref.current).toHaveAttribute("id", "mine");
    expect(ref.current).toHaveClass("text-primary");
    expect(ref.current).toHaveAttribute("aria-hidden", "true");
    rerender(<Icon ref={ref} label="Layout" size="lg" weight="bold" />);
    expect(ref.current).toHaveAccessibleName("Layout");
    expect(ref.current).toHaveAttribute("width", "1.5rem");
    expect(ref.current).toHaveAttribute("stroke-width", "2.5");
  });
});

describe("the reading direction", () => {
  it("turns round what has a start and an end, and nothing else", () => {
    const { rerender } = render(<SidebarToggleIcon />);
    expect(mirrored("sidebar-toggle-icon")).toBe(true);
    rerender(<SidebarToggleIcon side="end" />);
    expect(mirrored("sidebar-toggle-icon")).toBe(true);
    rerender(<SidebarToggleIcon side="bottom" />);
    expect(mirrored("sidebar-toggle-icon")).toBe(false);
    render(<WrapToggleIcon />);
    expect(mirrored("wrap-toggle-icon")).toBe(true);
    render(<FullscreenToggleIcon />);
    expect(mirrored("fullscreen-toggle-icon")).toBe(false);
  });
});

describe("FullscreenToggleIcon", () => {
  it("is four corners or two arrows", () => {
    const { rerender } = render(<FullscreenToggleIcon />);
    expect(slots("fullscreen-toggle-icon-corner")).toHaveLength(4);
    expect(slots("fullscreen-toggle-icon-head")).toHaveLength(0);
    rerender(<FullscreenToggleIcon kind="arrows" />);
    expect(slots("fullscreen-toggle-icon-corner")).toHaveLength(0);
    expect(slots("fullscreen-toggle-icon-head")).toHaveLength(2);
  });
});

import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import {
  BookmarkToggleIcon,
  HeartToggleIcon,
  PinToggleIcon,
  StarToggleIcon,
  ThumbToggleIcon,
} from "./favorite-icons.js";

const icons = [
  ["heart", HeartToggleIcon],
  ["star", StarToggleIcon],
  ["bookmark", BookmarkToggleIcon],
  ["thumb", ThumbToggleIcon],
  ["pin", PinToggleIcon],
] as const;

const part = (name: string) => document.querySelector(`[data-slot$="-toggle-icon${name}"]`);

describe.each(icons)("the %s", (name, Icon) => {
  it("has its outline in both states, over the shape that fills", () => {
    const { rerender } = render(<Icon on={false} />);
    const outline = part("-outline")?.getAttribute("d");
    expect(outline).toContain(part("-fill")?.getAttribute("d"));
    expect(part("-outline")).not.toHaveAttribute("class");
    rerender(<Icon on />);
    expect(part("-outline")).toHaveAttribute("d", outline);
  });

  it("fills with its colour, or with a fifth of it", () => {
    const { rerender } = render(<Icon on />);
    expect(part("-fill")).toHaveAttribute("fill", "currentColor");
    expect(part("-fill")).not.toHaveAttribute("fill-opacity");
    rerender(<Icon on fill="soft" />);
    expect(part("-fill")).toHaveAttribute("fill-opacity", "0.2");
    // The prop has the name of an attribute, which would fill the whole drawing.
    expect(part("")).toHaveAttribute("fill", "none");
  });

  it("passes props, a ref and classes to the svg, and is hidden without a label", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<Icon ref={ref} id="mine" className="text-primary" />);
    expect(ref.current).toBe(part(""));
    expect(ref.current).toHaveAttribute("data-slot", `${name}-toggle-icon`);
    expect(ref.current).toHaveAttribute("id", "mine");
    expect(ref.current).toHaveClass("text-primary");
    expect(ref.current).toHaveAttribute("aria-hidden", "true");
    rerender(<Icon label="Chosen" />);
    expect(screen.getByRole("img", { name: "Chosen" })).toBe(part(""));
  });
});

describe("ThumbToggleIcon", () => {
  it("is turned over to point down, not round", () => {
    const { container, rerender } = render(<ThumbToggleIcon />);
    expect(container.querySelector("g[transform]")).toBeNull();
    rerender(<ThumbToggleIcon direction="down" />);
    expect(container.querySelector("g[transform]")).toHaveAttribute(
      "transform",
      "matrix(1 0 0 -1 0 24)",
    );
  });
});

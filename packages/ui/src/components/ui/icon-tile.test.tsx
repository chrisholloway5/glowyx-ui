import { render, screen } from "@testing-library/react";
import { Star } from "lucide-react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { IconTile } from "./icon-tile.js";

const variants = ["soft", "solid", "outline", "glow"] as const;
const tones = ["default", "brand", "info", "success", "warning", "error"] as const;
const tile = () => document.querySelector("[data-slot=icon-tile]") as HTMLElement;

// Its colours, sizes and place beside text are measured in a browser: e2e/items/icon-tile.spec.ts.
describe("IconTile", () => {
  it("is passed over by screen readers, and an image with a label", () => {
    const { rerender } = render(
      <IconTile>
        <Star />
      </IconTile>,
    );
    expect(tile()).toHaveAttribute("aria-hidden", "true");
    expect(tile()).not.toHaveAttribute("role");
    rerender(
      <IconTile label="Favourite">
        <Star />
      </IconTile>,
    );
    expect(screen.getByRole("img", { name: "Favourite" })).toBe(tile());
    expect(tile()).not.toHaveAttribute("aria-hidden");
  });

  it("draws each tone in each variant differently, and a line round all of them", () => {
    const looks = new Set<string>();
    for (const variant of variants) {
      for (const tone of tones) {
        const html = renderToStaticMarkup(<IconTile variant={variant} tone={tone} />);
        expect(html).toMatch(/[" ]border /);
        looks.add(/class="([^"]*)"/.exec(html)?.[1] ?? "");
      }
    }
    expect(looks.size).toBe(variants.length * tones.length);
  });

  it("says what it is in data attributes, soft and in the brand's colour to begin with", () => {
    render(<IconTile />);
    expect(tile()).toHaveAttribute("data-variant", "soft");
    expect(tile()).toHaveAttribute("data-tone", "brand");
    expect(tile()).toHaveAttribute("data-size", "md");
  });

  it("renders as another element, with the caller's classes last, a ref and any attribute", () => {
    const ref = createRef<HTMLElement>();
    render(
      <IconTile ref={ref} render={<div />} className="size-20 rounded-none" id="tile">
        AB
      </IconTile>,
    );
    expect(ref.current).toBe(tile());
    expect(tile().tagName).toBe("DIV");
    expect(tile()).toHaveAttribute("id", "tile");
    expect(tile()).toHaveClass("size-20", "rounded-none");
    expect(tile()).not.toHaveClass("size-10");
    expect(tile()).toHaveTextContent("AB");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <div>
        <IconTile label="Favourite">
          <Star />
        </IconTile>
        <button type="button">
          <IconTile>AB</IconTile>
          Anna Berg
        </button>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

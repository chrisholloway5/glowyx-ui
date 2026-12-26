import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { recordAnimate, setReducedMotion } from "../../../test/observers.js";
import { Button } from "../ui/button.js";
import * as arrows from "./animated-arrows.js";

const { AnimatedArrowRightIcon, AnimatedArrowUpIcon } = arrows;
const all = Object.entries(arrows);
const icon = () => document.querySelector("svg") as SVGSVGElement;

/** Those that point along the text. */
const along = [
  "AnimatedArrowRightIcon",
  "AnimatedArrowLeftIcon",
  "AnimatedArrowUpRightIcon",
  "AnimatedExternalLinkIcon",
  "AnimatedCornerDownLeftIcon",
  "AnimatedChevronRightIcon",
  "AnimatedArrowLeftRightIcon",
];

describe("animated arrows", () => {
  it("are twelve, each with its own name and its own resting drawing on the server", () => {
    expect(all).toHaveLength(12);
    const drawings = new Set<string>();
    for (const [name, Icon] of all) {
      expect(Icon.displayName).toBe(name);
      const html = renderToString(<Icon />);
      expect(html, name).toContain('aria-hidden="true"');
      expect(html, name).not.toMatch(/dasharray|opacity/);
      drawings.add(html.replace(/ class="[^"]*"/, ""));
    }
    expect(drawings.size).toBe(12);
  });

  it("move, and end where they began", () => {
    for (const [name, Icon] of all) {
      const made = recordAnimate();
      const { unmount } = render(<Icon playKey={0} />);
      fireEvent.pointerEnter(icon());
      expect(made.length, name).toBeGreaterThan(0);
      for (const { keyframes, options } of made) {
        const { easing: _, offset: __, ...first } = (keyframes as Keyframe[]).at(0) ?? {};
        const { easing: ___, offset: ____, ...last } = (keyframes as Keyframe[]).at(-1) ?? {};
        expect(last, name).toEqual(first);
        expect((options as KeyframeAnimationOptions).duration, name).toBeLessThanOrEqual(500);
      }
      unmount();
    }
  });

  it("begin a stretching shaft where the drawing has it", () => {
    const made = recordAnimate();
    render(<AnimatedArrowRightIcon />);
    fireEvent.pointerEnter(icon());
    const [shaft] = made;
    expect(shaft?.target.getAttribute("transform")).toBe("translate(5 12) rotate(0)");
    const [rest] = (shaft?.keyframes ?? []) as Keyframe[];
    expect(rest?.transform).toBe("translate(5px, 12px) rotate(0deg) scale(1, 1)");
  });

  it("turn round in right-to-left text when they point along it", () => {
    for (const [name, Icon] of all) {
      const { rerender, unmount } = render(<Icon />);
      expect(icon().classList.contains("rtl:-scale-x-100"), name).toBe(along.includes(name));
      rerender(<Icon mirror={false} />);
      expect(icon(), name).not.toHaveClass("rtl:-scale-x-100");
      unmount();
    }
  });

  it("play when their button is hovered, and stand still with reduced motion", () => {
    const made = recordAnimate();
    const button = (
      <Button>
        Go on <AnimatedArrowRightIcon />
      </Button>
    );
    const { unmount } = render(button);
    fireEvent.pointerEnter(screen.getByRole("button", { name: "Go on" }));
    expect(made).toHaveLength(2);
    unmount();
    setReducedMotion(true);
    render(button);
    fireEvent.pointerEnter(screen.getByRole("button", { name: "Go on" }));
    expect(made).toHaveLength(2);
  });

  it("take a size, a weight, a label, attributes and a ref", async () => {
    const ref = createRef<SVGSVGElement>();
    const { container } = render(
      <AnimatedArrowUpIcon
        ref={ref}
        size={32}
        weight="bold"
        label="Rising"
        className="x"
        id="up"
      />,
    );
    expect(screen.getByRole("img", { name: "Rising" })).toBe(ref.current);
    expect(icon()).toHaveAttribute("width", "2rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAttribute("id", "up");
    expect(icon()).toHaveClass("x");
    await expectNoA11yViolations(container);
  });
});

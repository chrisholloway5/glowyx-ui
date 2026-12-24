import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { recordAnimate } from "../../../test/observers.js";
import { swing } from "../../lib/icon-parts.js";
import { Button } from "../ui/button.js";
import { AnimatedIcon, AnimatedIconDefaults, type IconPart } from "./animated-icon.js";

const bell: readonly IconPart[] = [
  {
    shape: "path",
    attrs: { d: "M5 17h14l-2-3V9A5 5 0 0 0 7 9v5z" },
    fill: true,
    motion: swing(14, 700, [12, 3]),
  },
  { shape: "line", attrs: { x1: 10, y1: 21, x2: 14, y2: 21 }, motion: swing(20, 700, [12, 3]) },
];

const icon = () => document.querySelector("[data-slot=animated-icon]") as SVGSVGElement;
const part = (index: number) => icon().querySelector(`[data-part="${index}"]`);

describe("AnimatedIcon", () => {
  it("draws the resting icon on the server", () => {
    const html = renderToString(<AnimatedIcon parts={bell} />);
    expect(html).toContain('d="M5 17h14l-2-3V9A5 5 0 0 0 7 9v5z"');
    expect(html).toContain('<line data-part="1"');
    expect(html).toContain('width="1.25rem"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toMatch(/dasharray|rotate/);
  });

  it("takes a named size or a number, and its lines a weight", () => {
    const { rerender } = render(<AnimatedIcon parts={bell} size="lg" weight="bold" />);
    expect(icon()).toHaveAttribute("height", "1.5rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    rerender(<AnimatedIcon parts={bell} size={48} />);
    expect(icon()).toHaveAttribute("width", "3rem");
    expect(icon()).toHaveAttribute("stroke-width", "2");
  });

  it("leaves its size to a Button, unless it is asked for on the icon", () => {
    // A Button sizes each svg whose classes don't have "size-" in them.
    const { rerender } = render(
      <AnimatedIconDefaults size="lg">
        <AnimatedIcon parts={bell} />
      </AnimatedIconDefaults>,
    );
    expect(icon().getAttribute("class")).not.toContain("size-");
    rerender(<AnimatedIcon parts={bell} size="lg" />);
    expect(icon().getAttribute("class")).toContain("size-");
  });

  it("tints only the closed shapes in duotone", () => {
    const { rerender } = render(<AnimatedIcon parts={bell} look="duotone" />);
    expect(part(0)).toHaveAttribute("fill", "currentColor");
    expect(part(0)).toHaveAttribute("fill-opacity", "0.18");
    expect(part(1)).not.toHaveAttribute("fill");
    rerender(<AnimatedIcon parts={bell} />);
    expect(part(0)).not.toHaveAttribute("fill");
  });

  it("gives a ref to the svg, and still plays when its button is hovered", () => {
    const made = recordAnimate();
    const ref = createRef<SVGSVGElement>();
    render(
      <Button>
        <AnimatedIcon ref={ref} parts={bell} className="text-info" id="bell" />
        Alerts
      </Button>,
    );
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveClass("text-info");
    expect(icon()).toHaveAttribute("id", "bell");
    fireEvent.pointerEnter(screen.getByRole("button", { name: "Alerts" }));
    expect(made.map(({ target }) => target)).toEqual([part(0), part(1)]);
  });

  it("follows AnimatedIconDefaults, the nearest one first, and a prop before both", () => {
    const made = recordAnimate();
    render(
      <AnimatedIconDefaults weight="light" size="sm" look="duotone" trigger="none">
        <AnimatedIconDefaults weight="bold" speed={2}>
          <AnimatedIcon parts={bell} />
          <AnimatedIcon parts={bell} weight="regular" size="lg" look="line" trigger="hover" />
        </AnimatedIconDefaults>
      </AnimatedIconDefaults>,
    );
    const [first, second] = document.querySelectorAll("[data-slot=animated-icon]");
    expect(first).toHaveAttribute("stroke-width", "2.5");
    expect(first).toHaveAttribute("width", "1rem");
    expect(first?.querySelector("[fill-opacity]")).not.toBeNull();
    expect(second).toHaveAttribute("stroke-width", "2");
    expect(second).toHaveAttribute("width", "1.5rem");
    expect(second?.querySelector("[fill-opacity]")).toBeNull();
    fireEvent.pointerEnter(first as Element);
    expect(made).toHaveLength(0);
    fireEvent.pointerEnter(second as Element);
    expect(made[0]?.options).toMatchObject({ duration: 350 });
  });

  it("turns round from right to left only when asked", () => {
    const { rerender } = render(<AnimatedIcon parts={bell} mirror />);
    expect(icon()).toHaveClass("rtl:-scale-x-100");
    rerender(<AnimatedIcon parts={bell} />);
    expect(icon()).not.toHaveClass("rtl:-scale-x-100");
  });

  it("is an image with a label", async () => {
    const { container } = render(<AnimatedIcon parts={bell} label="Muted" />);
    expect(screen.getByRole("img", { name: "Muted" })).toBe(icon());
    expect(icon()).not.toHaveAttribute("aria-hidden");
    await expectNoA11yViolations(container);
  });

  it("is an image with an aria-label too", () => {
    render(<AnimatedIcon parts={bell} aria-label="Muted" />);
    expect(screen.getByRole("img", { name: "Muted" })).toBe(icon());
    expect(icon()).not.toHaveAttribute("aria-hidden");
  });

  it("puts the origin of a movement round a part that has a transform of its own", () => {
    const attrs = { x: 5, y: 5, width: 14, height: 14, transform: "rotate(45 12 12)" };
    render(
      <AnimatedIcon
        parts={[
          { shape: "rect", attrs, motion: swing(20, 700, [12, 3]) },
          { shape: "rect", attrs: { ...attrs, transform: "translate(1 1)" } },
        ]}
      />,
    );
    expect(part(0)?.tagName).toBe("g");
    expect(part(0)).toHaveStyle({ transformOrigin: "12px 3px" });
    expect(part(0)?.firstElementChild).toHaveAttribute("transform", "rotate(45 12 12)");
    expect(part(0)?.firstElementChild).not.toHaveAttribute("style");
    expect(part(1)?.tagName).toBe("rect");
  });

  it("draws an empty svg of the right size without parts, and takes no children", () => {
    // @ts-expect-error the drawing is in `parts`.
    render(<AnimatedIcon parts={[]}>x</AnimatedIcon>);
    expect(icon()).toBeEmptyDOMElement();
    expect(icon()).toHaveAttribute("width", "1.25rem");
  });
});

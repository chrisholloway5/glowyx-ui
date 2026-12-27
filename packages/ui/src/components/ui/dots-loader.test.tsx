import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { wordsOf } from "../../../test/words-of.js";
import { DotsLoader } from "./dots-loader.js";

const root = () => document.querySelector("[data-slot=dots-loader]") as HTMLElement;
const dots = () => [...document.querySelectorAll<HTMLElement>("[data-slot=dots-loader-dot]")];

describe("DotsLoader", () => {
  it("is a status region with three dots, one after another", () => {
    render(<DotsLoader />);
    expect(wordsOf(screen.getByRole("status"))).toBe("Loading");
    expect(root()).toHaveAttribute("data-variant", "fade");
    expect(dots().map((dot) => dot.style.animationDelay)).toEqual(["-0.6s", "-0.4s", "-0.2s"]);
  });

  it("brings a count outside 3 to 5 back into it", () => {
    const { rerender } = render(<DotsLoader count={5} />);
    expect(dots()).toHaveLength(5);
    for (const [count, drawn] of [
      [20, 5],
      [1, 3],
      [Number.NaN, 3],
    ] as const) {
      // @ts-expect-error only 3, 4 and 5 are asked for in TypeScript.
      rerender(<DotsLoader count={count} />);
      expect(dots(), String(count)).toHaveLength(drawn);
    }
  });

  it("moves in every variant only where motion is welcome", () => {
    const { rerender } = render(<DotsLoader />);
    for (const variant of ["fade", "bounce", "scale", "slide"] as const) {
      rerender(<DotsLoader variant={variant} />);
      for (const dot of dots()) {
        expect(dot.className, variant).toMatch(/motion-safe:\[animation:/);
        expect(dot.className, variant).not.toMatch(/(^| )\[animation:/);
      }
    }
  });

  it("has one dot more in slide, which nobody sees at rest", () => {
    render(<DotsLoader variant="slide" count={4} />);
    expect(dots()).toHaveLength(5);
    expect(dots()[4]).toHaveClass("[transform:scale(0)]");
  });

  it("leaves the telling to the word when it is inline, unless asked", () => {
    const { rerender } = render(
      <p>
        Saving
        <DotsLoader inline />
      </p>,
    );
    expect(screen.queryByRole("status")).toBeNull();
    expect(root()).toHaveClass("inline", "h-auto");
    expect(root()).not.toHaveClass("h-6");
    rerender(
      <p>
        Saving
        <DotsLoader inline decorative={false} label="Saving the file" />
      </p>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Saving the file");
  });

  it("passes props, classes and a ref to the root", () => {
    const ref = createRef<HTMLElement>();
    render(<DotsLoader ref={ref} id="wait" className="text-primary" size="lg" delay={300} />);
    expect(ref.current).toBe(root());
    expect(root()).toHaveAttribute("id", "wait");
    expect(root()).toHaveAttribute("data-size", "lg");
    expect(root()).toHaveClass("text-primary", "h-10");
  });

  it("renders on a server with its keyframes", () => {
    const html = renderToString(<DotsLoader variant="bounce" />);
    expect(html).toContain("@keyframes glowyx-dots-loader-bounce");
    expect(html).not.toMatch(/<style[^>]*>[^<]*(&|"|')/);
  });

  it("has no axe violations", async () => {
    render(
      <p>
        <DotsLoader />
        Sending
        <DotsLoader inline />
      </p>,
    );
    await expectNoA11yViolations(document.body);
  });
});

import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { wordsOf } from "../../../test/words-of.js";
import { PulseLoader } from "./pulse-loader.js";

const root = () => document.querySelector("[data-slot=pulse-loader]") as HTMLElement;
const rings = () => [...document.querySelectorAll<HTMLElement>("[data-slot=pulse-loader-ring]")];
const content = () => document.querySelector<HTMLElement>("[data-slot=pulse-loader-content]");

describe("PulseLoader", () => {
  it("is a status region with two rings, half a round apart", () => {
    render(<PulseLoader label="Looking for devices" />);
    expect(wordsOf(screen.getByRole("status"))).toBe("Looking for devices");
    expect(root()).toHaveAttribute("data-size", "lg");
    expect(root()).toHaveClass("h-10", "aspect-square");
    expect(rings().map((ring) => ring.style.animationDelay)).toEqual(["-1s", "-2s"]);
  });

  it("never lets two rings follow each other within 0.8 seconds", () => {
    const { rerender } = render(<PulseLoader />);
    for (const count of [1, 2, 3] as const) {
      rerender(<PulseLoader rings={count} />);
      expect(rings()).toHaveLength(count);
      const round = Number.parseFloat(rings()[0]?.style.animationDuration ?? "");
      expect(round / count).toBeGreaterThanOrEqual(0.8 - 1e-9);
    }
    // @ts-expect-error only 1, 2 and 3 are asked for in TypeScript.
    rerender(<PulseLoader rings={50} />);
    expect(rings()).toHaveLength(3);
  });

  it("stands as rings round each other, the outer ones fainter, where nothing moves", () => {
    render(<PulseLoader rings={3} />);
    const strengths = rings().map((ring) => Number(ring.style.opacity));
    expect(strengths).toEqual([...strengths].sort((a, b) => b - a));
    expect(new Set(rings().map((ring) => ring.style.transform)).size).toBe(3);
    for (const ring of rings()) expect(ring.className).toMatch(/motion-safe:\[animation:/);
  });

  it("puts an icon or a picture in the middle, unmoved, in place of the point", () => {
    const { rerender } = render(<PulseLoader />);
    const point = () => document.querySelector("[data-slot=pulse-loader-point]");
    expect(point()).not.toBeNull();
    for (const variant of ["ripple", "breathe", "radar", "orbit"] as const) {
      rerender(
        <PulseLoader variant={variant}>
          <b>MO</b>
        </PulseLoader>,
      );
      expect(content()).toHaveTextContent("MO");
      expect(content()?.className).not.toMatch(/animation|opacity|scale/);
      expect(content()?.closest("[data-slot=pulse-loader-light]")).toBeNull();
      if (variant !== "orbit") expect(point()).toBeNull();
    }
    rerender(<PulseLoader>{false}</PulseLoader>);
    expect(content()).toBeNull();
    expect(point()).not.toBeNull();
  });

  it("passes props, classes and a ref to the root", () => {
    const ref = createRef<HTMLElement>();
    render(<PulseLoader ref={ref} id="call" className="size-24 text-success" decorative />);
    expect(ref.current).toBe(root());
    expect(root()).toHaveAttribute("id", "call");
    expect(root()).toHaveClass("size-24", "text-success");
    expect(root()).not.toHaveClass("text-primary");
    expect(root()).not.toHaveClass("h-10");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("renders on a server with its keyframes", () => {
    const css = /<style[^>]*>([^<]*)</.exec(renderToString(<PulseLoader />))?.[1] ?? "";
    expect(css).toContain("@keyframes glowyx-pulse-loader-ring");
    expect(css).not.toMatch(/[&"']/);
  });

  it("has no axe violations", async () => {
    render(
      <PulseLoader label="Calling Mara">
        <img alt="" src="data:," />
      </PulseLoader>,
    );
    await expectNoA11yViolations(document.body);
  });
});

import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { wordsOf } from "../../../test/words-of.js";
import { BarsLoader } from "./bars-loader.js";

const root = () => document.querySelector("[data-slot=bars-loader]") as HTMLElement;
const fills = () => [...document.querySelectorAll<HTMLElement>("[data-slot=bars-loader-fill]")];

describe("BarsLoader", () => {
  it("is a status region with four bars, one after another", () => {
    render(<BarsLoader />);
    expect(wordsOf(screen.getByRole("status"))).toBe("Loading");
    expect(fills().map((bar) => bar.style.animationDelay)).toEqual([
      "-0.48s",
      "-0.36s",
      "-0.24s",
      "-0.12s",
    ]);
  });

  it("brings a count outside 3 to 7 back into it", () => {
    const { rerender } = render(<BarsLoader />);
    for (const [count, drawn] of [
      [20, 7],
      [3, 3],
      [1, 3],
      [4.4, 4],
      [Number.NaN, 4],
    ] as const) {
      rerender(<BarsLoader count={count} />);
      expect(fills(), String(count)).toHaveLength(drawn);
    }
  });

  it("holds its bars and sinks to a quarter while it is paused", () => {
    const { rerender } = render(<BarsLoader variant="level" label="Playing" paused />);
    expect(root()).toHaveAttribute("data-paused");
    expect(screen.getByRole("status")).toHaveTextContent("Playing");
    for (const bar of fills()) {
      expect(bar).toHaveClass("[scale:1_0.25]", "[animation-play-state:paused]!");
      expect(bar.parentElement).not.toHaveClass("before:opacity-0");
    }
    rerender(<BarsLoader variant="level" label="Playing" />);
    expect(root()).not.toHaveAttribute("data-paused");
    for (const bar of fills()) {
      expect(bar).not.toHaveClass("[scale:1_0.25]");
      expect(bar.parentElement).toHaveClass("before:opacity-0");
    }
  });

  it("stands at uneven heights without movement, and in fade at uneven strengths", () => {
    const { rerender } = render(<BarsLoader />);
    expect(new Set(fills().map((bar) => bar.style.transform)).size).toBe(4);
    rerender(<BarsLoader variant="fade" />);
    expect(new Set(fills().map((bar) => bar.style.opacity)).size).toBe(4);
    expect(fills()[0]?.style.transform).toBe("");
  });

  it("draws the same each time, and animates transform and opacity alone", () => {
    const html = renderToString(<BarsLoader variant="level" count={7} />);
    expect(renderToString(<BarsLoader variant="level" count={7} />)).toBe(html);
    const css = /<style[^>]*>([^<]*)</.exec(html)?.[1] ?? "";
    const properties = [...css.matchAll(/[{;]([a-z-]+):/g)].map((match) => match[1]);
    expect(new Set(properties)).toEqual(new Set(["transform", "opacity"]));
    expect(css).not.toMatch(/[&"']/);
  });

  it("passes props, classes and a ref to the root", () => {
    const ref = createRef<HTMLElement>();
    render(<BarsLoader ref={ref} id="bars" className="text-primary" size="xs" decorative />);
    expect(ref.current).toBe(root());
    expect(root()).toHaveAttribute("id", "bars");
    expect(root()).toHaveClass("text-primary", "h-3");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("has no axe violations", async () => {
    render(<BarsLoader variant="level" label="Playing" />);
    await expectNoA11yViolations(document.body);
  });
});

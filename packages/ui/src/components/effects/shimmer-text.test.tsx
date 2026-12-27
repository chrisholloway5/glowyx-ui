import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { cobalt, coral, deepen } from "../../lib/glow.js";
import { ShimmerText } from "./shimmer-text.js";

testEffectContract({
  slug: "shimmer-text",
  render: (props) => <ShimmerText {...props}>Working on it</ShimmerText>,
  continuous: true,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-shimmer-text]") as HTMLElement;
/** One of its custom properties. */
const read = (name: string) => root().style.getPropertyValue(`--glowyx-shimmer-text-${name}`);

const palette = ["#a00", "#00a"] as const;

/** Checked by tsc, never rendered. */
export function TypeChecks() {
  return <ShimmerText colors={palette}>Working on it</ShimmerText>;
}

describe("ShimmerText", () => {
  it("renders its children once", () => {
    render(
      <ShimmerText>
        <b>Working</b> on it
      </ShimmerText>,
    );
    expect(screen.getAllByText("Working")).toHaveLength(1);
    expect(root().querySelector("[aria-hidden], .sr-only")).toBeNull();
    expect(root().firstElementChild?.tagName).toBe("B");
  });

  it("shines in the theme's cobalt, with a coral front", () => {
    const { rerender } = render(<ShimmerText>x</ShimmerText>);
    const both = () => [read("body"), read("edge")];
    expect(both()).toEqual([deepen(cobalt, 90), deepen(coral, 68)]);
    rerender(<ShimmerText colors={["red"]}>x</ShimmerText>);
    expect(both()).toEqual(["red", "red"]);
    rerender(<ShimmerText colors={["red", "blue"]}>x</ShimmerText>);
    expect(both()).toEqual(["red", "blue"]);
    rerender(<ShimmerText colors={[]}>x</ShimmerText>);
    expect(both()).toEqual([deepen(cobalt, 90), deepen(coral, 68)]);
  });

  it("takes a duration that makes no sense for 0", () => {
    const { rerender } = render(<ShimmerText>x</ShimmerText>);
    expect(read("time")).toBe("var(--glowyx-shimmer-text-duration,3.2s)");
    for (const duration of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      rerender(<ShimmerText duration={duration}>x</ShimmerText>);
      expect(read("time"), String(duration)).toBe("0s");
      expect(root(), String(duration)).toHaveAttribute("data-paused", "asked");
    }
  });

  it("rests in the muted text colour, which a class can change", () => {
    const { rerender } = render(<ShimmerText>x</ShimmerText>);
    expect(root()).toHaveClass("text-muted-foreground");
    rerender(<ShimmerText className="text-foreground">x</ShimmerText>);
    expect(root()).toHaveClass("text-foreground");
    expect(root()).not.toHaveClass("text-muted-foreground");
  });

  it("keeps selected, printed and forced text visible", () => {
    render(<ShimmerText>x</ShimmerText>);
    expect(root()).toHaveClass(
      "selection:[-webkit-text-fill-color:currentColor]",
      "print:bg-none",
      "print:[-webkit-text-fill-color:currentColor]",
      "forced-colors:bg-none",
      "forced-colors:[-webkit-text-fill-color:currentColor]",
    );
  });

  // The gradient is painted inside the box alone.
  it("has room for tails and slanted letters", () => {
    const { rerender } = render(<ShimmerText>x</ShimmerText>);
    const margins = () => [...root().classList].filter((name) => /^-?m[a-z]-/.test(name));
    expect(root()).toHaveClass("px-[0.22em]", "py-[0.15em]");
    // None above and below: on a heading it would take the place of its own, without Tailwind.
    expect(margins()).toEqual(["-ms-[0.22em]", "me-(--glowyx-shimmer-text-end)"]);
    rerender(<ShimmerText className="mx-0 px-0">x</ShimmerText>);
    expect(margins()).toEqual(["mx-0"]);
  });

  it("moves only when nobody has asked for less motion", () => {
    const css = /<style[^>]*>(.*?)<\/style>/s.exec(renderToString(<ShimmerText>x</ShimmerText>));
    const [before, after, ...more] = (css?.[1] ?? "").split(
      "@media screen and (prefers-reduced-motion: no-preference)",
    );
    expect(more).toEqual([]);
    expect(before).not.toContain("infinite");
    expect(after).toContain("infinite");
  });
});

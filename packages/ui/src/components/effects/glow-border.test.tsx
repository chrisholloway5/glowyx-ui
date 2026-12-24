import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import { MotionScopeContext } from "../../hooks/use-motion-scope.js";
import { cobalt, sun } from "../../lib/glow.js";
import { GlowBorder, type GlowBorderProps } from "./glow-border.js";

testEffectContract({
  slug: "glow-border",
  render: (props) => <GlowBorder motion="turn" {...props} />,
  continuous: true,
  decorative: true,
});
testEffectContract({
  slug: "glow-border",
  render: (props) => <GlowBorder motion="pointer" {...props} />,
  decorative: true,
});

function show(props: GlowBorderProps = {}) {
  const { container, rerender } = render(<GlowBorder {...props} />);
  const root = () => container.querySelector("[data-glowyx-glow-border]") as HTMLElement;
  return {
    root,
    css: (name: string) => root().style.getPropertyValue(`--glowyx-glow-border-${name}`),
    set: (next: GlowBorderProps) => rerender(<GlowBorder {...next} />),
  };
}

describe("GlowBorder", () => {
  it("goes from the first glow to the last, and meets in a fainter blend at the foot", () => {
    const { css } = show();
    const paint = css("paint");
    expect(paint).toContain(`${cobalt} 20%`);
    expect(paint).toContain(`${sun} 80%`);
    expect(paint.split("35%, transparent)")).toHaveLength(3);
  });

  it("draws one colour, any number, and the theme's for none", () => {
    const { css, set } = show();
    const theme = css("paint");
    set({ colors: ["red"] });
    expect(css("paint")).toContain("red 50%");
    set({ colors: ["red", "blue", "lime", "gold"] });
    expect(css("paint")).toContain("red 20%, blue 40%, lime 60%, gold 80%");
    set({ colors: [] });
    expect(css("paint")).toBe(theme);
  });

  it.each([
    [0, "1px"],
    [30, "8px"],
    [Number.NaN, "1.5px"],
    [3, "3px"],
  ])("a width of %s is %s", (width, drawn) => {
    expect(show({ width }).css("width")).toBe(drawn);
  });

  it("has no blurred copy at all without a halo", () => {
    const { root, set } = show();
    expect(root().querySelectorAll("[data-glow-border-ring]")).toHaveLength(2);
    set({ halo: 0 });
    expect(root().querySelectorAll("[data-glow-border-ring]")).toHaveLength(1);
    set({ halo: 7 });
    expect(root().style.getPropertyValue("--glowyx-glow-border-halo")).toBe("1");
  });

  it("takes 9 seconds for a turn, 4 for a breath, and less with more speed", () => {
    const { css, set } = show({ motion: "turn" });
    expect(css("time")).toBe("9s");
    set({ motion: "breathe" });
    expect(css("time")).toBe("4s");
    set({ motion: "breathe", speed: 2 });
    expect(css("time")).toBe("2s");
  });

  it("says that it is paused only when it moves by itself", () => {
    const { root, set } = show({ paused: true });
    expect(root()).not.toHaveAttribute("data-paused");
    set({ motion: "breathe", speed: 0 });
    expect(root()).toHaveAttribute("data-paused", "asked");
  });

  it("stands still when the page round it has been paused", () => {
    const { container } = render(
      <MotionScopeContext.Provider value={{ paused: true, setPaused: () => {} }}>
        <GlowBorder motion="turn" />
      </MotionScopeContext.Provider>,
    );
    const root = container.querySelector("[data-glowyx-glow-border]") as HTMLElement;
    act(() => triggerIntersection(root, true));
    expect(root).toHaveAttribute("data-paused", "asked");
  });

  it("follows only as pointer, and not with reduced motion", () => {
    const { root, set } = show();
    expect(root()).not.toHaveAttribute("data-following");
    set({ motion: "pointer" });
    expect(root()).toHaveAttribute("data-following");
    act(() => setReducedMotion(true));
    expect(root()).not.toHaveAttribute("data-following");
  });

  it("is lit or out by hand, whatever showOn says", () => {
    const { root, set } = show({ showOn: "focus" });
    expect(root()).toHaveClass("opacity-0");
    set({ showOn: "focus", active: true });
    expect(root()).not.toHaveClass("opacity-0");
    set({ active: false });
    expect(root()).toHaveClass("opacity-0");
    set({});
    expect(root()).not.toHaveClass("opacity-0");
  });
});

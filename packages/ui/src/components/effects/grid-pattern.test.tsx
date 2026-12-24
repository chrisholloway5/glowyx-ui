import { render } from "@testing-library/react";
import type { CSSProperties } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { GridPattern, type GridPatternOwnProps } from "./grid-pattern.js";

testEffectContract({
  slug: "grid-pattern",
  render: (props) => <GridPattern {...props} />,
  continuous: true,
  decorative: true,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-grid-pattern]") as HTMLElement;
const lights = () => [...root().querySelectorAll<HTMLElement>("[data-grid-pattern-light]")];
const own = (name: string) => root().style.getPropertyValue(`--glowyx-grid-pattern-${name}`);

/** Its CSS, as the server sends it. */
const css = /<style[^>]*>([\s\S]*?)<\/style>/.exec(renderToString(<GridPattern />))?.[1] ?? "";

describe("GridPattern", () => {
  it("fills its parent from behind, and stays out of forced colours and print", () => {
    render(<GridPattern />);
    expect(root()).toHaveClass(
      "pointer-events-none",
      "absolute",
      "inset-0",
      "-z-10",
      "overflow-hidden",
      "rounded-[inherit]",
      "forced-colors:hidden",
      "print:hidden",
    );
  });

  it("moves only when nobody has asked for less motion", () => {
    const [always = "", moving = ""] = css.split("@media (prefers-reduced-motion: no-preference)");
    expect(always).not.toContain("animation:");
    expect(moving).toContain("animation:glowyx-grid-pattern-cross");
  });

  it.each<[GridPatternOwnProps, string]>([
    [{}, "24px"],
    [{ variant: "lines" }, "40px"],
    [{ gap: 32 }, "32px"],
    [{ gap: 2 }, "8px"],
    [{ gap: 900 }, "400px"],
    [{ gap: Number.NaN }, "24px"],
    [{ gap: Number.NaN, variant: "lines" }, "40px"],
  ])("spaces dots and lines by its own defaults, within limits: %j", (props, expected) => {
    render(<GridPattern {...props} />);
    expect(own("gap")).toBe(expected);
  });

  it("is a sheet of dots unless it is told otherwise", () => {
    const { rerender } = render(<GridPattern />);
    expect(root()).toHaveAttribute("data-variant", "dots");
    rerender(<GridPattern variant="lines" />);
    expect(root()).toHaveAttribute("data-variant", "lines");
  });

  it("fades behind text, unless it is told not to", () => {
    const { rerender } = render(<GridPattern />);
    expect(root()).toHaveAttribute("data-quiet");
    rerender(<GridPattern quiet={false} />);
    expect(root()).not.toHaveAttribute("data-quiet");
  });

  it.each([
    [["red"], ["red", "red", "red"]],
    [
      ["red", "blue"],
      ["red", "blue", "blue"],
    ],
    [
      ["red", "blue", "lime", "gold"],
      ["red", "blue", "lime"],
    ],
    [[], [1, 2, 3].map((i) => expect.stringMatching(new RegExp(`^var\\(--glow-${i}, oklch\\(`)))],
  ])("makes three colours of %j", (colors, expected) => {
    render(<GridPattern colors={colors} />);
    expect(["1", "2", "3"].map(own)).toEqual(expected);
  });

  it("crosses in 27 seconds, times speed", () => {
    const { rerender } = render(<GridPattern />);
    expect(own("duration")).toBe("27s");
    rerender(<GridPattern speed={2} />);
    expect(own("duration")).toBe("13.5s");
  });

  it("keeps its pace when speed goes to 0, so that the light stops where it is", () => {
    const { rerender } = render(<GridPattern speed={2} />);
    rerender(<GridPattern speed={0} />);
    expect(own("duration")).toBe("13.5s");
    expect(root()).toHaveAttribute("data-paused", "asked");
  });

  it("runs its two lights half a cycle apart", () => {
    render(<GridPattern />);
    expect(
      lights().map((light) => light.style.getPropertyValue("--glowyx-grid-pattern-delay")),
    ).toEqual(["calc(var(--glowyx-grid-pattern-duration)*-.5)", "0s"]);
  });

  it("keeps its lights when gap and variant change", () => {
    const { rerender } = render(<GridPattern />);
    const before = lights();
    expect(before).toHaveLength(2);
    rerender(<GridPattern gap={60} variant="lines" />);
    const after = lights();
    expect(after).toHaveLength(2);
    after.forEach((light, i) => {
      expect(light).toBe(before[i]);
    });
  });

  it("lets a class set its strength", () => {
    render(<GridPattern className="[--glowyx-grid-pattern-mix-3:20%]" />);
    expect(
      [...root().classList].filter((name) => name.startsWith("[--glowyx-grid-pattern-mix-3:")),
    ).toEqual(["[--glowyx-grid-pattern-mix-3:20%]"]);
  });

  it("lets a caller's style change a colour", () => {
    render(<GridPattern style={{ "--glowyx-grid-pattern-2": "teal" } as CSSProperties} />);
    expect(own("2")).toBe("teal");
  });

  it("masks in every browser at the floor", () => {
    for (const property of ["mask-image", "mask-size", "mask-position"]) {
      const prefixed = css.match(new RegExp(`-webkit-${property}:`, "g"))?.length;
      expect(prefixed, property).toBeGreaterThan(0);
      expect(css.match(new RegExp(`(?<!-webkit-)${property}:`, "g"))?.length).toBe(prefixed);
    }
  });
});

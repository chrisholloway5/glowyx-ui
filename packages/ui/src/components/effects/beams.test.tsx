import { render } from "@testing-library/react";
import type { CSSProperties } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { Beams } from "./beams.js";

testEffectContract({
  slug: "beams",
  render: (props) => <Beams {...props} />,
  continuous: true,
  decorative: true,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-beams]") as HTMLElement;
const beams = () => [...root().querySelectorAll<HTMLElement>("[data-beams-beam]")];
const eachBeam = (name: string) => beams().map((beam) => beam.style.getPropertyValue(name));

/** Its CSS, as the server sends it. */
const css = /<style[^>]*>([\s\S]*?)<\/style>/.exec(renderToString(<Beams />))?.[1] ?? "";

describe("Beams", () => {
  it("fills its parent from behind, and stays out of forced colours and print", () => {
    render(<Beams />);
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
    expect(moving).toContain("animation:glowyx-beams-swing");
  });

  it("hangs three beams that lean away from each other", () => {
    render(<Beams />);
    expect(beams()).toHaveLength(3);
    for (const beam of beams()) {
      expect(beam.querySelectorAll("[data-beams-light]")).toHaveLength(1);
    }
    expect(eachBeam("left")).toEqual(["4%", "30%", "60%"]);
    expect(eachBeam("--glowyx-beams-width")).toEqual(["22deg", "12deg", "18deg"]);
    expect(eachBeam("--glowyx-beams-lean")).toEqual(["-16deg", "-28deg", "-40deg"]);
  });

  it("swings the first against the other two", () => {
    render(<Beams />);
    expect(eachBeam("--glowyx-beams-swing")).toEqual(["9deg", "-7deg", "-9deg"]);
  });

  it("swings out and back in 20, 27 and 34 seconds, times speed", () => {
    const { rerender } = render(<Beams />);
    expect(eachBeam("--glowyx-beams-duration")).toEqual(["20s", "27s", "34s"]);
    rerender(<Beams speed={2} />);
    expect(eachBeam("--glowyx-beams-duration")).toEqual(["10s", "13.5s", "17s"]);
  });

  it("keeps its pace when speed goes to 0, so that the beams stop where they are", () => {
    const { rerender } = render(<Beams speed={2} />);
    rerender(<Beams speed={0} />);
    expect(root()).toHaveAttribute("data-paused", "asked");
    expect(eachBeam("--glowyx-beams-duration")).toEqual(["10s", "13.5s", "17s"]);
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
    render(<Beams colors={colors} />);
    expect([1, 2, 3].map((i) => root().style.getPropertyValue(`--glowyx-beams-${i}`))).toEqual(
      expected,
    );
  });

  it("lets a caller's style change a colour", () => {
    render(<Beams style={{ "--glowyx-beams-2": "teal" } as CSSProperties} />);
    expect(root().style.getPropertyValue("--glowyx-beams-2")).toBe("teal");
  });

  it("lets a class set its strength", () => {
    render(<Beams className="[--glowyx-beams-mix-2:10%]" />);
    const strengths = (i: number) =>
      [...root().classList].filter((name) => name.startsWith(`[--glowyx-beams-mix-${i}:`));
    expect(strengths(1)).toHaveLength(1);
    expect(strengths(2)).toEqual(["[--glowyx-beams-mix-2:10%]"]);
    expect(strengths(3)).toHaveLength(1);
  });

  it("fades its beams in every browser at the floor", () => {
    // Chrome 111 knows only the prefixed form. The plain one comes last, so that it wins where both work.
    expect(css.match(/-webkit-mask-image:/g)).toHaveLength(1);
    expect(css.match(/(?<!-webkit-)mask-image:/g)).toHaveLength(1);
    expect(css.indexOf("-webkit-mask-image:")).toBeLessThan(css.search(/(?<!-webkit-)mask-image:/));
  });
});

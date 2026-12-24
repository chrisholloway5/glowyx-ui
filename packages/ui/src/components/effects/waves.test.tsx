import { render } from "@testing-library/react";
import type { CSSProperties } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { Waves } from "./waves.js";

testEffectContract({
  slug: "waves",
  render: (props) => <Waves {...props} />,
  continuous: true,
  decorative: true,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-waves]") as HTMLElement;
const swells = () => [...root().querySelectorAll<HTMLElement>("[data-waves-swell]")];
const eachSwell = (name: string) => swells().map((swell) => swell.style.getPropertyValue(name));

const html = renderToString(<Waves />);
/** Its CSS, as the server sends it. */
const css = /<style[^>]*>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? "";
/** The numbers of each curve in a path: two handles and an end, relative to where the curve begins. */
const curvesOf = (path: string) =>
  [...path.matchAll(/c([^cV]+)/g)].map(([, numbers = ""]) => numbers.trim().split(" ").map(Number));
const clips = [...html.matchAll(/M0 [\d.]+(c[^V]+)V200H0Z/g)].map(([, curves = ""]) =>
  curvesOf(curves),
);
const strokes = [...html.matchAll(/ d="(M-[^"]+)"/g)].map(([, d = ""]) => d);
const periods = [560, 720, 960];

describe("Waves", () => {
  it("fills its parent from behind, and stays out of forced colours and print", () => {
    render(<Waves />);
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
    expect(moving).toContain("animation:glowyx-waves-run");
  });

  it("ends each period where it began, so that a repeat has no seam", () => {
    expect(clips).toHaveLength(3);
    clips.forEach((curves, i) => {
      const sum = (at: number) =>
        curves.slice(0, 4).reduce((all, curve) => all + (curve[at] ?? 0), 0);
      expect(sum(4)).toBeCloseTo(periods[i] ?? 0, 5);
      expect(sum(5)).toBeCloseTo(0, 5);
    });
  });

  it("fills a window of 7680 px at every moment", () => {
    expect(clips).toHaveLength(3);
    clips.forEach((curves, i) => {
      const period = periods[i] ?? 0;
      expect((curves.length / 4) * period).toBeGreaterThanOrEqual(7680 + period);
    });
  });

  it("starts each stroke a period early, along the same crest", () => {
    // The far swell has one stroke, the middle one two, the near one three.
    [0, 1, 1, 2, 2, 2].forEach((swell, i) => {
      const stroke = strokes[i] ?? "";
      expect(stroke.startsWith(`M-${periods[swell]} `)).toBe(true);
      const curves = curvesOf(stroke);
      expect(curves).toHaveLength((clips[swell]?.length ?? 0) + 4);
      expect(curves.slice(0, 4)).toEqual(clips[swell]?.slice(0, 4));
    });
  });

  it("brings the colours in with nearness", () => {
    render(<Waves />);
    const widths = swells().map((swell) =>
      [...swell.querySelectorAll("path")].map((path) => path.getAttribute("stroke-width")),
    );
    expect(widths).toEqual([["14.3"], ["19.8", "21.6"], ["28.6", "31.2", "44.2"]]);
  });

  it("softens the near swell most", () => {
    render(<Waves />);
    const filters = [...root().querySelectorAll("svg")].map((svg) => svg.style.filter);
    expect(filters).toEqual(["blur(5.9px)", "blur(8.1px)", "blur(11.7px)"]);
  });

  it("moves the middle swell against the others", () => {
    render(<Waves />);
    expect(eachSwell("--glowyx-waves-period")).toEqual(["-560px", "720px", "-960px"]);
    expect(eachSwell("left")).toEqual(["0px", "-720px", "0px"]);
  });

  it("takes 34, 27 and 20 seconds a period, times speed", () => {
    const { rerender } = render(<Waves />);
    expect(eachSwell("--glowyx-waves-duration")).toEqual(["34s", "27s", "20s"]);
    rerender(<Waves speed={2} />);
    expect(eachSwell("--glowyx-waves-duration")).toEqual(["17s", "13.5s", "10s"]);
  });

  it("keeps its pace when speed goes to 0, so that the swells stop where they are", () => {
    const { rerender } = render(<Waves speed={2} />);
    rerender(<Waves speed={0} />);
    expect(root()).toHaveAttribute("data-paused", "asked");
    expect(eachSwell("--glowyx-waves-duration")).toEqual(["17s", "13.5s", "10s"]);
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
    render(<Waves colors={colors} />);
    expect([1, 2, 3].map((i) => root().style.getPropertyValue(`--glowyx-waves-${i}`))).toEqual(
      expected,
    );
  });

  it("lets a caller's style change a colour", () => {
    render(<Waves style={{ "--glowyx-waves-2": "teal" } as CSSProperties} />);
    expect(root().style.getPropertyValue("--glowyx-waves-2")).toBe("teal");
  });
});

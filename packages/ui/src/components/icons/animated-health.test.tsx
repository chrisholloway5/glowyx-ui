import { fireEvent, render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { recordAnimate } from "../../../test/observers.js";
import * as health from "./animated-health.js";

const icons = Object.entries(health);
const icon = () => document.querySelector("[data-slot=animated-icon]") as SVGSVGElement;

/** Hovers the icon and gives back the keyframes of each part that moves. */
function play(Icon: (typeof icons)[number][1]) {
  const made = recordAnimate();
  render(<Icon />);
  fireEvent.pointerEnter(icon());
  return made.map(({ target, keyframes }) => ({ target, keyframes: keyframes as Keyframe[] }));
}

/** A keyframe as it looks, without its time. */
const look = ({ offset, easing, ...pose }: Keyframe = {}) => pose;

it("has twelve icons, each of them another drawing with a name of its own", () => {
  expect(icons).toHaveLength(12);
  expect(new Set(icons.map(([, Icon]) => renderToString(<Icon />))).size).toBe(12);
  for (const [name, Icon] of icons) expect(Icon.displayName).toBe(name);
});

// That nothing leaves the icon's box on the way: e2e/items/animated-health.spec.ts.
describe.each(icons)("%s", (name, Icon) => {
  it("is drawn at rest by the server, and takes what Animated Icon takes", () => {
    expect(renderToString(<Icon />)).not.toMatch(/opacity|dasharray|rotate:|translate:/);
    const ref = createRef<SVGSVGElement>();
    render(<Icon ref={ref} size="lg" weight="bold" label="Practice" className="text-info" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("width", "1.5rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAccessibleName("Practice");
    expect(icon()).toHaveClass("text-info");
  });

  it("ends where it began", () => {
    const moves = play(Icon);
    expect(moves.length).toBeGreaterThan(0);
    for (const { keyframes } of moves) expect(look(keyframes.at(-1))).toEqual(look(keyframes[0]));
  });

  it("turns round from right to left only where it goes somewhere", () => {
    render(<Icon />);
    expect(icon().classList.contains("rtl:-scale-x-100")).toBe(name === "AnimatedRunningIcon");
  });
});

it("lets the heart beat once in a run", () => {
  const beats = play(health.AnimatedHeartPulseIcon).filter(({ keyframes }) =>
    keyframes.some(({ scale }) => scale),
  );
  expect(beats.map(({ keyframes }) => keyframes.map(({ scale }) => scale))).toEqual([
    ["1", "1.08", "1"],
  ]);
});

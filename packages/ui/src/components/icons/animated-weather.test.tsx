import { fireEvent, render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { recordAnimate } from "../../../test/observers.js";
import * as weather from "./animated-weather.js";

const icons = Object.entries(weather);
const icon = () => document.querySelector("[data-slot=animated-icon]") as SVGSVGElement;

/** What moves when the icon is hovered: the keyframes of each part, and how long they take. */
function play(Icon: (typeof icons)[number][1]) {
  const made = recordAnimate();
  render(<Icon />);
  fireEvent.pointerEnter(icon());
  return made.map(({ keyframes, options }) => ({
    keyframes: keyframes as Keyframe[],
    ...(options as { duration: number; delay: number }),
  }));
}

/** A keyframe as it looks, without its time. A sun turned by one ray looks like the sun. */
const look = ({ offset, easing, ...pose }: Keyframe = {}, ray = 360) => ({
  ...pose,
  ...(pose.rotate && { rotate: Number.parseFloat(String(pose.rotate)) % ray }),
});

it("has twelve icons, each of them another drawing with a name of its own", () => {
  expect(icons).toHaveLength(12);
  expect(new Set(icons.map(([, Icon]) => renderToString(<Icon />))).size).toBe(12);
  for (const [name, Icon] of icons) expect(Icon.displayName).toBe(name);
});

// That nothing leaves the icon's box on the way: e2e/items/animated-weather.spec.ts.
describe.each(icons)("%s", (name, Icon) => {
  it("is drawn at rest by the server, and takes what Animated Icon takes", () => {
    expect(renderToString(<Icon />)).not.toMatch(/opacity|rotate:|translate:/);
    const ref = createRef<SVGSVGElement>();
    render(<Icon ref={ref} size="lg" weight="bold" label="Today" className="text-info" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("width", "1.5rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAccessibleName("Today");
    expect(icon()).toHaveClass("text-info");
  });

  it("ends where it began", () => {
    const moves = play(Icon);
    expect(moves.length).toBeGreaterThan(0);
    const ray = name === "AnimatedSunIcon" ? 45 : 360;
    for (const { keyframes } of moves) {
      expect(look(keyframes.at(-1), ray)).toEqual(look(keyframes[0], ray));
    }
  });
});

it("changes places with the drops only while they are unseen, so a repeat has no seam", () => {
  const drops = play(weather.AnimatedRainIcon);
  expect(drops).toHaveLength(3);
  for (const { keyframes } of drops) {
    const [out, back] = keyframes.filter(({ offset }) => offset === 0.5);
    expect(out?.translate).not.toBe(back?.translate);
    expect([out?.opacity, back?.opacity]).toEqual([0, 0]);
  }
});

it("lets the bolt go and come back once in a run of more than a second", () => {
  const [bolt] = play(weather.AnimatedLightningIcon);
  const light = bolt?.keyframes.map(({ opacity }) => opacity) ?? [];
  const changes = light.filter((now, index) => index > 0 && now !== light[index - 1]);
  expect(changes).toEqual([0, 1]);
  expect(bolt?.duration).toBeGreaterThan(1000);
});

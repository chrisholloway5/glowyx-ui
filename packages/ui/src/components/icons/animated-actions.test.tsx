import { fireEvent, render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { recordAnimate } from "../../../test/observers.js";
import * as actions from "./animated-actions.js";

const icons = Object.entries(actions);
const icon = () => document.querySelector("[data-slot=animated-icon]") as SVGSVGElement;

/** A keyframe as it looks, without its time. `same` is the turn after which a drawing looks as before. */
const look = ({ offset, easing, ...pose }: Keyframe = {}, same = 360) => ({
  ...pose,
  ...(pose.rotate && { rotate: Number.parseFloat(String(pose.rotate)) % same }),
});

const turns: Record<string, number> = { AnimatedPlusIcon: 90, AnimatedSettingsIcon: 45 };

it("has twelve icons, each of them another drawing with a name of its own", () => {
  expect(icons).toHaveLength(12);
  expect(new Set(icons.map(([, Icon]) => renderToString(<Icon />))).size).toBe(12);
  for (const [name, Icon] of icons) expect(Icon.displayName).toBe(name);
});

// That nothing leaves the icon's box on the way: e2e/items/animated-actions.spec.ts.
describe.each(icons)("%s", (name, Icon) => {
  it("is drawn at rest by the server, and takes what Animated Icon takes", () => {
    expect(renderToString(<Icon />)).not.toMatch(/rotate:|translate:|scale:|dashoffset/);
    const ref = createRef<SVGSVGElement>();
    render(<Icon ref={ref} size="lg" weight="bold" label="Its name" className="text-info" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("width", "1.5rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAccessibleName("Its name");
    expect(icon()).toHaveClass("text-info");
  });

  it("ends where it began", () => {
    const made = recordAnimate();
    render(<Icon />);
    fireEvent.pointerEnter(icon());
    expect(made.length).toBeGreaterThan(0);
    for (const { keyframes } of made) {
      const poses = keyframes as Keyframe[];
      expect(look(poses.at(-1), turns[name])).toEqual(look(poses[0], turns[name]));
    }
  });
});

it("moves the knobs of the sliders and the rails beside them together", () => {
  const made = recordAnimate();
  render(<actions.AnimatedSlidersIcon />);
  fireEvent.pointerEnter(icon());
  const [before, after, knob] = made.map(({ keyframes }) => (keyframes as Keyframe[])[1]);
  const way = Number.parseFloat(String(knob?.translate));
  const rail = (pose: Keyframe | undefined) => Number.parseFloat(String(pose?.strokeDasharray));
  expect(way).toBe(-6.5);
  // Both parts of the rail and the knob between them always make 18 units.
  expect(rail(before) + rail(after) + 5.5).toBe(18);
  expect(rail(before)).toBe(15.25 + way - 2.75 - 3);
});

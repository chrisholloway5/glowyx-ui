import { act, fireEvent, render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { recordAnimate, setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import * as navigation from "./animated-navigation.js";

const icons = Object.entries(navigation);
const icon = () => document.querySelector("[data-slot=animated-icon]") as SVGSVGElement;

/** A keyframe as it looks, without its time. */
const look = ({ offset, easing, ...pose }: Keyframe = {}) => pose;

it("has twelve icons, each of them another drawing with a name of its own", () => {
  expect(icons).toHaveLength(12);
  expect(new Set(icons.map(([, Icon]) => renderToString(<Icon />))).size).toBe(12);
  for (const [name, Icon] of icons) expect(Icon.displayName).toBe(name);
});

// That nothing leaves the icon's box on the way: e2e/items/animated-navigation.spec.ts.
describe.each(icons)("%s", (_, Icon) => {
  it("is drawn at rest by the server, and takes what Animated Icon takes", () => {
    expect(renderToString(<Icon />)).not.toMatch(/opacity|dasharray|rotate:|translate:|scale:/);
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
      expect(look(poses.at(-1))).toEqual(look(poses[0]));
    }
  });

  it("is over after half a second, before the pointer has reached the next but one", () => {
    const made = recordAnimate();
    render(<Icon />);
    fireEvent.pointerEnter(icon());
    for (const { options } of made) {
      const { duration, delay = 0 } = options as { duration: number; delay?: number };
      expect(duration + delay).toBeLessThanOrEqual(500);
    }
  });

  it("stands still for people who asked for less motion", () => {
    setReducedMotion(true);
    const made = recordAnimate();
    render(<Icon trigger="view" />);
    act(() => triggerIntersection(icon(), true));
    fireEvent.pointerEnter(icon());
    expect(made).toHaveLength(0);
  });
});

it("turns round in right-to-left text what points along it", () => {
  const turned = icons.filter(([, Icon]) => renderToString(<Icon />).includes("rtl:-scale-x-100"));
  expect(turned.map(([name]) => name).sort()).toEqual([
    "AnimatedLogInIcon",
    "AnimatedLogOutIcon",
    "AnimatedNewspaperIcon",
  ]);
});

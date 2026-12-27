import { act, fireEvent, render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { recordAnimate, setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import * as alerts from "./animated-alerts.js";
import { TaskStatusIcon } from "./task-status-icon.js";

const icons = Object.entries(alerts);
const icon = () => document.querySelector("[data-slot=animated-icon]") as SVGSVGElement;

/** A keyframe as it looks, without its time. */
const look = ({ offset, easing, ...pose }: Keyframe = {}) => pose;

it("has eight icons, each of them another drawing with a name of its own", () => {
  expect(icons).toHaveLength(8);
  expect(new Set(icons.map(([, Icon]) => renderToString(<Icon />))).size).toBe(8);
  for (const [name, Icon] of icons) expect(Icon.displayName).toBe(name);
});

// That nothing leaves the icon's box on the way: e2e/items/animated-alerts.spec.ts.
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

  it("plays once when the message it stands in comes on screen", () => {
    const made = recordAnimate();
    render(<Icon trigger="view" />);
    expect(made).toHaveLength(0);
    act(() => triggerIntersection(icon(), true));
    const parts = made.length;
    expect(parts).toBeGreaterThan(0);
    for (const one of made) act(() => one.onfinish?.call(one as Animation, {} as never));
    act(() => triggerIntersection(icon(), false));
    act(() => triggerIntersection(icon(), true));
    fireEvent.pointerEnter(icon());
    expect(made).toHaveLength(parts);
  });

  it("stands still for people who asked for less motion", () => {
    setReducedMotion(true);
    const made = recordAnimate();
    render(<Icon trigger="view" />);
    act(() => triggerIntersection(icon(), true));
    expect(made).toHaveLength(0);
  });
});

it("draws the ring and the marks of Task Status Icon, so that both can stand in one list", () => {
  const lines = (html: string) => html.match(/ [dr]="[^"]+"/g) ?? [];
  // All of its marks are in the page, and its state shows one of them.
  const status = lines(renderToString(<TaskStatusIcon />));
  for (const Icon of [alerts.AnimatedCircleCheckIcon, alerts.AnimatedCircleXIcon]) {
    const own = lines(renderToString(<Icon />));
    expect(own.length).toBeGreaterThan(1);
    expect(status).toEqual(expect.arrayContaining(own));
  }
});

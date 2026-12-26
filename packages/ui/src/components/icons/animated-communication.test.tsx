import { fireEvent, render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { recordAnimate } from "../../../test/observers.js";
import * as communication from "./animated-communication.js";

const icons = Object.entries(communication);
const icon = () => document.querySelector("[data-slot=animated-icon]") as SVGSVGElement;

/** A keyframe as it looks, without its time. `same` is the turn after which a drawing looks as before. */
const look = ({ offset, easing, ...pose }: Keyframe = {}, same = 360) => ({
  ...pose,
  ...(pose.rotate && { rotate: Number.parseFloat(String(pose.rotate)) % same }),
});

const turns: Record<string, number> = {};

it("has ten icons, each of them another drawing with a name of its own", () => {
  expect(icons).toHaveLength(10);
  expect(new Set(icons.map(([, Icon]) => renderToString(<Icon />))).size).toBe(10);
  for (const [name, Icon] of icons) expect(Icon.displayName).toBe(name);
});

// That nothing leaves the icon's box on the way: e2e/items/animated-communication.spec.ts.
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

  it("turns round in right-to-left text only when it points along the text", () => {
    render(<Icon />);
    expect(icon().classList.contains("rtl:-scale-x-100")).toBe(name === "AnimatedReplyIcon");
  });
});

it("rings once for five messages that come during one ring", () => {
  const made = recordAnimate();
  const { rerender } = render(<communication.AnimatedBellIcon playKey={0} />);
  expect(made).toHaveLength(0);
  for (const count of [1, 2, 3, 4, 5]) rerender(<communication.AnimatedBellIcon playKey={count} />);
  // The bell and its clapper.
  expect(made).toHaveLength(2);
});

it("lets the clapper swing later than the bell, and further", () => {
  const made = recordAnimate();
  render(<communication.AnimatedBellIcon />);
  fireEvent.pointerEnter(icon());
  const [bell, clapper] = made.map(({ keyframes, options }) => ({
    delay: Number((options as KeyframeAnimationOptions).delay),
    angle: Number.parseFloat(String((keyframes as Keyframe[])[1]?.rotate)),
  }));
  expect(clapper?.delay).toBeGreaterThan(bell?.delay ?? 0);
  expect(clapper?.angle).toBeGreaterThan(bell?.angle ?? 0);
});

it("shows the sound of the megaphone only while it moves", () => {
  const html = renderToString(<communication.AnimatedMegaphoneIcon />);
  expect(html.match(/opacity="0"/g)).toHaveLength(2);
});

import { act, fireEvent, render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { recordAnimate, setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import * as files from "./animated-files.js";

const icons = Object.entries(files);
const icon = () => document.querySelector("[data-slot=animated-icon]") as SVGSVGElement;

/** A keyframe as it looks, without its time. */
const look = ({ offset, easing, ...pose }: Keyframe = {}) => pose;

it("has ten icons, each of them another drawing with a name of its own", () => {
  expect(icons).toHaveLength(10);
  expect(new Set(icons.map(([, Icon]) => renderToString(<Icon />))).size).toBe(10);
  for (const [name, Icon] of icons) expect(Icon.displayName).toBe(name);
});

// That nothing leaves the icon's box on the way: e2e/items/animated-files.spec.ts.
describe.each(icons)("%s", (_, Icon) => {
  it("is drawn at rest by the server, and takes what Animated Icon takes", () => {
    expect(renderToString(<Icon />)).not.toMatch(/dasharray|dashoffset|rotate:|translate:|scale:/);
    const ref = createRef<SVGSVGElement>();
    render(<Icon ref={ref} size="lg" weight="bold" label="Its name" className="text-info" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("width", "1.5rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAccessibleName("Its name");
    expect(icon()).toHaveClass("text-info");
  });

  it("ends where it began, within 0.7 seconds", () => {
    const made = recordAnimate();
    render(<Icon />);
    fireEvent.pointerEnter(icon());
    expect(made.length).toBeGreaterThan(0);
    for (const { keyframes, options } of made) {
      const poses = keyframes as Keyframe[];
      expect(look(poses.at(-1))).toEqual(look(poses[0]));
      const { duration, delay = 0 } = options as { duration: number; delay?: number };
      expect(duration + delay).toBeLessThanOrEqual(700);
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

it("tints sheets, folders and boxes, but not the wire of the paper clip", () => {
  const plain = icons.filter(
    ([, Icon]) => renderToString(<Icon look="duotone" />) === renderToString(<Icon />),
  );
  expect(plain.map(([name]) => name)).toEqual(["AnimatedAttachmentIcon"]);
});

it("hides at rest only the front of the folder, which lies on its other lines then", () => {
  const hiding = icons.filter(([, Icon]) => renderToString(<Icon />).includes('opacity="0"'));
  expect(hiding.map(([name]) => name)).toEqual(["AnimatedFolderIcon"]);
});

it("turns round the lines of a text in right-to-left text, and no sheet with its corner", () => {
  for (const [name, Icon] of icons) {
    const { unmount } = render(<Icon />);
    const turned = Array.from(document.querySelectorAll(".rtl\\:-scale-x-100"), (part) =>
      part.getAttribute("d"),
    );
    expect(turned, name).toEqual(
      name === "AnimatedFileTextIcon" ? ["M8.25 12.75h7.5", "M8.25 17.25h4.5"] : [],
    );
    unmount();
  }
});

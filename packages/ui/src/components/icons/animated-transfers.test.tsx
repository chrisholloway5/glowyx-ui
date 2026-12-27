import { act, fireEvent, render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { recordAnimate, triggerIntersection } from "../../../test/observers.js";
import * as transfers from "./animated-transfers.js";

const icons = Object.entries(transfers);
const icon = () => document.querySelector("[data-slot=animated-icon]") as SVGSVGElement;

/** A keyframe as it looks, without its time. `same` is the turn after which a drawing looks as before. */
const look = ({ offset, easing, ...pose }: Keyframe = {}, same = 360) => ({
  ...pose,
  ...(pose.rotate && { rotate: Number.parseFloat(String(pose.rotate)) % same }),
});

const turns: Record<string, number> = { AnimatedSyncIcon: 180 };

it("has twelve icons, each of them another drawing with a name of its own", () => {
  expect(icons).toHaveLength(12);
  expect(new Set(icons.map(([, Icon]) => renderToString(<Icon />))).size).toBe(12);
  for (const [name, Icon] of icons) expect(Icon.displayName).toBe(name);
});

// That nothing leaves the icon's box on the way: e2e/items/animated-transfers.spec.ts.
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
    expect(icon().classList.contains("rtl:-scale-x-100")).toBe(
      /Send|Share|Import|Export|Undo|Redo/.test(name),
    );
  });
});

it("ends Refresh at a full turn when what it waited for is there", () => {
  const made = recordAnimate();
  const { rerender } = render(<transfers.AnimatedRefreshIcon trigger="none" playKey={false} />);
  rerender(<transfers.AnimatedRefreshIcon trigger="none" playKey repeat="infinite" rest={0} />);
  act(() => triggerIntersection(icon(), true));
  expect(made).toHaveLength(1);
  rerender(<transfers.AnimatedRefreshIcon trigger="none" playKey={false} repeat={1} />);
  expect(made[0]?.cancel).not.toHaveBeenCalled();
  act(() => made[0]?.onfinish?.call(made[0] as Animation, {} as AnimationPlaybackEvent));
  expect(made).toHaveLength(1);
});

it("lets the plane change corners only while it is out of the box", () => {
  const made = recordAnimate();
  render(<transfers.AnimatedSendIcon />);
  fireEvent.pointerEnter(icon());
  for (const { keyframes } of made) {
    const jump = (keyframes as Keyframe[]).filter(({ offset }) => offset === 0.45);
    expect(jump.map(({ translate }) => translate)).toEqual(["24px -24px", "-24px 24px"]);
  }
});

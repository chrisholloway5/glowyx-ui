import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, StrictMode, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type MockAnimation,
  recordAnimate,
  setReducedMotion,
  triggerIntersection,
} from "../../test/observers.js";
import { type IconPart, nudge, turn } from "../lib/icon-parts.js";
import {
  type IconMotionActions,
  type IconMotionOptions,
  useIconMotion,
} from "./use-icon-motion.js";

const bell: readonly IconPart[] = [
  { shape: "path", attrs: { d: "M4 12h16" }, motion: nudge(3, 0, 400) },
  { shape: "path", attrs: { d: "M12 4v2" } },
  {
    shape: "path",
    attrs: { d: "M10 20h4" },
    motion: { ...turn(20, 300, [12, 3]), delay: 50 },
  },
];

function Icon({ parts = bell, ...options }: IconMotionOptions & { parts?: readonly IconPart[] }) {
  const ref = useRef<SVGSVGElement>(null);
  useIconMotion(ref, parts, options);
  return (
    <svg ref={ref} data-testid="icon" aria-hidden="true">
      {parts.map(({ attrs }) => (
        <path key={String(attrs.d)} data-part={parts.findIndex((part) => part.attrs === attrs)} />
      ))}
    </svg>
  );
}

let made: MockAnimation[];
const icon = () => screen.getByTestId("icon");
const button = () => screen.getByRole("button");
const enter = (element: Element) => fireEvent.pointerEnter(element);
const leave = (element: Element) => fireEvent.pointerLeave(element);
/** How many times the icon has begun to move: two of its parts do. */
const plays = () => made.length / 2;
/** Ends the movement under way: only the longest one is listened to. */
const finish = () =>
  act(() => {
    for (const animation of made.slice(-2)) {
      animation.onfinish?.call(animation as unknown as Animation, {} as AnimationPlaybackEvent);
    }
  });
const pass = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000));
const inButton = (children: ReactNode) => <button type="button">{children}</button>;

describe("useIconMotion", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    made = recordAnimate();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("plays each moving part when the button around the icon is hovered", () => {
    render(inButton(<Icon speed={2} />));
    expect(made).toHaveLength(0);
    enter(button());
    expect(made.map(({ target }) => target.getAttribute("data-part"))).toEqual(["0", "2"]);
    expect(made.map(({ options }) => options)).toEqual([
      { duration: 200, delay: 0, easing: "linear" },
      { duration: 150, delay: 25, easing: "linear" },
    ]);
  });

  it.each(["menuitem", "option", "tab", "link", "menuitemcheckbox", "radio", "checkbox"])(
    "listens on a %s, and on the icon alone where nothing can be pressed",
    (role) => {
      render(
        <div data-testid="around">
          <div role={role} data-testid="item">
            <span>
              <Icon />
            </span>
          </div>
        </div>,
      );
      enter(screen.getByTestId("around"));
      expect(plays()).toBe(0);
      enter(screen.getByTestId("item"));
      expect(plays()).toBe(1);
    },
  );

  it("plays on the icon itself without a button, and on what says data-icon-trigger", () => {
    const { unmount } = render(<Icon />);
    enter(icon());
    expect(plays()).toBe(1);
    unmount();
    render(
      <div data-icon-trigger data-testid="card">
        <Icon />
      </div>,
    );
    enter(screen.getByTestId("card"));
    expect(plays()).toBe(2);
  });

  it("plays for the keyboard's focus, and not a second time for a click's", async () => {
    vi.useRealTimers();
    render(inButton(<Icon />));
    await userEvent.tab();
    expect(plays()).toBe(1);
    finish();
    const found = button();
    act(() => found.blur());
    const matches = vi.spyOn(found, "matches").mockReturnValue(false);
    act(() => found.focus());
    expect(matches).toHaveBeenCalledWith(":focus-visible");
    expect(plays()).toBe(1);
  });

  it("lets a movement end when the pointer leaves, and doesn't begin anew in the middle", () => {
    render(inButton(<Icon />));
    enter(button());
    leave(button());
    enter(button());
    expect(plays()).toBe(1);
    expect(made[0]?.cancel).not.toHaveBeenCalled();
    finish();
    leave(button());
    enter(button());
    expect(plays()).toBe(2);
  });

  it("plays nothing in a disabled button", () => {
    const { rerender } = render(
      <button type="button" disabled>
        <Icon />
      </button>,
    );
    enter(button());
    rerender(
      <button type="button" aria-disabled="true">
        <Icon />
      </button>,
    );
    enter(button());
    fireEvent.focusIn(button());
    expect(plays()).toBe(0);
  });

  it("repeats with a rest in between, also when the pointer has left", () => {
    render(inButton(<Icon repeat={3} rest={1} />));
    act(() => triggerIntersection(icon(), true));
    enter(button());
    leave(button());
    finish();
    pass(0.9);
    expect(plays()).toBe(1);
    pass(0.1);
    expect(plays()).toBe(2);
    finish();
    pass(1);
    finish();
    pass(9);
    expect(plays()).toBe(3);
  });

  it("without an end, stops once neither pointer nor focus is there", () => {
    render(inButton(<Icon repeat="infinite" />));
    act(() => triggerIntersection(icon(), true));
    enter(button());
    for (let time = 1; time < 5; time++) {
      finish();
      pass(0.6);
      expect(plays()).toBe(time + 1);
    }
    leave(button());
    expect(made.at(-1)?.cancel).not.toHaveBeenCalled();
    finish();
    pass(9);
    expect(plays()).toBe(5);
    enter(button());
    expect(plays()).toBe(6);
  });

  it("without an end, stops when its button is taken out of use, which tells nobody of a leave", () => {
    const { rerender } = render(inButton(<Icon repeat="infinite" />));
    act(() => triggerIntersection(icon(), true));
    enter(button());
    rerender(
      <button type="button" disabled>
        <Icon repeat="infinite" />
      </button>,
    );
    finish();
    pass(9);
    expect(plays()).toBe(1);
    // The pointer that never left counts for nothing later on either.
    rerender(inButton(<Icon repeat="infinite" />));
    enter(button());
    leave(button());
    finish();
    pass(9);
    expect(plays()).toBe(2);
  });

  it("ends when repeat is no longer endless", () => {
    const { rerender } = render(<Icon trigger="view" repeat="infinite" />);
    act(() => triggerIntersection(icon(), true));
    rerender(<Icon trigger="view" repeat={1} />);
    finish();
    pass(9);
    expect(plays()).toBe(1);
  });

  it("plays once when it comes into view", () => {
    render(<Icon trigger="view" />, { wrapper: StrictMode });
    enter(icon());
    expect(plays()).toBe(0);
    act(() => triggerIntersection(icon(), true));
    expect(plays()).toBe(1);
    finish();
    act(() => triggerIntersection(icon(), false));
    act(() => triggerIntersection(icon(), true));
    expect(plays()).toBe(1);
  });

  it("rests off screen and in a hidden tab, and goes on afterwards", () => {
    render(<Icon trigger="view" repeat="infinite" />);
    act(() => triggerIntersection(icon(), true));
    act(() => triggerIntersection(icon(), false));
    finish();
    pass(9);
    expect(plays()).toBe(1);
    act(() => triggerIntersection(icon(), true));
    expect(plays()).toBe(2);
    const hide = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    finish();
    pass(9);
    expect(plays()).toBe(2);
    hide.mockRestore();
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(plays()).toBe(3);
  });

  it("plays when playKey changes, and not when the page opens", () => {
    const { rerender } = render(<Icon trigger="none" playKey={Number.NaN} />, {
      wrapper: StrictMode,
    });
    rerender(<Icon trigger="none" playKey={Number.NaN} />);
    expect(plays()).toBe(0);
    rerender(<Icon trigger="none" playKey={1} />);
    expect(plays()).toBe(1);
  });

  it("is played and stopped from outside, and ends a movement before it stops", () => {
    const actions = createRef<IconMotionActions>();
    render(<Icon trigger="none" repeat="infinite" actionsRef={actions} />);
    act(() => triggerIntersection(icon(), true));
    act(() => actions.current?.play());
    finish();
    pass(0.6);
    expect(plays()).toBe(2);
    act(() => actions.current?.stop());
    expect(made.at(-1)?.cancel).not.toHaveBeenCalled();
    finish();
    pass(9);
    expect(plays()).toBe(2);
    // Between two movements it is over at once, and can be played again at once.
    act(() => actions.current?.play());
    finish();
    act(() => actions.current?.stop());
    act(() => actions.current?.play());
    expect(plays()).toBe(4);
    // Asked to go on before it has stopped.
    act(() => actions.current?.stop());
    act(() => actions.current?.play());
    finish();
    pass(0.6);
    expect(plays()).toBe(5);
  });

  it("plays nothing with reduced motion, and stops when that is asked for in the middle", () => {
    setReducedMotion(true);
    const actions = createRef<IconMotionActions>();
    const { rerender } = render(inButton(<Icon playKey={1} actionsRef={actions} />));
    enter(button());
    rerender(inButton(<Icon playKey={2} actionsRef={actions} />));
    act(() => actions.current?.play());
    expect(plays()).toBe(0);
    act(() => setReducedMotion(false));
    act(() => actions.current?.play());
    expect(plays()).toBe(1);
    act(() => setReducedMotion(true));
    for (const { cancel } of made) expect(cancel).toHaveBeenCalledOnce();
  });

  it("plays nothing at a speed of 0, and takes no nonsense for a number", () => {
    const { rerender } = render(<Icon speed={0} />);
    enter(icon());
    expect(plays()).toBe(0);
    rerender(<Icon speed={1} repeat={Number.NaN} rest={-1} />);
    enter(icon());
    finish();
    pass(9);
    expect(plays()).toBe(1);
  });

  it("cancels its movements when it unmounts, and begins no other", () => {
    const { unmount } = render(<Icon repeat={3} />);
    act(() => triggerIntersection(icon(), true));
    enter(icon());
    finish();
    pass(0.6);
    unmount();
    for (const { cancel } of made.slice(-2)) expect(cancel).toHaveBeenCalledOnce();
    pass(9);
    expect(plays()).toBe(2);
  });

  it("stands still with a new drawing, and goes on when only the array is new", () => {
    const { rerender } = render(<Icon />);
    enter(icon());
    rerender(<Icon parts={bell.map((part) => ({ ...part }))} />);
    expect(made[0]?.cancel).not.toHaveBeenCalled();
    rerender(<Icon parts={bell.slice(0, 1)} />);
    expect(made[0]?.cancel).toHaveBeenCalledOnce();
  });

  it("listens once in StrictMode, and not at all after it is gone", () => {
    const { unmount } = render(inButton(<Icon />), { wrapper: StrictMode });
    const found = button();
    enter(found);
    expect(plays()).toBe(1);
    unmount();
    enter(found);
    expect(plays()).toBe(1);
  });

  it("stands still where the browser can't animate", () => {
    Reflect.deleteProperty(Element.prototype, "animate");
    render(<Icon />);
    expect(() => enter(icon())).not.toThrow();
  });
});

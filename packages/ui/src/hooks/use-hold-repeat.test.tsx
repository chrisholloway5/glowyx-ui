import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseHoldRepeatOptions, useHoldRepeat } from "./use-hold-repeat.js";

const action = vi.fn<(count: number) => unknown>();

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  action.mockReset();
});

function HoldButton({
  onAction = action,
  ...options
}: UseHoldRepeatOptions & { onAction?: (count: number) => unknown }) {
  const holdProps = useHoldRepeat(onAction, options);
  return (
    <button type="button" {...holdProps} data-testid="hold">
      Add a guest
    </button>
  );
}

const draw = (ui: ReactNode = <HoldButton />) => {
  const view = render(ui, { wrapper: StrictMode });
  return { ...view, button: screen.getByTestId("hold") };
};
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

const finger = { pointerId: 2, pointerType: "touch", isPrimary: true, button: 0, buttons: 1 };
const mouse = { ...finger, pointerId: 1, pointerType: "mouse" };
const down = (element: Element, init: object = {}) =>
  fireEvent.pointerDown(element, { ...finger, ...init });
/** Letting go, and the click that browsers send after it. */
const up = (element: Element, init: object = {}) => {
  fireEvent.pointerUp(element, { ...finger, buttons: 0, ...init });
  return fireEvent.click(element, { detail: 1 });
};

describe("useHoldRepeat", () => {
  it("runs a short press once, in the click, and a key press once too", () => {
    const { button } = draw();
    down(button, mouse);
    wait(200);
    up(button, mouse);
    expect(action).toHaveBeenCalledTimes(1);
    expect(action).toHaveBeenNthCalledWith(1, 1);

    // From the keyboard, or from a screen reader.
    fireEvent.click(button, { detail: 0 });
    expect(action).toHaveBeenCalledTimes(2);
  });

  it("runs again and again while held, and each pause is a tenth shorter", () => {
    const { button } = draw();
    down(button);
    wait(399);
    expect(action).not.toHaveBeenCalled();
    wait(1);
    expect(action).toHaveBeenCalledTimes(1);
    // 120, then 108, then 97.2.
    wait(120);
    expect(action).toHaveBeenCalledTimes(2);
    wait(108);
    expect(action).toHaveBeenCalledTimes(3);
    wait(98);
    expect(action).toHaveBeenCalledTimes(4);
    expect(action).toHaveBeenNthCalledWith(4, 4);

    // It never stops on its own, and settles at the fastest pause.
    wait(5000);
    const before = action.mock.calls.length;
    expect(before).toBeGreaterThan(100);
    expect(action.mock.lastCall?.[0]).toBe(before);
    // Once it is at the fastest pause, a window of 3000 ms holds exactly 100 runs.
    wait(3000);
    expect(action.mock.calls.length).toBe(before + 100);
  });

  it("leaves out the click after a hold, and counts the next press again", () => {
    const { button } = draw();
    down(button);
    wait(400);
    expect(action).toHaveBeenCalledTimes(1);
    up(button);
    expect(action).toHaveBeenCalledTimes(1);

    down(button);
    wait(400);
    expect(action).toHaveBeenCalledTimes(2);
    expect(action).toHaveBeenNthCalledWith(2, 1);
    up(button);
    expect(action).toHaveBeenCalledTimes(2);
  });

  it("ends when it is let go outside, when the pointer leaves, when the window loses the focus, when it is disabled and when it unmounts", () => {
    const { button, unmount, rerender } = draw();

    down(button);
    wait(400);
    fireEvent.pointerUp(window, finger);
    wait(5000);
    expect(action).toHaveBeenCalledTimes(1);

    down(button);
    wait(400);
    fireEvent.pointerMove(window, { ...finger, clientX: 400, clientY: 0 });
    wait(5000);
    expect(action).toHaveBeenCalledTimes(2);

    down(button);
    wait(400);
    fireEvent.blur(window);
    wait(5000);
    expect(action).toHaveBeenCalledTimes(3);

    down(button);
    wait(400);
    rerender(<HoldButton disabled />);
    wait(5000);
    expect(action).toHaveBeenCalledTimes(4);
    fireEvent.click(button, { detail: 0 });
    expect(action).toHaveBeenCalledTimes(4);

    rerender(<HoldButton />);
    down(button);
    wait(400);
    expect(action).toHaveBeenCalledTimes(5);
    unmount();
    wait(5000);
    expect(action).toHaveBeenCalledTimes(5);
  });

  it("ends when the page is hidden and when the button leaves the page", () => {
    const { button, container } = draw();
    down(button);
    wait(400);
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    fireEvent(document, new Event("visibilitychange"));
    wait(5000);
    expect(action).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, "hidden", { value: false, configurable: true });

    down(button);
    wait(400);
    button.remove();
    wait(5000);
    expect(action).toHaveBeenCalledTimes(2);
    // Back where React left it, so that its clean-up finds it.
    container.appendChild(button);
  });

  it("stops when the action says false, and lets an error of it through", () => {
    const stop = vi.fn<(count: number) => unknown>(() => false);
    const { button, rerender } = draw(<HoldButton onAction={stop} />);
    down(button);
    wait(400);
    expect(stop).toHaveBeenCalledTimes(1);
    wait(5000);
    expect(stop).toHaveBeenCalledTimes(1);
    // Its click isn't one more.
    up(button);
    expect(stop).toHaveBeenCalledTimes(1);

    const boom = vi.fn(() => {
      throw new Error("no room");
    });
    rerender(<HoldButton onAction={boom} />);
    down(button);
    expect(() => wait(400)).toThrow("no room");
    wait(5000);
    expect(boom).toHaveBeenCalledTimes(1);
  });

  it("uses the newest action, and keeps the same functions at every render", () => {
    const first = vi.fn<(count: number) => unknown>();
    const second = vi.fn<(count: number) => unknown>();
    const { button, rerender } = draw(<HoldButton onAction={first} />);
    down(button);
    wait(400);
    expect(first).toHaveBeenCalledTimes(1);
    rerender(<HoldButton onAction={second} />);
    wait(120);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenNthCalledWith(1, 2);
    up(button);
  });

  it("is not for the right button, and holds back only a finger's menu", () => {
    const { button } = draw();
    down(button, { ...mouse, button: 2, buttons: 2 });
    wait(400);
    expect(action).not.toHaveBeenCalled();
    expect(fireEvent.contextMenu(button)).toBe(true);
    fireEvent.pointerUp(button, { ...mouse, button: 2, buttons: 0 });

    down(button, mouse);
    expect(fireEvent.contextMenu(button)).toBe(true);
    fireEvent.pointerUp(button, mouse);
    wait(100);
    expect(fireEvent.contextMenu(button)).toBe(true);

    down(button);
    wait(400);
    expect(fireEvent.contextMenu(button)).toBe(false);
    fireEvent.pointerUp(button, finger);
    // Windows sends it now.
    expect(fireEvent.contextMenu(button)).toBe(false);
    wait(100);
    expect(fireEvent.contextMenu(button)).toBe(true);
  });

  it("ends for the menu of the right button, which swallows the letting go", () => {
    const { button } = draw();
    down(button, mouse);
    wait(400);
    expect(action).toHaveBeenCalledTimes(1);
    expect(fireEvent.contextMenu(button)).toBe(true);
    wait(5000);
    expect(action).toHaveBeenCalledTimes(1);
  });

  it("ends when the pointer comes back without a button held, as after an alert", () => {
    const { button } = draw();
    down(button, mouse);
    wait(400);
    fireEvent.pointerMove(button, { ...mouse, button: -1 });
    wait(120);
    expect(action).toHaveBeenCalledTimes(2);
    fireEvent.pointerMove(button, { ...mouse, button: -1, buttons: 0 });
    wait(5000);
    expect(action).toHaveBeenCalledTimes(2);
    // Two buttons at once: the browser tells of the left one only with a move.
    down(button, mouse);
    wait(400);
    fireEvent.pointerMove(button, { ...mouse, button: 0, buttons: 2 });
    wait(5000);
    expect(action).toHaveBeenCalledTimes(3);
  });

  it("does nothing for a second finger", () => {
    const { button } = draw();
    down(button);
    wait(400);
    expect(action).toHaveBeenCalledTimes(1);
    down(button, { pointerId: 3, isPrimary: false });
    fireEvent.pointerUp(button, { ...finger, pointerId: 3, buttons: 0 });
    wait(120);
    // The second finger neither started a press nor ended this one.
    expect(action).toHaveBeenCalledTimes(2);
    up(button);
    wait(5000);
    expect(action).toHaveBeenCalledTimes(2);
  });

  it("gives its props on a server and works twice in StrictMode", () => {
    const html = renderToString(<HoldButton />);
    expect(html).toContain("Add a guest");
    expect(html).toContain("touch-action");

    const { button } = draw();
    down(button);
    wait(400);
    expect(action).toHaveBeenCalledTimes(1);
    up(button);
    expect(action).toHaveBeenCalledTimes(1);
  });
});

import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode } from "react";
import { createPortal } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseLongPressOptions, useLongPress } from "./use-long-press.js";

const hold = vi.fn();
const click = vi.fn();
const onStart = vi.fn();
const onCancel = vi.fn();

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  for (const mock of [hold, click, onStart, onCancel]) mock.mockReset();
});

function Row({
  children = "Photo",
  outer = false,
  ...options
}: UseLongPressOptions & { children?: ReactNode; outer?: boolean }) {
  const pressProps = useLongPress(hold, { onStart, onCancel, ...options });
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a stand-in for a row.
    // biome-ignore lint/a11y/useKeyWithClickEvents: the same.
    <div data-testid={outer ? "outer" : "row"} {...pressProps} onClick={click}>
      {children}
    </div>
  );
}

const draw = (ui: ReactNode = <Row />) => {
  const view = render(ui, { wrapper: StrictMode });
  return { ...view, row: screen.getByTestId("row") };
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

describe("useLongPress", () => {
  it("runs after the delay and swallows one click", () => {
    const { row } = draw();
    down(row);
    expect(onStart).toHaveBeenCalledTimes(1);
    wait(499);
    expect(hold).not.toHaveBeenCalled();
    wait(1);
    expect(hold).toHaveBeenCalledTimes(1);
    wait(3000);
    // Neither the row nor a link in it nor anything around hears of it.
    expect(up(row)).toBe(false);
    expect(click).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    fireEvent.click(row, { detail: 1 });
    expect(click).toHaveBeenCalledTimes(1);
  });

  it("leaves a click that isn't this press's alone", () => {
    const { row } = draw();
    down(row);
    wait(500);
    // From the keyboard, or a script.
    fireEvent.click(row, { detail: 0 });
    expect(click).toHaveBeenCalledTimes(1);
    fireEvent.pointerUp(row, finger);
    wait(100);
    fireEvent.click(row, { detail: 1 });
    expect(click).toHaveBeenCalledTimes(2);
  });

  it("lets a short press click", () => {
    const { row } = draw();
    down(row, mouse);
    wait(200);
    up(row, mouse);
    wait(1000);
    expect(click).toHaveBeenCalledTimes(1);
    expect(hold).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("is called off by moving away and by scrolling, not by a trembling hand", () => {
    const { row } = draw();
    down(row);
    fireEvent.pointerMove(row, { ...finger, clientX: 6, clientY: 6 });
    wait(500);
    expect(hold).toHaveBeenCalledTimes(1);
    up(row);

    down(row);
    fireEvent.pointerMove(row, { ...finger, clientY: 11 });
    expect(onCancel).toHaveBeenCalledTimes(1);
    fireEvent.pointerUp(row, finger);

    down(row);
    fireEvent.pointerCancel(row, finger);
    wait(500);
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(hold).toHaveBeenCalledTimes(1);
  });

  it("holds back the menu of a finger, and leaves the right button its own", () => {
    const { row } = draw();
    down(row, { ...mouse, button: 2, buttons: 2 });
    wait(500);
    expect(hold).not.toHaveBeenCalled();
    expect(fireEvent.contextMenu(row)).toBe(true);
    down(row, mouse);
    expect(fireEvent.contextMenu(row)).toBe(true);
    fireEvent.pointerUp(row, mouse);
    wait(100);

    down(row);
    wait(500);
    expect(fireEvent.contextMenu(row)).toBe(false);
    fireEvent.pointerUp(row, finger);
    // Windows sends it now.
    expect(fireEvent.contextMenu(row)).toBe(false);
    wait(100);
    expect(fireEvent.contextMenu(row)).toBe(true);
  });

  it("is called off by a second finger, another window and Escape, which takes the click too", () => {
    const { row } = draw();
    down(row);
    down(document.body, { pointerId: 3, isPrimary: false });
    down(row);
    fireEvent.blur(window);
    expect(onCancel).toHaveBeenCalledTimes(2);
    down(row);
    const key = createEvent.keyDown(row, { key: "Escape" });
    fireEvent(row, key);
    expect(key.defaultPrevented).toBe(true);
    wait(1000);
    up(row);
    expect(onCancel).toHaveBeenCalledTimes(3);
    expect(hold).not.toHaveBeenCalled();
    expect(click).not.toHaveBeenCalled();
  });

  it("runs nothing after it is unmounted, and stops when it is switched off", () => {
    const { row, unmount, rerender } = draw();
    down(row);
    rerender(<Row enabled={false} />);
    expect(onCancel).toHaveBeenCalledTimes(1);
    down(row);
    wait(500);
    rerender(<Row />);
    down(row);
    unmount();
    wait(500);
    expect(hold).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("leaves modifier keys, fields and what is drawn elsewhere alone; the innermost takes it", () => {
    draw(
      <Row outer>
        <Row>
          Photo
          <input aria-label="Name" />
          {createPortal(<p>In a dialog</p>, document.body)}
        </Row>
      </Row>,
    );
    down(screen.getByTestId("row"), { ...mouse, ctrlKey: true });
    down(screen.getByRole("textbox"));
    down(screen.getByText("In a dialog"));
    wait(500);
    expect(onStart).not.toHaveBeenCalled();
    down(screen.getByTestId("row"));
    wait(500);
    expect(hold).toHaveBeenCalledTimes(1);
  });
});

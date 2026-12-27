import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseDoublePressOptions, useDoublePress } from "./use-double-press.js";

const single = vi.fn();
const double = vi.fn();

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  single.mockReset();
  double.mockReset();
});

function Row({
  tag = "button",
  ...options
}: Partial<UseDoublePressOptions> & { tag?: "button" | "div" }) {
  const props = useDoublePress({ onPress: single, onDouble: double, ...options });
  const Tag = tag;
  return (
    <Tag data-testid="row" tabIndex={0} {...props}>
      Report <input aria-label="Name" />
    </Tag>
  );
}

let seen: ReturnType<typeof useDoublePress> | undefined;
function Stays() {
  const props = useDoublePress({ onDouble: () => {} });
  expect(seen ?? props).toBe(props);
  seen = props;
  return null;
}

const draw = (ui = <Row />) => render(ui, { wrapper: StrictMode });
const row = () => screen.getByTestId("row");
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const press = (x = 0, { moved = 0, ...init }: { moved?: number; ctrlKey?: boolean } = {}) => {
  const down = createEvent.pointerDown(row(), {});
  Object.defineProperties(down, { clientX: { value: x - moved }, clientY: { value: 0 } });
  fireEvent(row(), down);
  return fireEvent.click(row(), { detail: 1, clientX: x, clientY: 0, ...init });
};
const key = (init: object = {}) => fireEvent.keyDown(row(), { key: "Enter", ...init });
const calls = () => [single.mock.calls.length, double.mock.calls.length];

describe("useDoublePress", () => {
  it.each([
    ["close in time and place", 100, 5, [1, 1]],
    ["at the edges", 300, 24, [1, 1]],
    ["too late", 301, 0, [2, 0]],
    ["too far", 100, 25, [2, 0]],
  ])("counts two presses %s", (_, after, apart, expected) => {
    draw();
    press(0);
    wait(after);
    press(apart);
    expect(calls()).toEqual(expected);
  });

  it("counts a third press as a first", () => {
    draw();
    press();
    press();
    press();
    expect(calls()).toEqual([2, 1]);
  });

  it("with wait calls one or the other, never both", () => {
    draw(<Row wait />);
    press();
    wait(299);
    expect(calls()).toEqual([0, 0]);
    wait(1);
    expect(calls()).toEqual([1, 0]);
    press();
    press();
    wait(1000);
    expect(calls()).toEqual([1, 1]);
  });

  it("with wait lets the first of two far apart through at once", () => {
    draw(<Row wait />);
    press(0);
    press(200);
    expect(calls()).toEqual([1, 0]);
    wait(300);
    expect(calls()).toEqual([2, 0]);
  });

  it("doesn't count a drag", () => {
    draw();
    press(100, { moved: 60 });
    expect(calls()).toEqual([0, 0]);
  });

  it("leaves a press with Ctrl to the browser", () => {
    draw();
    press(0, { ctrlKey: true });
    expect(calls()).toEqual([0, 0]);
  });

  it("takes a click from the keyboard as one press, however fast", () => {
    draw();
    fireEvent.click(row(), { detail: 0 });
    fireEvent.click(row(), { detail: 0 });
    expect(calls()).toEqual([2, 0]);
  });

  it("calls onDouble for Shift+Enter, and stops the click that would follow", () => {
    draw();
    expect(key({ shiftKey: true })).toBe(false);
    expect(calls()).toEqual([0, 1]);
    // A button clicks by itself for Enter.
    expect(key()).toBe(true);
    expect(calls()).toEqual([0, 1]);
  });

  it("presses with Enter what doesn't click by itself", () => {
    draw(<Row tag="div" />);
    key();
    expect(calls()).toEqual([1, 0]);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    key({ repeat: true });
    key({ keyCode: 229 });
    expect(calls()).toEqual([1, 0]);
  });

  it("does nothing while disabled, and drops what was held back", () => {
    const view = draw(<Row wait />);
    press();
    view.rerender(<Row wait disabled />);
    wait(1000);
    press();
    key({ shiftKey: true });
    expect(calls()).toEqual([0, 0]);
  });

  it("drops what was held back when it goes", () => {
    const view = draw(<Row wait />);
    press();
    view.unmount();
    wait(1000);
    expect(calls()).toEqual([0, 0]);
  });

  it("gives the same functions at every draw, and keeps a finger from enlarging", () => {
    const view = render(<Stays />);
    view.rerender(<Stays />);
    expect(seen?.style.touchAction).toBe("manipulation");
  });
});

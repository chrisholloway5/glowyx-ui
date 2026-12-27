import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { createPortal } from "react-dom";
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

/** A row with a checkbox, a button and what it has opened elsewhere on the page. */
function Full() {
  const props = useDoublePress({ onPress: single, onDouble: double });
  return (
    <div data-testid="row" {...props}>
      <span>Report</span>
      <label>
        <input type="checkbox" /> <span>Choose</span>
      </label>
      <button type="button">
        <span>Delete</span>
      </button>
      {createPortal(<p>Really?</p>, document.body)}
    </div>
  );
}

/** Its element stands in a link. */
function Linked() {
  const props = useDoublePress({ onPress: single, onDouble: double });
  return (
    <a href="#report">
      <span data-testid="row" {...props}>
        Report
      </span>
    </a>
  );
}

/** One call for two rows. */
function Two() {
  const props = useDoublePress({ onPress: single, onDouble: double });
  return (
    <>
      <button type="button" {...props}>
        One
      </button>
      <button type="button" {...props}>
        Two
      </button>
    </>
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
const press = (x = 0, { moved = 0 } = {}) => {
  const down = createEvent.pointerDown(row(), {});
  Object.defineProperties(down, { clientX: { value: x - moved }, clientY: { value: 0 } });
  fireEvent(row(), down);
  return fireEvent.click(row(), { detail: 1, clientX: x, clientY: 0 });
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

  it("with wait gives a press after a double press its whole time", () => {
    draw(<Row wait />);
    press();
    wait(100);
    press();
    wait(100);
    press();
    wait(299);
    expect(calls()).toEqual([0, 1]);
    wait(1);
    expect(calls()).toEqual([1, 1]);
  });

  it("with wait keeps the order when a key comes after a press", () => {
    draw(<Row tag="div" wait />);
    press();
    // A click by a screen reader, then Enter.
    fireEvent.click(row(), { detail: 0 });
    expect(calls()).toEqual([2, 0]);
    press();
    key();
    expect(calls()).toEqual([4, 0]);
    wait(1000);
    expect(calls()).toEqual([4, 0]);
  });

  it("counts on an element that stands in a link", () => {
    draw(<Linked />);
    press();
    press();
    expect(calls()).toEqual([1, 1]);
  });

  it("doesn't take presses on two elements for one double press", () => {
    draw(<Two />);
    fireEvent.click(screen.getByText("One"), { detail: 1 });
    fireEvent.click(screen.getByText("Two"), { detail: 2 });
    expect(calls()).toEqual([2, 0]);
  });

  it("leaves a press to the control inside that it is on", () => {
    draw(<Full />);
    // A press on a label clicks its checkbox as well: two clicks at one place.
    fireEvent.click(screen.getByText("Choose"), { detail: 1 });
    expect(screen.getByRole("checkbox")).toHaveProperty("checked", true);
    const inner = screen.getByText("Delete");
    fireEvent.click(inner, { detail: 1 });
    fireEvent.click(inner, { detail: 2 });
    // Enter on it.
    fireEvent.click(inner, { detail: 0 });
    fireEvent.keyDown(inner.closest("button") as Element, { key: "Enter", shiftKey: true });
    expect(calls()).toEqual([0, 0]);
    fireEvent.click(screen.getByText("Report"), { detail: 1 });
    expect(calls()).toEqual([1, 0]);
  });

  it("hears nothing of a dialog that was opened from inside", () => {
    draw(<Full />);
    fireEvent.click(screen.getByText("Really?"), { detail: 1 });
    fireEvent.click(screen.getByText("Really?"), { detail: 2 });
    fireEvent.keyDown(screen.getByText("Really?"), { key: "Enter", shiftKey: true });
    expect(calls()).toEqual([0, 0]);
  });

  it("leaves alone what somebody else has taken", () => {
    draw();
    const take = (event: Event) => event.preventDefault();
    row().addEventListener("click", take);
    row().addEventListener("keydown", take);
    press();
    press();
    key({ shiftKey: true });
    expect(calls()).toEqual([0, 0]);
  });

  it("with wait still says which element was pressed", () => {
    const names: string[] = [];
    draw(<Row wait onPress={(event) => names.push(event.currentTarget.dataset.testid ?? "")} />);
    press();
    wait(300);
    expect(names).toEqual(["row"]);
  });

  it("doesn't count a drag", () => {
    draw();
    press(100, { moved: 60 });
    expect(calls()).toEqual([0, 0]);
    // A click that no pointer went down for has nothing to do with the drag before.
    press(0);
    wait(1000);
    fireEvent.click(row(), { detail: 1, clientX: 100 });
    expect(calls()).toEqual([2, 0]);
  });

  it.each(["ctrlKey", "metaKey", "altKey", "shiftKey"])(
    "leaves a press with %s to the browser",
    (held) => {
      draw(<Row tag="div" />);
      fireEvent.click(row(), { detail: 1, [held]: true });
      if (held !== "shiftKey") key({ [held]: true });
      expect(calls()).toEqual([0, 0]);
    },
  );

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
    // Held, it isn't two presses again, and the button isn't clicked either.
    expect(key({ shiftKey: true, repeat: true })).toBe(false);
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
    key({ isComposing: true });
    key({ key: "a" });
    expect(calls()).toEqual([1, 0]);
  });

  it("does nothing while disabled, and drops what was held back", () => {
    const view = draw(<Row wait />);
    press();
    view.rerender(<Row wait disabled />);
    wait(1000);
    press();
    key({ shiftKey: true });
    wait(1000);
    expect(calls()).toEqual([0, 0]);
    // Neither comes back when it is on again.
    view.rerender(<Row wait />);
    press();
    view.rerender(<Row wait disabled />);
    expect(vi.getTimerCount()).toBe(0);
    view.rerender(<Row wait />);
    press();
    expect(calls()).toEqual([0, 0]);
    wait(300);
    expect(calls()).toEqual([1, 0]);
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

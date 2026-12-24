import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type UseConfirmPressOptions,
  type UseConfirmPressReturn,
  useConfirmPress,
} from "./use-confirm-press.js";

const onConfirm = vi.fn();
let hook: UseConfirmPressReturn;
/** What the page has to do in each render. */
let work = () => {};

function Delete({ tag = "a", ...options }: Partial<UseConfirmPressOptions> & { tag?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  hook = useConfirmPress(ref, { onConfirm, ...options });
  work();
  return (
    <>
      <button
        key={tag}
        ref={ref}
        type="button"
        disabled={options.disabled}
        onClick={hook.press}
        data-testid="button"
      >
        {hook.armed ? "Press again to delete" : "Delete"}
      </button>
      <button type="button">Keep</button>
    </>
  );
}

const button = () => screen.getByTestId("button");
const press = () => fireEvent.click(button());
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const armed = () => expect(button()).toHaveTextContent("Press again to delete");
const atRest = () => expect(button()).toHaveTextContent(/^Delete$/);

describe("useConfirmPress", () => {
  beforeEach(() => {
    onConfirm.mockClear();
    work = () => {};
    vi.useFakeTimers({ toFake: ["performance", "setTimeout", "clearTimeout"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("only arms with two presses 200 ms apart", () => {
    render(<Delete />);
    press();
    pass(200);
    press();
    armed();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("confirms once with two presses 600 ms apart, and is at rest again", () => {
    render(<Delete />);
    press();
    armed();
    pass(600);
    press();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    atRest();
  });

  it("takes a row of quick taps for one, however long it goes on", () => {
    render(<Delete />);
    for (let tap = 0; tap < 8; tap++) {
      press();
      pass(200);
    }
    armed();
    expect(onConfirm).not.toHaveBeenCalled();
    pass(300);
    press();
    // And the second tap of the press that confirms doesn't arm it anew.
    pass(80);
    press();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    atRest();
  });

  it("confirms once for two presses in the same frame", () => {
    render(<Delete />);
    press();
    pass(600);
    act(() => {
      hook.press();
      hook.press();
    });
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("counts from when the question came up, on a page that is slow to show it", () => {
    render(<Delete />);
    work = () => vi.advanceTimersByTime(600);
    press();
    press();
    armed();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("is never disarmed by time alone", () => {
    render(<Delete />);
    press();
    pass(3_600_000);
    armed();
    expect(vi.getTimerCount()).toBe(0);
    press();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["Escape", () => fireEvent.keyDown(button(), { key: "Escape" })],
    ["a press elsewhere", () => fireEvent.pointerDown(screen.getByText("Keep"))],
    ["the focus leaving", () => act(() => button().blur())],
    // Safari doesn't focus what is clicked.
    ["the focus coming to something else", () => act(() => screen.getByText("Keep").focus())],
    ["reset", () => act(() => hook.reset())],
  ])("goes back to rest with %s, and can be armed again at once", (what, act) => {
    render(<Delete />);
    if (what === "the focus leaving") button().focus();
    press();
    armed();
    act();
    atRest();
    press();
    armed();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("stays armed when another window has the focus for a while", () => {
    render(<Delete />);
    button().focus();
    press();
    // The document keeps its active element then.
    fireEvent.focusOut(button());
    armed();
  });

  it("stays armed for other keys and for a press on itself", () => {
    render(<Delete />);
    press();
    fireEvent.keyDown(button(), { key: "Tab" });
    fireEvent.keyDown(button(), { key: "Escape", isComposing: true });
    fireEvent.pointerDown(button().firstChild ?? button());
    fireEvent.pointerDown(button());
    armed();
  });

  it("keeps Escape from the dialog around it only while it is armed", () => {
    const onKeyDown = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog
      <div onKeyDown={onKeyDown}>
        <Delete />
      </div>,
    );
    press();
    fireEvent.keyDown(button(), { key: "Escape" });
    expect(onKeyDown).not.toHaveBeenCalled();
    fireEvent.keyDown(button(), { key: "Escape" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it("resets when it is disabled while armed, and does nothing until it isn't", () => {
    const { rerender } = render(<Delete />);
    press();
    rerender(<Delete disabled />);
    atRest();
    act(() => {
      hook.press();
      hook.arm();
    });
    rerender(<Delete />);
    atRest();
    press();
    armed();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("resets when another button takes the place of the one that was pressed", () => {
    const { rerender } = render(<Delete tag="first" />);
    press();
    armed();
    rerender(<Delete tag="second" />);
    atRest();
  });

  it("can be armed by a gesture of the caller's own", () => {
    render(<Delete />);
    act(() => hook.arm());
    armed();
    press();
    expect(onConfirm).not.toHaveBeenCalled();
    pass(500);
    act(() => hook.arm());
    press();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("takes a wait of its own, and the newest onConfirm", () => {
    const later = vi.fn();
    const { rerender } = render(<Delete wait={1000} />);
    press();
    pass(900);
    press();
    pass(1000);
    rerender(<Delete wait={1000} onConfirm={later} />);
    press();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(later).toHaveBeenCalledTimes(1);
  });

  it("gives the same functions at every render, and works in StrictMode and on a server", () => {
    const { rerender, unmount } = render(<Delete />, { wrapper: StrictMode });
    const { arm, press: tap, reset } = hook;
    rerender(<Delete wait={1} />);
    expect(hook).toMatchObject({ arm, press: tap, reset });
    press();
    pass(600);
    press();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    press();
    unmount();
    expect(() => fireEvent.keyDown(document.body, { key: "Escape" })).not.toThrow();
    expect(renderToString(<Delete />)).toContain("Delete");
  });
});

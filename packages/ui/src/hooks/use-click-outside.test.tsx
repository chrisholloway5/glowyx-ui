import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, StrictMode, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseClickOutsideOptions, useClickOutside } from "./use-click-outside.js";

const onOutside = vi.fn();

function Panel({
  children,
  spread = true,
  ...options
}: UseClickOutsideOptions & { children?: ReactNode; spread?: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  // Written in the render on purpose: a new list each time.
  const insideProps = useClickOutside([panel, trigger], onOutside, options);
  return (
    <>
      <button type="button" ref={trigger}>
        Trigger
      </button>
      <div ref={panel} {...(spread ? insideProps : {})}>
        <button type="button">Inside</button>
        {children}
        {createPortal(<button type="button">In a popup</button>, document.body)}
      </div>
      <button type="button">Outside</button>
      <input aria-label="Field" />
      <p data-toast="">Saved</p>
    </>
  );
}

function Vanishing() {
  const [there, setThere] = useState(true);
  return there ? (
    <button type="button" onPointerDown={() => setThere(false)}>
      Remove me
    </button>
  ) : null;
}

/** Opens at the first touch, as menus do, and draws nothing before. */
function Opener() {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  useClickOutside(ref, onOutside, { enabled: open });
  return (
    <>
      <button type="button" onPointerDown={() => setOpen(true)}>
        Open
      </button>
      {open && <p ref={ref}>Panel</p>}
    </>
  );
}

function Unmounted() {
  useClickOutside(useRef<HTMLDivElement>(null), onOutside);
  return null;
}

const at = (clientX: number, clientY = 0, init: PointerEventInit = {}) => ({
  clientX,
  clientY,
  pointerId: 1,
  isPrimary: true,
  ...init,
});

beforeEach(() => {
  onOutside.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useClickOutside", () => {
  it("calls once for a press outside, and not for one inside", async () => {
    const user = userEvent.setup();
    render(<Panel />, { wrapper: StrictMode });
    await user.click(screen.getByText("Inside"));
    await user.click(screen.getByText("Trigger"));
    expect(onOutside).not.toHaveBeenCalled();
    await user.click(screen.getByText("Outside"));
    expect(onOutside).toHaveBeenCalledTimes(1);
    expect(onOutside.mock.calls[0]?.[0]).toMatchObject({ type: "pointerup" });
    await user.click(document.body);
    expect(onOutside).toHaveBeenCalledTimes(2);
  });

  it("calls with the click, or soon after when none comes", () => {
    vi.useFakeTimers();
    render(<Panel />);
    const outside = screen.getByText("Outside");
    fireEvent.pointerDown(outside, at(5));
    fireEvent.pointerUp(outside, at(5));
    expect(onOutside).not.toHaveBeenCalled();
    fireEvent.click(outside);
    expect(onOutside).toHaveBeenCalledTimes(1);

    fireEvent.pointerDown(outside, at(5));
    fireEvent.pointerUp(outside, at(5));
    vi.advanceTimersByTime(100);
    expect(onOutside).toHaveBeenCalledTimes(2);
    fireEvent.click(outside);
    expect(onOutside).toHaveBeenCalledTimes(2);
  });

  it("counts a right press at its menu", () => {
    render(<Panel />);
    const outside = screen.getByText("Outside");
    fireEvent.pointerDown(outside, at(5, 0, { button: 2 }));
    fireEvent.contextMenu(outside);
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("isn't stopped by who stops the event", async () => {
    const user = userEvent.setup();
    render(<Panel />);
    const outside = screen.getByText("Outside");
    for (const type of ["pointerdown", "pointerup", "click"]) {
      outside.addEventListener(type, (event) => event.stopPropagation());
    }
    await user.click(outside);
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("lets a touch scroll, and two fingers pinch", () => {
    vi.useFakeTimers();
    render(<Panel />);
    const outside = screen.getByText("Outside");
    fireEvent.pointerDown(outside, at(5));
    fireEvent.pointerCancel(outside, at(5));

    fireEvent.pointerDown(outside, at(5));
    fireEvent.pointerDown(outside, at(90, 0, { pointerId: 2, isPrimary: false }));
    fireEvent.pointerUp(outside, at(90, 0, { pointerId: 2, isPrimary: false }));
    fireEvent.pointerUp(outside, at(5));
    vi.runAllTimers();
    expect(onOutside).not.toHaveBeenCalled();
  });

  it("lets people select text across the border, and drag outside", () => {
    vi.useFakeTimers();
    render(<Panel />);
    const outside = screen.getByText("Outside");
    fireEvent.pointerDown(screen.getByText("Inside"), at(5));
    fireEvent.pointerUp(outside, at(6));
    fireEvent.click(document.body);
    fireEvent.pointerDown(outside, at(5));
    fireEvent.pointerUp(outside, at(5, 10));
    fireEvent.pointerDown(outside, at(5));
    fireEvent.pointerUp(screen.getByText("Inside"), at(6));
    vi.runAllTimers();
    expect(onOutside).not.toHaveBeenCalled();
    fireEvent.pointerDown(outside, at(5));
    fireEvent.pointerUp(outside, at(5, 9));
    vi.runAllTimers();
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("counts an element that removes itself as inside", async () => {
    const user = userEvent.setup();
    render(
      <Panel spread={false}>
        <Vanishing />
      </Panel>,
    );
    const gone = screen.getByText("Remove me");
    await user.click(gone);
    expect(gone).not.toBeInTheDocument();
    expect(onOutside).not.toHaveBeenCalled();
  });

  it("counts a popup from inside as inside, with insideProps", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Panel />);
    await user.click(screen.getByText("In a popup"));
    expect(onOutside).not.toHaveBeenCalled();
    rerender(<Panel spread={false} />);
    await user.click(screen.getByText("In a popup"));
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("doesn't hear the press that opened it", async () => {
    const user = userEvent.setup();
    render(<Opener />);
    await user.click(screen.getByText("Open"));
    expect(screen.getByText("Panel")).toBeInTheDocument();
    expect(onOutside).not.toHaveBeenCalled();
    await user.click(document.body);
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("is silent while there is nothing to be outside of, and when it is off", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Unmounted />);
    await user.click(document.body);
    unmount();
    render(<Panel enabled={false} />);
    await user.click(document.body);
    expect(onOutside).not.toHaveBeenCalled();
  });

  it("leaves out what ignore names", async () => {
    const user = userEvent.setup();
    render(<Panel ignore="[data-toast]" focus />);
    await user.click(screen.getByText("Saved"));
    expect(onOutside).not.toHaveBeenCalled();
  });

  it("leaves no timer when it goes in the middle of a press", () => {
    vi.useFakeTimers();
    const { unmount } = render(<Panel />);
    fireEvent.pointerDown(document.body, at(5));
    fireEvent.pointerUp(document.body, at(5));
    unmount();
    vi.runAllTimers();
    expect(onOutside).not.toHaveBeenCalled();
  });

  it("renders on a server", () => {
    expect(renderToString(<Unmounted />)).toBe("");
  });
});

describe("useClickOutside with focus", () => {
  it("calls when the focus leaves for something outside, not before", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Panel />);
    act(() => screen.getByText("Inside").focus());
    await user.tab();
    expect(screen.getByText("Outside")).toHaveFocus();
    expect(onOutside).not.toHaveBeenCalled();
    rerender(<Panel focus />);
    act(() => screen.getByText("Trigger").focus());
    await user.tab();
    expect(screen.getByText("Inside")).toHaveFocus();
    expect(onOutside).not.toHaveBeenCalled();
    await user.tab();
    expect(onOutside).toHaveBeenCalledTimes(1);
    expect(onOutside.mock.calls[0]?.[0]).toMatchObject({ type: "focusin" });
    await user.tab();
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("counts the focus in a popup from inside as inside", () => {
    render(<Panel focus />);
    act(() => screen.getByText("Inside").focus());
    act(() => screen.getByText("In a popup").focus());
    expect(onOutside).not.toHaveBeenCalled();
    act(() => screen.getByText("Outside").focus());
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("calls once for a press that takes the focus along", async () => {
    const user = userEvent.setup();
    render(<Panel focus />);
    await user.click(screen.getByText("Inside"));
    await user.click(screen.getByLabelText("Field"));
    expect(screen.getByLabelText("Field")).toHaveFocus();
    expect(onOutside).toHaveBeenCalledTimes(1);
    expect(onOutside.mock.calls[0]?.[0]).toMatchObject({ type: "pointerup" });
  });

  it("still tells of the focus when the press became a drag", () => {
    render(<Panel focus />);
    act(() => screen.getByText("Inside").focus());
    const field = screen.getByLabelText("Field");
    fireEvent.pointerDown(field, at(5));
    act(() => field.focus());
    expect(onOutside).not.toHaveBeenCalled();
    fireEvent.pointerUp(field, at(80));
    expect(onOutside).toHaveBeenCalledTimes(1);
    expect(onOutside.mock.calls[0]?.[0]).toMatchObject({ type: "focusin" });
  });
});

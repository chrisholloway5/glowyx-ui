import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UsePointerDragOptions, usePointerDrag } from "./use-pointer-drag.js";

type Options = Partial<UsePointerDragOptions> & { dir?: "ltr" | "rtl" };

const onStart = vi.fn();
const onMove = vi.fn();
const onEnd = vi.fn();

function Area({ dir = "ltr", ...options }: Options) {
  const dragProps = usePointerDrag({ onStart, onMove, onEnd, ...options });
  return <div data-testid="area" {...dragProps} style={{ ...dragProps.style, direction: dir }} />;
}

function Crop({ inner }: { inner: () => void }) {
  const outer = usePointerDrag({ onMove });
  const corner = usePointerDrag({ onMove: inner });
  return (
    <div {...outer}>
      <div data-testid="corner" {...corner} />
    </div>
  );
}

function Level() {
  const [level, setLevel] = useState(0);
  const dragProps = usePointerDrag({
    onStart: () => screen.getByRole("slider").focus(),
    onMove: ({ x }) => setLevel(x),
  });
  return (
    <div data-testid="area" {...dragProps}>
      <input type="range" max={1} step="any" value={level} onChange={() => {}} />
    </div>
  );
}

const area = () => screen.getByTestId("area");

const pointer = (
  type: "down" | "move" | "up" | "cancel",
  [x, y]: readonly [number, number] = [0, 0],
  init: PointerEventInit = {},
  target: Element = area(),
) =>
  fireEvent(
    target,
    new PointerEvent(`pointer${type}`, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      isPrimary: true,
      button: type === "move" ? -1 : 0,
      buttons: type === "up" ? 0 : 1,
      pointerType: "mouse",
      pressure: 0.5,
      clientX: x,
      clientY: y,
      ...init,
    }),
  );

const last = (fn: typeof onMove) => fn.mock.lastCall?.[0];
const at = (x: number, y: number) => expect.objectContaining({ x, y });

/** jsdom lays nothing out: 200 by 100, from 50, 20. */
const box = { left: 50, top: 20, width: 200, height: 100 };
beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(box, { left: 50, top: 20, width: 200, height: 100 });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    () => new DOMRect(box.left, box.top, box.width, box.height),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("usePointerDrag", () => {
  it("gives fractions of the box, from 0 to 1 also outside it", () => {
    render(<Area />);
    pointer("down", [100, 45]);
    expect(onStart).toHaveBeenCalledExactlyOnceWith(at(0.25, 0.25));
    pointer("move", [50, 20]);
    expect(last(onMove)).toEqual(at(0, 0));
    pointer("move", [250, 120]);
    expect(last(onMove)).toEqual(at(1, 1));
    pointer("move", [-400, 900]);
    expect(last(onMove)).toEqual(at(0, 1));
    pointer("up", [150, 70]);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ x: 0.5, y: 0.5, canceled: false }),
    );
  });

  it("says where a plain click was, through onMove too", () => {
    render(<Area />);
    pointer("down", [150, 70]);
    pointer("up", [150, 70]);
    expect(onMove).toHaveBeenCalledExactlyOnceWith(at(0.5, 0.5));
  });

  it("hands on the pointer's kind, its pressure and the event", () => {
    render(<Area />);
    pointer("down", [150, 70], { pointerType: "pen", pressure: 0.75 });
    expect(last(onStart)).toMatchObject({ pointerType: "pen", pressure: 0.75 });
    expect(last(onStart).event.type).toBe("pointerdown");
  });

  it("is mirrored from right to left, sideways only", () => {
    render(<Area dir="rtl" />);
    pointer("down", [100, 45]);
    expect(last(onStart)).toEqual(at(0.75, 0.25));
  });

  it("follows the box when the page moves or grows under the hand", () => {
    render(<Area />);
    pointer("down", [150, 70]);
    box.left = 150;
    box.width = 100;
    pointer("move", [175, 70]);
    expect(last(onMove)).toEqual(at(0.25, 0.5));
  });

  it("gives 0 for a box without a size", () => {
    render(<Area />);
    box.width = 0;
    box.height = 0;
    pointer("down", [150, 70]);
    expect(last(onMove)).toEqual(at(0, 0));
  });

  it("ignores a second pointer", () => {
    render(<Area />);
    pointer("down", [150, 70]);
    pointer("down", [60, 30], { pointerId: 2, isPrimary: false });
    pointer("move", [60, 30], { pointerId: 2 });
    pointer("up", [60, 30], { pointerId: 2 });
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("ignores other buttons, and Ctrl with a click only on a Mac", () => {
    render(<Area />);
    pointer("down", [150, 70], { button: 2, buttons: 2 });
    const platform = vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    pointer("down", [150, 70], { ctrlKey: true });
    expect(onStart).not.toHaveBeenCalled();
    platform.mockReturnValue("Win32");
    pointer("down", [150, 70], { ctrlKey: true });
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it("ends when the left button is let go while another is held", () => {
    render(<Area />);
    pointer("down", [150, 70]);
    pointer("move", [170, 70], { button: 0, buttons: 2 });
    expect(last(onEnd)).toMatchObject({ x: 0.6, canceled: false });
  });

  it("ends canceled, where it was last, when the button was let go unseen", () => {
    render(<Area />);
    pointer("down", [150, 70]);
    pointer("move", [70, 30], { buttons: 0 });
    expect(last(onEnd)).toMatchObject({ x: 0.5, y: 0.5, canceled: true });
    expect(onMove).toHaveBeenCalledTimes(1);
  });

  it("ends canceled once when the pointer is taken away", () => {
    render(<Area />);
    pointer("down", [150, 70]);
    pointer("cancel");
    fireEvent(area(), new PointerEvent("lostpointercapture", { bubbles: true, pointerId: 1 }));
    pointer("move", [60, 30]);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ x: 0.5, y: 0.5, canceled: true }),
    );
    expect(onMove).toHaveBeenCalledTimes(1);

    pointer("down", [150, 70]);
    fireEvent(area(), new PointerEvent("lostpointercapture", { bubbles: true, pointerId: 1 }));
    expect(onEnd).toHaveBeenCalledTimes(2);
  });

  it("ends canceled on Escape, and keeps the key from the dialog around it", () => {
    const dialog = vi.fn();
    document.addEventListener("keydown", dialog);
    render(<Area />);
    pointer("down", [150, 70]);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(last(onEnd)).toMatchObject({ canceled: true });
    expect(dialog).not.toHaveBeenCalled();
    pointer("up", [60, 30]);
    expect(onEnd).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(dialog).toHaveBeenCalledTimes(1);
    document.removeEventListener("keydown", dialog);
  });

  it("starts anew when the same pointer comes down again", () => {
    render(<Area />);
    pointer("down", [150, 70]);
    pointer("down", [60, 70]);
    expect(last(onEnd)).toMatchObject({ x: 0.5, canceled: true });
    expect(onStart).toHaveBeenCalledTimes(2);
    pointer("up", [60, 70]);
    expect(last(onEnd)).toMatchObject({ canceled: false });
  });

  it("goes on when what is inside loses the finger to the element", () => {
    render(<Area />);
    // jsdom knows no capture. A finger belongs to the child that it touches at first.
    const has = vi.fn(() => true);
    Object.assign(area(), {
      setPointerCapture: () => {},
      releasePointerCapture: () => {},
      hasPointerCapture: has,
    });
    const lose = () =>
      fireEvent(area(), new PointerEvent("lostpointercapture", { bubbles: true, pointerId: 1 }));
    pointer("down", [150, 70]);
    lose();
    expect(onEnd).not.toHaveBeenCalled();
    has.mockReturnValue(false);
    lose();
    expect(last(onEnd)).toMatchObject({ canceled: true });
  });

  it.each(["move", "up"] as const)(
    "ends canceled at the first %s after it was taken out",
    (type) => {
      const { container } = render(<Area />);
      pointer("down", [150, 70]);
      const gone = area();
      gone.remove();
      pointer(type, [60, 30], {}, document.body);
      expect(onEnd).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ x: 0.5, y: 0.5, canceled: true }),
      );
      // React takes it away itself in the end, and has to find it.
      container.append(gone);
    },
  );

  it("marks the element while it is dragged", () => {
    render(<Area />);
    pointer("down", [150, 70]);
    expect(area()).toHaveAttribute("data-dragging");
    pointer("up", [150, 70]);
    expect(area()).not.toHaveAttribute("data-dragging");
  });

  it("lets go when it is disabled, and does nothing after that", () => {
    const { rerender } = render(<Area />);
    pointer("down", [150, 70]);
    rerender(<Area disabled />);
    expect(last(onEnd)).toMatchObject({ canceled: true });
    pointer("down", [150, 70]);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(area().style.touchAction).toBe("");
  });

  it("calls the functions of the latest render", () => {
    const { rerender } = render(<Area />);
    pointer("down", [150, 70]);
    const next = vi.fn();
    rerender(<Area onMove={next} />);
    pointer("move", [60, 30]);
    expect(next).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledTimes(1);
  });

  it("ends the drag and leaves no listener after unmount", () => {
    const targets = [window, document, Element.prototype];
    const added = targets.map((target) => vi.spyOn(target, "addEventListener"));
    const removed = targets.map((target) => vi.spyOn(target, "removeEventListener"));
    const { unmount } = render(<Area />);
    for (const spy of added) spy.mockClear();
    pointer("down", [150, 70]);
    const listening = added.flatMap((spy) => spy.mock.calls.map(([type]) => type));
    expect(listening).toContain("pointermove");
    unmount();
    expect(last(onEnd)).toMatchObject({ canceled: true });
    const gone = removed.flatMap((spy) => spy.mock.calls.map(([type]) => type));
    expect(gone).toEqual(expect.arrayContaining(listening));
    pointer("move", [60, 30], {}, document.body);
    expect(onMove).toHaveBeenCalledTimes(1);
  });

  it("leaves the page to a finger along the other axis, unless it is told to claim it", () => {
    const { rerender } = render(<Area />);
    const touch = () => area().style.touchAction;
    expect(touch()).toBe("none");
    rerender(<Area axis="x" />);
    expect(touch()).toBe("pan-y pinch-zoom");
    rerender(<Area axis="y" />);
    expect(touch()).toBe("pan-x pinch-zoom");
    rerender(<Area axis="x" touch="claim" />);
    expect(touch()).toBe("none");
  });

  it("lets the inner of two areas have the pointer", () => {
    const inner = vi.fn();
    render(<Crop inner={inner} />);
    pointer("down", [150, 70], {}, screen.getByTestId("corner"));
    expect(inner).toHaveBeenCalledTimes(1);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("keeps the focus that onStart gives to a control inside", async () => {
    render(<Level />);
    await act(() =>
      userEvent.pointer([
        { keys: "[MouseLeft>]", target: area(), coords: { x: 100, y: 70, clientX: 100 } },
        { target: area(), coords: { clientX: 200 } },
        { keys: "[/MouseLeft]", target: area() },
      ]),
    );
    expect(screen.getByRole("slider")).toHaveFocus();
  });
});

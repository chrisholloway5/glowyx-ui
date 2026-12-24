import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { type ComponentType, type ReactNode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseResizeHandleOptions, useResizeHandle } from "./use-resize-handle.js";

/** Hides a tree and keeps its state. React 18 has none. */
const Activity = (
  React as { Activity?: ComponentType<{ mode: "visible" | "hidden"; children: ReactNode }> }
).Activity;

type Options = Partial<Omit<UseResizeHandleOptions, "size">>;

function Split({
  start = 200,
  dir = "ltr",
  fixed = false,
  onResizeEnd,
  ...options
}: Options & { start?: number; dir?: "ltr" | "rtl"; fixed?: boolean }) {
  const [size, setSize] = useState(start);
  const { handleProps, dragging } = useResizeHandle({
    size,
    min: 100,
    max: 400,
    controls: "list",
    onResizeEnd: (next) => {
      if (!fixed) setSize(next);
      onResizeEnd?.(next);
    },
    ...options,
  });
  const dimension = options.orientation === "horizontal" ? "height" : "width";
  return (
    <>
      <div id="list" data-testid="pane" style={{ [dimension]: size }} />
      <hr {...handleProps} aria-label="Width of the list" style={{ direction: dir }} />
      <output>{dragging ? "dragging" : "still"}</output>
    </>
  );
}

/** Gets its size from outside. */
function Pane({ size }: { size: number }) {
  const { handleProps } = useResizeHandle({ size, max: 400, controls: "list" });
  return (
    <>
      <div id="list" data-testid="pane" style={{ width: size }} />
      <hr {...handleProps} aria-label="Width of the list" />
    </>
  );
}

const handle = () => screen.getByRole("separator");
const pane = () => screen.getByTestId("pane");
const now = () => Number(handle().getAttribute("aria-valuenow"));
const press = (key: string, init = {}) => fireEvent.keyDown(handle(), { key, ...init });
const frame = () => act(() => vi.advanceTimersByTime(16));

const pointer = (type: "down" | "move" | "up" | "cancel", at = 0, init = {}) =>
  fireEvent(
    handle(),
    new PointerEvent(`pointer${type}`, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX: at,
      clientY: at,
      ...init,
    }),
  );
const clickIt = () => {
  pointer("down", 200);
  pointer("move", 201);
  pointer("up", 201);
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useResizeHandle", () => {
  it("is a separator with the size of its pane", () => {
    render(<Split />);
    expect(handle()).toHaveAttribute("aria-orientation", "vertical");
    expect(handle()).toHaveAttribute("aria-controls", "list");
    expect(handle()).toHaveAttribute("aria-valuemin", "100");
    expect(handle()).toHaveAttribute("aria-valuemax", "400");
    expect(handle()).toHaveAttribute("tabindex", "0");
    expect(now()).toBe(200);
  });

  describe("with keys", () => {
    it("moves by a step, with Shift by five, and to both ends", () => {
      const onResize = vi.fn();
      render(<Split onResize={onResize} />);
      press("ArrowRight");
      expect(now()).toBe(210);
      press("ArrowLeft", { shiftKey: true });
      expect(now()).toBe(160);
      press("End");
      expect(now()).toBe(400);
      press("ArrowRight");
      press("Home");
      expect(now()).toBe(100);
      expect(onResize.mock.calls).toEqual([[210], [160], [400], [100]]);
    });

    it("leaves alone the keys that aren't its own", () => {
      render(<Split />);
      expect(press("ArrowUp")).toBe(true);
      expect(press("ArrowRight", { altKey: true })).toBe(true);
      expect(press("Enter")).toBe(true);
      expect(press("ArrowRight")).toBe(false);
      expect(now()).toBe(210);
    });

    it("moves a horizontal line up and down", () => {
      render(<Split orientation="horizontal" />);
      press("ArrowDown");
      press("ArrowRight");
      expect(pane().style.height).toBe("210px");
      press("ArrowUp", { shiftKey: true });
      expect(now()).toBe(160);
    });

    it("moves the line the way the arrow points, whichever side the pane is on", () => {
      const { unmount } = render(<Split side="end" />);
      press("ArrowLeft");
      expect(now()).toBe(210);
      unmount();
      const { unmount: again } = render(<Split dir="rtl" />);
      press("ArrowLeft");
      expect(now()).toBe(210);
      again();
      render(<Split dir="rtl" side="end" />);
      press("ArrowRight");
      expect(now()).toBe(210);
    });

    it("folds and unfolds with Enter", () => {
      render(<Split collapsible collapsedSize={40} start={260} />);
      expect(handle()).toHaveAttribute("aria-valuemin", "40");
      press("Enter");
      expect(now()).toBe(40);
      press("ArrowLeft");
      expect(now()).toBe(40);
      press("Enter");
      expect(now()).toBe(260);
      press("Enter");
      press("ArrowRight");
      expect(now()).toBe(100);
    });

    it("unfolds to its smallest size when it began folded", () => {
      render(<Split collapsible start={0} />);
      press("Enter");
      expect(now()).toBe(100);
    });
  });

  describe("with a pointer", () => {
    it("writes to the pane while it is dragged, and says the size at the end", () => {
      const onResizeEnd = vi.fn();
      render(<Split onResizeEnd={onResizeEnd} />);
      pointer("down", 200);
      pointer("move", 230);
      pointer("move", 250);
      expect(pane().style.width).toBe("200px");
      frame();
      expect(pane().style.width).toBe("250px");
      expect(now()).toBe(250);
      expect(handle()).toHaveAttribute("data-dragging");
      expect(screen.getByRole("status")).toHaveTextContent("dragging");
      expect(onResizeEnd).not.toHaveBeenCalled();
      pointer("up", 260);
      expect(onResizeEnd.mock.calls).toEqual([[260]]);
      expect(pane().style.width).toBe("260px");
      expect(now()).toBe(260);
      expect(screen.getByRole("status")).toHaveTextContent("still");
      expect(vi.getTimerCount()).toBe(0);
    });

    it("calls onResize once a frame instead, and leaves the pane alone", () => {
      const onResize = vi.fn();
      render(<Split onResize={onResize} />);
      pointer("down", 200);
      pointer("move", 230);
      pointer("move", 250);
      frame();
      expect(onResize.mock.calls).toEqual([[250]]);
      expect(pane().style.width).toBe("200px");
      pointer("up", 270);
      expect(onResize.mock.calls).toEqual([[250], [270]]);
    });

    it("goes back when the size is not taken", () => {
      render(<Split fixed />);
      pointer("down", 200);
      pointer("move", 250);
      frame();
      pointer("up", 250);
      expect(pane().style.width).toBe("200px");
      expect(now()).toBe(200);
    });

    it("stays between its ends, and turns with the side and the direction", () => {
      const { unmount } = render(<Split />);
      pointer("down", 200);
      pointer("move", 900);
      pointer("up", 900);
      expect(now()).toBe(400);
      unmount();
      const { unmount: again } = render(<Split side="end" />);
      pointer("down", 200);
      pointer("move", 150);
      pointer("up", 150);
      expect(now()).toBe(250);
      again();
      render(<Split dir="rtl" />);
      pointer("down", 200);
      pointer("move", 250);
      pointer("up", 250);
      expect(now()).toBe(150);
    });

    it("folds below half its smallest size, only if it may", () => {
      const { unmount } = render(<Split collapsible />);
      pointer("down", 200);
      pointer("move", 55);
      frame();
      expect(now()).toBe(100);
      pointer("up", 45);
      expect(now()).toBe(0);
      unmount();
      render(<Split />);
      pointer("down", 200);
      pointer("move", 5);
      pointer("up", 5);
      expect(now()).toBe(100);
    });

    it.each([
      ["Escape", () => press("Escape")],
      ["a cancelled pointer", () => pointer("cancel")],
    ])("puts the old size back on %s", (_, stop) => {
      const onResize = vi.fn();
      const onResizeEnd = vi.fn();
      const { rerender } = render(<Split onResizeEnd={onResizeEnd} />);
      pointer("down", 200);
      pointer("move", 300);
      frame();
      stop();
      expect(pane().style.width).toBe("200px");
      expect(now()).toBe(200);
      pointer("move", 350);
      pointer("up", 350);
      rerender(<Split onResize={onResize} onResizeEnd={onResizeEnd} />);
      pointer("down", 200);
      pointer("move", 300);
      frame();
      stop();
      expect(onResize.mock.calls).toEqual([[300], [200]]);
      expect(onResizeEnd).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(0);
    });

    it("keeps Escape during a drag from what is around it", () => {
      const onKeyDown = vi.fn();
      render(
        // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog
        <div onKeyDown={onKeyDown}>
          <Split />
        </div>,
      );
      pointer("down", 200);
      press("Escape");
      expect(onKeyDown).not.toHaveBeenCalled();
      press("Escape");
      expect(onKeyDown).toHaveBeenCalledTimes(1);
    });

    it("ignores other buttons and a second finger", () => {
      render(<Split />);
      pointer("down", 200, { button: 2 });
      pointer("move", 300);
      pointer("down", 200);
      pointer("move", 300, { pointerId: 2, isPrimary: false });
      frame();
      expect(now()).toBe(200);
    });

    it("tells a click from a double click", () => {
      const onPress = vi.fn();
      const onReset = vi.fn();
      const onResizeEnd = vi.fn();
      render(<Split onPress={onPress} onReset={onReset} onResizeEnd={onResizeEnd} />);
      clickIt();
      expect(onPress).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(250));
      expect(onPress).toHaveBeenCalledTimes(1);
      clickIt();
      act(() => vi.advanceTimersByTime(200));
      clickIt();
      act(() => vi.advanceTimersByTime(1000));
      expect(onReset).toHaveBeenCalledTimes(1);
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(onResizeEnd).not.toHaveBeenCalled();
    });

    it("doesn't wait for a second click when it means nothing", () => {
      const onPress = vi.fn();
      render(<Split onPress={onPress} />);
      clickIt();
      expect(onPress).toHaveBeenCalledTimes(1);
    });

    it("forgets a click that a drag follows, or that it is disabled after", () => {
      const onPress = vi.fn();
      const onReset = vi.fn();
      const { rerender } = render(<Split onPress={onPress} onReset={onReset} />);
      clickIt();
      pointer("down", 200);
      pointer("move", 250);
      act(() => vi.advanceTimersByTime(300));
      pointer("up", 250);
      expect(onPress).not.toHaveBeenCalled();
      clickIt();
      rerender(<Split onPress={onPress} onReset={onReset} disabled />);
      act(() => vi.advanceTimersByTime(300));
      expect(onPress).not.toHaveBeenCalled();
      expect(onReset).not.toHaveBeenCalled();
    });

    it("goes back to the size it was given last when that changed in the middle of a drag", () => {
      const { rerender } = render(<Pane size={200} />);
      pointer("down", 200);
      pointer("move", 250);
      frame();
      rerender(<Pane size={300} />);
      pointer("move", 260);
      frame();
      press("Escape");
      expect(pane().style.width).toBe("300px");
      expect(now()).toBe(300);
    });

    it.skipIf(!Activity)("drags again after React took its effects away for a while", () => {
      if (!Activity) return;
      const view = (mode: "visible" | "hidden") => (
        <Activity mode={mode}>
          <Split onReset={() => {}} />
        </Activity>
      );
      const { rerender } = render(view("visible"));
      pointer("down", 200);
      pointer("move", 300);
      rerender(view("hidden"));
      expect(pane().style.width).toBe("200px");
      rerender(view("visible"));
      pointer("down", 200);
      pointer("move", 250);
      frame();
      expect(pane().style.width).toBe("250px");
    });

    it("starts anew after a finger that was lifted while the line was gone", () => {
      render(<Split />);
      // What a browser does for a pointer that is no longer there.
      Object.assign(handle(), {
        hasPointerCapture: () => false,
        releasePointerCapture: () => {
          throw new DOMException("No such pointer", "NotFoundError");
        },
      });
      pointer("down", 200);
      pointer("move", 300);
      pointer("down", 200);
      pointer("move", 250);
      pointer("up", 250);
      expect(now()).toBe(250);
    });

    it("leaves nothing running when it goes away in the middle", () => {
      const { unmount } = render(<Split onReset={() => {}} />);
      clickIt();
      pointer("down", 200);
      pointer("move", 300);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it("lets go when it is disabled in the middle of a drag, and works again after", () => {
    const { rerender } = render(<Split />);
    pointer("down", 200);
    pointer("move", 300);
    frame();
    rerender(<Split disabled />);
    expect(pane().style.width).toBe("200px");
    expect(screen.getByRole("status")).toHaveTextContent("still");
    rerender(<Split />);
    pointer("down", 200);
    pointer("move", 250);
    pointer("up", 250);
    expect(now()).toBe(250);
  });

  it("does nothing when disabled, and says so", () => {
    render(<Split disabled />);
    expect(handle()).toHaveAttribute("aria-disabled", "true");
    expect(handle()).not.toHaveAttribute("tabindex");
    press("ArrowRight");
    pointer("down", 200);
    pointer("move", 300);
    pointer("up", 300);
    expect(now()).toBe(200);
  });
});

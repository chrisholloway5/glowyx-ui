import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import * as React from "react";
import { type ComponentType, type ReactNode, StrictMode } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseTwoFingersOptions, useTwoFingers } from "./use-two-fingers.js";

type Options = Partial<UseTwoFingersOptions>;

/** From React 19 on. */
const { Activity } = React as {
  Activity?: ComponentType<{ mode: "visible" | "hidden"; children: ReactNode }>;
};

const onStart = vi.fn();
const onMove = vi.fn();
const onEnd = vi.fn();

function Pad({ children, ...options }: Options & { children?: ReactNode }) {
  const { fingerProps, active } = useTwoFingers({ onStart, onMove, onEnd, ...options });
  return (
    <div data-testid="pad" {...fingerProps}>
      <span data-testid="state">{active ? "two" : "none"}</span>
      {children}
    </div>
  );
}

const pad = () => screen.getByTestId("pad");
const state = () => screen.getByTestId("state").textContent;

let now = 0;
/** A finger's event so many ms after the last one. */
function pointer(
  type: "down" | "move" | "up" | "cancel",
  id: number,
  [x, y]: readonly [number, number],
  { after = 10, ...init }: PointerEventInit & { after?: number } = {},
) {
  now += after;
  const event = new PointerEvent(`pointer${type}`, {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: id,
    isPrimary: id === 1,
    pointerType: "touch",
    button: type === "move" ? -1 : 0,
    buttons: type === "up" ? 0 : 1,
    clientX: x,
    clientY: y,
    ...init,
  });
  Object.defineProperty(event, "timeStamp", { value: now });
  fireEvent(pad(), event);
}
/** Two fingers 100 px apart, side by side, in the middle of the element. */
const two = () => {
  pointer("down", 1, [150, 150]);
  pointer("down", 2, [250, 150]);
};
const frame = () => act(() => void vi.advanceTimersToNextFrame());

beforeEach(() => {
  now = 1000;
  vi.clearAllMocks();
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame"],
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useTwoFingers", () => {
  it("starts nothing for one finger", () => {
    render(<Pad />);
    pointer("down", 1, [150, 150]);
    pointer("move", 1, [200, 150]);
    frame();
    expect(onStart).not.toHaveBeenCalled();
    expect(onMove).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
    expect(state()).toBe("none");
  });

  it("starts nothing for a mouse or a pen", () => {
    render(<Pad />);
    pointer("down", 1, [150, 150], { pointerType: "mouse" });
    pointer("down", 2, [250, 150], { pointerType: "mouse" });
    pointer("move", 1, [200, 150], { pointerType: "mouse" });
    frame();
    expect(onStart).not.toHaveBeenCalled();
    expect(onMove).not.toHaveBeenCalled();
  });

  it("says the scale is 2 when the fingers are twice as far apart", () => {
    render(<Pad />);
    two();
    expect(onStart).toHaveBeenCalledOnce();
    expect(state()).toBe("two");
    pointer("move", 1, [100, 150]);
    pointer("move", 2, [300, 150]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ scale: 2 }));
  });

  it("keeps a start nearer than 10 px from making the scale huge", () => {
    render(<Pad />);
    pointer("down", 1, [200, 150]);
    pointer("down", 2, [202, 150]);
    pointer("move", 2, [300, 150]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ scale: 10 }));
  });

  it("says the turn is 90 degrees clockwise after a quarter", () => {
    render(<Pad />);
    two();
    pointer("move", 2, [150, 250]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ turned: 90 }));
  });

  it("goes on turning past 180 degrees instead of jumping back", () => {
    render(<Pad />);
    two();
    pointer("move", 2, [150, 250]);
    frame();
    pointer("move", 2, [-50, 150]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ turned: 180 }));
  });

  it("turns the other way for a turn against the clock", () => {
    render(<Pad />);
    two();
    pointer("move", 2, [150, 50]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ turned: -90 }));
  });

  it("gives the middle inside the element and how far it has gone", () => {
    render(<Pad />);
    vi.spyOn(pad(), "getBoundingClientRect").mockReturnValue({
      left: 100,
      top: 50,
      right: 300,
      bottom: 250,
      width: 200,
      height: 200,
      x: 100,
      y: 50,
      toJSON: () => ({}),
    } as DOMRect);
    two();
    pointer("move", 1, [170, 160]);
    pointer("move", 2, [270, 160]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(
      expect.objectContaining({ x: 120, y: 110, dx: 20, dy: 10 }),
    );
  });

  it("changes nothing for a third finger", () => {
    render(<Pad />);
    two();
    pointer("down", 3, [200, 300]);
    expect(onStart).toHaveBeenCalledOnce();
    pointer("move", 3, [200, 400]);
    frame();
    expect(onMove).not.toHaveBeenCalled();
    pointer("move", 1, [150, 150]);
    pointer("move", 2, [250, 150]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ scale: 1, turned: 0 }));
    pointer("up", 3, [200, 400]);
    expect(onEnd).not.toHaveBeenCalled();
    pointer("move", 2, [350, 150]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ scale: 2 }));
  });

  it("ends once when one of the two goes", () => {
    render(<Pad />);
    two();
    pointer("move", 2, [300, 150]);
    frame();
    pointer("up", 2, [300, 150]);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(state()).toBe("none");
    pointer("move", 1, [400, 150]);
    pointer("up", 1, [400, 150]);
    frame();
    expect(onEnd).toHaveBeenCalledOnce();
    expect(onMove).toHaveBeenCalledOnce();
  });

  it("ends it when the browser takes a finger back", () => {
    render(<Pad />);
    two();
    pointer("cancel", 2, [250, 150]);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(state()).toBe("none");
    pointer("move", 1, [400, 150]);
    pointer("up", 1, [400, 150]);
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("tells a move once a frame, and the last one before onEnd", () => {
    render(<Pad />);
    two();
    pointer("move", 2, [300, 150]);
    pointer("move", 2, [350, 150]);
    pointer("move", 2, [400, 150]);
    expect(onMove).not.toHaveBeenCalled();
    frame();
    expect(onMove).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ scale: 2.5 }));
    pointer("move", 2, [450, 150]);
    pointer("up", 2, [450, 150]);
    expect(onMove).toHaveBeenCalledTimes(2);
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ scale: 3 }));
    expect(onEnd).toHaveBeenCalledOnce();
    frame();
    expect(onMove).toHaveBeenCalledTimes(2);
  });

  it("ends also when onMove throws at the last place, and begins anew after it", () => {
    const thrown = vi.fn((event: ErrorEvent) => event.preventDefault());
    window.addEventListener("error", thrown);
    const wrong = vi.fn(() => {
      throw new Error("The app is wrong.");
    });
    const { rerender } = render(<Pad onMove={wrong} />);
    two();
    pointer("move", 2, [300, 150]);
    try {
      pointer("up", 2, [300, 150]);
    } catch {
      // React 18 throws it on.
    }
    expect(wrong).toHaveBeenCalledOnce();
    expect(onEnd).toHaveBeenCalledOnce();
    expect(state()).toBe("none");
    rerender(<Pad />);
    // The one that was lifted has gone: with the one that stayed and a new one there are two.
    pointer("down", 3, [250, 150]);
    pointer("move", 3, [350, 150]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ scale: 2 }));
    window.removeEventListener("error", thrown);
  });

  it("leaves no frame behind when it ends", () => {
    render(<Pad />);
    two();
    pointer("move", 2, [300, 150]);
    pointer("up", 2, [300, 150]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("counts no finger in a dialog that belongs to it and stands elsewhere", () => {
    render(<Pad>{createPortal(<p data-testid="dialog">Dialog</p>, document.body)}</Pad>);
    const dialog = screen.getByTestId("dialog");
    for (const pointerId of [1, 2]) {
      fireEvent(
        dialog,
        new PointerEvent("pointerdown", {
          ...{ bubbles: true, pointerId, isPrimary: pointerId === 1, pointerType: "touch" },
          ...{ clientX: pointerId * 100, clientY: 100 },
        }),
      );
    }
    expect(onStart).not.toHaveBeenCalled();
  });

  it("begins again at scale 1 when a finger joins the one that stayed", () => {
    render(<Pad />);
    two();
    pointer("up", 2, [250, 150]);
    expect(onEnd).toHaveBeenCalledOnce();
    // The finger that stayed moves on its own and starts nothing.
    pointer("move", 1, [100, 150]);
    frame();
    expect(onMove).not.toHaveBeenCalled();
    pointer("down", 3, [200, 150]);
    expect(onStart).toHaveBeenCalledTimes(2);
    pointer("move", 1, [110, 150]);
    pointer("move", 3, [210, 150]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(
      expect.objectContaining({ scale: 1, turned: 0, dx: 10, dy: 0 }),
    );
  });

  it("begins at 0 again after a turn", () => {
    render(<Pad />);
    two();
    pointer("move", 2, [150, 250]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ turned: 90 }));
    pointer("up", 2, [150, 250]);
    pointer("down", 3, [250, 150]);
    pointer("move", 3, [350, 150]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ turned: 0 }));
  });

  it("takes a mouse that passes over for no finger", () => {
    render(<Pad />);
    pointer("move", 9, [250, 150], { pointerType: "mouse" });
    pointer("down", 2, [150, 150]);
    expect(onStart).not.toHaveBeenCalled();
  });

  it("doesn't count a third finger that has gone", () => {
    render(<Pad />);
    two();
    pointer("down", 3, [200, 300]);
    pointer("up", 3, [200, 300]);
    pointer("up", 1, [150, 150]);
    pointer("down", 4, [350, 150]);
    // Between 2 and 4, not between 3 and 4.
    pointer("move", 4, [450, 150]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ scale: 2, turned: 0 }));
  });

  it("forgets a finger whose end was never told, when the next first one comes", () => {
    render(<Pad />);
    // The element it touched has gone, and with it the end of the finger.
    pointer("down", 1, [150, 150]);
    pointer("down", 7, [250, 150], { isPrimary: true });
    expect(onStart).not.toHaveBeenCalled();
    pointer("down", 8, [150, 150]);
    expect(onStart).toHaveBeenCalledOnce();
  });

  it("holds both fingers to the element, and takes one that has gone for none", () => {
    render(<Pad />);
    const hold = vi.fn((id: number) => {
      if (id === 5) throw new DOMException("No such pointer", "NotFoundError");
    });
    Object.assign(pad(), { setPointerCapture: hold });
    // The first finger of the hand is somewhere else on the page.
    pointer("down", 5, [150, 150]);
    pointer("down", 6, [250, 150]);
    expect(onStart).not.toHaveBeenCalled();
    pointer("down", 7, [150, 150]);
    expect(onStart).toHaveBeenCalledOnce();
    expect(hold.mock.calls.slice(-2)).toEqual([[6], [7]]);
  });

  it("begins with a new finger also when a third one was down", () => {
    render(<Pad />);
    two();
    pointer("down", 3, [200, 300]);
    pointer("up", 1, [150, 150]);
    expect(state()).toBe("none");
    pointer("down", 4, [300, 300]);
    expect(onStart).toHaveBeenCalledTimes(2);
    pointer("move", 4, [400, 300]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ scale: 2 }));
  });

  it("ends what is going on when it is disabled, and starts nothing after that", () => {
    const { rerender } = render(<Pad />);
    two();
    rerender(<Pad disabled />);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(state()).toBe("none");
    vi.clearAllMocks();
    pointer("down", 1, [150, 150]);
    pointer("down", 2, [250, 150]);
    pointer("move", 2, [350, 150]);
    frame();
    expect(onStart).not.toHaveBeenCalled();
    expect(onMove).not.toHaveBeenCalled();
  });

  it("lets one finger scroll the page when it is asked to", () => {
    render(<Pad pan />);
    expect(pad()).toHaveStyle({ touchAction: "pan-x pan-y" });
  });

  it("keeps the page from scrolling by default", () => {
    render(<Pad />);
    expect(pad()).toHaveStyle({ touchAction: "none" });
  });

  it("gives the same functions at every render and uses the options of the last one", () => {
    const later = vi.fn();
    const { result, rerender } = renderHook(() => useTwoFingers({ onMove, onStart, onEnd }));
    const first = result.current.fingerProps;
    rerender();
    expect(result.current.fingerProps).toEqual(first);

    const view = render(<Pad />);
    two();
    view.rerender(<Pad onMove={later} />);
    pointer("move", 2, [350, 150]);
    frame();
    expect(onMove).not.toHaveBeenCalled();
    expect(later).toHaveBeenCalledOnce();
  });

  it("calls nothing more once it is unmounted, and leaves nothing behind", () => {
    const { unmount } = render(
      <StrictMode>
        <Pad />
      </StrictMode>,
    );
    const element = pad();
    two();
    pointer("move", 2, [350, 150]);
    frame();
    expect(onMove).toHaveBeenCalledOnce();
    // This one still waits for its frame.
    pointer("move", 2, [360, 150]);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    fireEvent(element, new PointerEvent("pointermove", { pointerId: 2, pointerType: "touch" }));
    fireEvent(element, new PointerEvent("pointerup", { pointerId: 2, pointerType: "touch" }));
    frame();
    expect(onMove).toHaveBeenCalledOnce();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it.skipIf(!Activity)("isn't active when it comes back after it was hidden", () => {
    if (!Activity) return;
    const shown = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Pad />
      </Activity>
    );
    const { rerender } = render(shown("visible"));
    two();
    expect(state()).toBe("two");
    rerender(shown("hidden"));
    rerender(shown("visible"));
    expect(state()).toBe("none");
    // Nor are the fingers of before still there.
    pointer("down", 3, [200, 150]);
    expect(state()).toBe("none");
  });

  it("touches nothing of the browser on a server", () => {
    const html = renderToString(
      <Pad>
        <span>Picture</span>
      </Pad>,
    );
    expect(html).toContain("Picture");
    expect(html).toContain("none");
    expect(onStart).not.toHaveBeenCalled();
  });

  it("leaves scrolling to the page while it is disabled", () => {
    render(<Pad disabled />);
    expect(pad().style.touchAction).toBe("");
  });
});

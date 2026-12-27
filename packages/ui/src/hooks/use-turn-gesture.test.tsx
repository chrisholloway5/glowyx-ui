import { fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countListeners } from "../../test/effect-contract.js";
import { type UseTurnGestureOptions, useTurnGesture } from "./use-turn-gesture.js";

type Options = Partial<UseTurnGestureOptions>;

const onTurn = vi.fn();
const onStart = vi.fn();
const onEnd = vi.fn();

function Wheel({ children, ...options }: Options & { children?: ReactNode }) {
  const { turnProps, turning } = useTurnGesture({ onTurn, onStart, onEnd, ...options });
  return (
    <div data-testid="wheel" data-turning={turning ? "" : undefined} {...turnProps}>
      {children}
    </div>
  );
}

const wheel = () => screen.getByTestId("wheel");

/** A 200px box at the top left, so its middle is at 100, 100. */
const box = () => new DOMRect(0, 0, 200, 200);

type Kind = "pointerdown" | "pointermove" | "pointerup" | "pointercancel" | "lostpointercapture";

function pointer(kind: Kind, [x, y]: readonly [number, number], init: PointerEventInit = {}) {
  const event = new PointerEvent(kind, {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: 1,
    isPrimary: true,
    button: kind === "pointermove" || kind === "lostpointercapture" ? -1 : 0,
    buttons: kind === "pointerup" || kind === "lostpointercapture" ? 0 : 1,
    pointerType: "mouse",
    clientX: x,
    clientY: y,
    ...init,
  });
  fireEvent(wheel(), event);
}

const turns = () => onTurn.mock.calls.map(([turn]) => turn);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(box());
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("useTurnGesture", () => {
  it("gives the angle at the four sides of the box", () => {
    render(<Wheel />);
    pointer("pointerdown", [100, 100]);
    pointer("pointermove", [180, 100]);
    pointer("pointermove", [100, 180]);
    pointer("pointermove", [20, 100]);
    pointer("pointermove", [100, 20]);
    expect(turns().map(({ angle }) => angle)).toEqual([90, 180, 270, 0]);
    expect(turns().map(({ turned }) => turned)).toEqual([0, 90, 180, 270]);
  });

  it("counts the way over the top the short way, whichever way it goes", () => {
    render(<Wheel />);
    pointer("pointerdown", [120, 30]);
    pointer("pointermove", [80, 30]);
    // From 16 to 344 is 32 back, and not 328 on.
    expect(turns().map(({ turned }) => Math.round(turned))).toEqual([0, -32]);
    pointer("pointerup", [80, 30]);
    vi.clearAllMocks();
    pointer("pointerdown", [80, 30]);
    pointer("pointermove", [120, 30]);
    expect(turns().map(({ turned }) => Math.round(turned))).toEqual([0, 32]);
  });

  it("counts a whole turn", () => {
    render(<Wheel />);
    pointer("pointerdown", [100, 100]);
    for (const point of [
      [180, 100],
      [100, 180],
      [20, 100],
      [100, 20],
      [180, 100],
    ] as const) {
      pointer("pointermove", point);
    }
    expect(onTurn).toHaveBeenLastCalledWith({ angle: 90, turned: 360 });
  });

  it("counts turns back below zero", () => {
    render(<Wheel />);
    pointer("pointerdown", [100, 100]);
    for (const point of [
      [100, 20],
      [20, 100],
      [100, 180],
      [180, 100],
      [100, 20],
    ] as const) {
      pointer("pointermove", point);
    }
    expect(turns().map(({ turned }) => turned)).toEqual([0, -90, -180, -270, -360]);
  });

  it("leaves out a move that is within 8 pixels of the middle", () => {
    render(<Wheel />);
    pointer("pointerdown", [100, 100]);
    expect(onStart).toHaveBeenCalledOnce();
    pointer("pointermove", [104, 100]);
    expect(onTurn).not.toHaveBeenCalled();
    // The first angle that means something is where the turn begins.
    pointer("pointermove", [180, 100]);
    expect(onTurn).toHaveBeenCalledExactlyOnceWith({ angle: 90, turned: 0 });
    pointer("pointermove", [100, 180]);
    expect(onTurn).toHaveBeenLastCalledWith({ angle: 180, turned: 90 });
    // One near the middle after that is left out, and the turn goes on from where it was.
    pointer("pointermove", [102, 100]);
    expect(onTurn).toHaveBeenCalledTimes(2);
    pointer("pointermove", [100, 20]);
    expect(onTurn).toHaveBeenLastCalledWith({ angle: 0, turned: -90 });
  });

  it("follows the first pointer and takes no notice of a second", () => {
    render(<Wheel />);
    const touch = { pointerType: "touch" };
    const second = { ...touch, pointerId: 2, isPrimary: false };
    pointer("pointerdown", [100, 100], touch);
    pointer("pointermove", [180, 100], touch);
    pointer("pointerdown", [20, 100], second);
    pointer("pointermove", [100, 20], second);
    pointer("pointerup", [100, 20], second);
    expect(onTurn).toHaveBeenCalledExactlyOnceWith({ angle: 90, turned: 0 });
    expect(onEnd).not.toHaveBeenCalled();
    pointer("pointerup", [180, 100], touch);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ turned: 0, canceled: false });
  });

  it.each([
    ["the right button", { button: 2, buttons: 2 }],
    ["the middle button", { button: 1, buttons: 4 }],
  ])("starts nothing on %s", (_, init) => {
    render(<Wheel />);
    pointer("pointerdown", [100, 100], init);
    pointer("pointermove", [180, 100], { ...init, button: -1 });
    pointer("pointerup", [180, 100], init);
    expect(onStart).not.toHaveBeenCalled();
    expect(onTurn).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("ends once when the pointer is let go, and the lost capture after it is no second end", () => {
    render(<Wheel />);
    pointer("pointerdown", [100, 100]);
    pointer("pointermove", [180, 100]);
    pointer("pointerup", [180, 100]);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ turned: 0, canceled: false });
    expect(wheel()).not.toHaveAttribute("data-turning");
    pointer("lostpointercapture", [180, 100]);
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("ends once as canceled when the browser takes the pointer", () => {
    render(<Wheel />);
    pointer("pointerdown", [100, 100]);
    pointer("pointermove", [180, 100]);
    pointer("pointercancel", [180, 100]);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ turned: 0, canceled: true });
    pointer("pointermove", [100, 20]);
    pointer("pointerup", [100, 20]);
    pointer("lostpointercapture", [100, 20]);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(onTurn).toHaveBeenCalledOnce();
  });

  it("begins the press after it at 0 again", () => {
    render(<Wheel />);
    pointer("pointerdown", [100, 100]);
    pointer("pointermove", [180, 100]);
    pointer("pointermove", [100, 180]);
    pointer("pointerup", [100, 180]);
    expect(onEnd).toHaveBeenCalledWith({ turned: 90, canceled: false });
    pointer("pointerdown", [100, 100]);
    pointer("pointermove", [180, 100]);
    expect(onTurn).toHaveBeenLastCalledWith({ angle: 90, turned: 0 });
  });

  it("ends as broken off with the component, and leaves nothing behind", () => {
    const listeners = countListeners();
    const { unmount } = render(
      <StrictMode>
        <Wheel />
      </StrictMode>,
    );
    pointer("pointerdown", [100, 100]);
    pointer("pointermove", [180, 100]);
    unmount();
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ turned: 0, canceled: true });
    expect(listeners()).toEqual([]);
  });

  it("is broken off by Escape", () => {
    render(<Wheel />);
    pointer("pointerdown", [180, 100]);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ turned: 0, canceled: true });
  });

  it("measures the middle anew when the page scrolls", () => {
    render(<Wheel />);
    pointer("pointerdown", [180, 100]);
    vi.mocked(Element.prototype.getBoundingClientRect).mockReturnValue(
      new DOMRect(0, -100, 200, 200),
    );
    pointer("pointermove", [180, 0]);
    expect(onTurn).toHaveBeenLastCalledWith({ angle: 90, turned: 0 });
  });

  it("starts nothing while it is disabled", () => {
    render(<Wheel disabled />);
    pointer("pointerdown", [100, 100]);
    pointer("pointermove", [180, 100]);
    pointer("pointerup", [180, 100]);
    expect(onStart).not.toHaveBeenCalled();
    expect(onTurn).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
    expect(wheel()).not.toHaveAttribute("data-turning");
  });

  it("is broken off when it is disabled in the middle, and hears nothing from then on", () => {
    const { rerender } = render(<Wheel />);
    pointer("pointerdown", [100, 100]);
    pointer("pointermove", [180, 100]);
    rerender(<Wheel disabled />);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ turned: 0, canceled: true });
    expect(wheel()).not.toHaveAttribute("data-turning");
    vi.clearAllMocks();
    pointer("pointermove", [100, 20]);
    pointer("pointerup", [100, 20]);
    pointer("pointerdown", [100, 100]);
    expect(onStart).not.toHaveBeenCalled();
    expect(onTurn).not.toHaveBeenCalled();
  });

  it("uses the callbacks of the last render", () => {
    const later = vi.fn();
    const { rerender } = render(<Wheel />);
    pointer("pointerdown", [100, 100]);
    pointer("pointermove", [180, 100]);
    rerender(<Wheel onTurn={later} />);
    pointer("pointermove", [100, 180]);
    expect(onTurn).toHaveBeenCalledOnce();
    expect(later).toHaveBeenCalledExactlyOnceWith({ angle: 180, turned: 90 });
  });

  it("gives its first value on a server, and touches nothing of the browser", () => {
    const html = renderToString(<Wheel />);
    expect(html).toContain("touch-action:none");
    expect(html).not.toContain("data-turning");
    expect([onStart.mock.calls, onTurn.mock.calls, onEnd.mock.calls]).toEqual([[], [], []]);
  });
});

import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countListeners } from "../../test/effect-contract.js";
import { type UseDragGestureOptions, useDragGesture } from "./use-drag-gesture.js";

type Options = Partial<UseDragGestureOptions>;

const onStart = vi.fn();
const onMove = vi.fn();
const onEnd = vi.fn();
const onClick = vi.fn();

function Card({
  children,
  name = "card",
  ...options
}: Options & { children?: ReactNode; name?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useDragGesture(ref, { onStart, onMove, onEnd, ...options });
  return (
    <div ref={ref} data-testid={name} style={{ touchAction: "auto" }}>
      {children}
    </div>
  );
}

const card = () => screen.getByTestId("card");

let now = 0;
/** A pointer's event so many ms after the last one. The moves of a real pointer come every 8 to 16. */
function pointer(
  type: "down" | "move" | "up" | "cancel",
  [x, y]: readonly [number, number],
  {
    after = 10,
    target = card(),
    ...init
  }: PointerEventInit & { after?: number; target?: Element } = {},
) {
  now += after;
  const event = new PointerEvent(`pointer${type}`, {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: 1,
    isPrimary: true,
    button: type === "move" ? -1 : 0,
    buttons: type === "up" ? 0 : 1,
    pointerType: "mouse",
    clientX: x,
    clientY: y,
    ...init,
  });
  Object.defineProperty(event, "timeStamp", { value: now });
  fireEvent(target, event);
}
const drag = (...points: [number, number][]) => {
  pointer("down", [100, 100]);
  for (const point of points) pointer("move", point);
};
const frame = () => act(() => void vi.advanceTimersToNextFrame());
const click = (target: Element = card(), detail = 1) =>
  fireEvent(target, new MouseEvent("click", { bubbles: true, cancelable: true, detail }));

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

describe("useDragGesture", () => {
  it("leaves a press that hardly moves to the click", () => {
    render(
      <Card>
        <button type="button" onClick={onClick}>
          Open
        </button>
      </Card>,
    );
    const target = screen.getByRole("button");
    pointer("down", [100, 100], { target });
    pointer("move", [104, 100], { target });
    pointer("up", [104, 100], { target });
    click(target);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onStart).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("starts past the threshold, without a jump, and says where it ends", () => {
    render(<Card />);
    drag([110, 101]);
    expect(onStart).toHaveBeenCalledOnce();
    expect(card()).toHaveAttribute("data-dragging");
    frame();
    // 10 px from the press, 6 of which were the threshold.
    expect(onMove).toHaveBeenLastCalledWith(
      expect.objectContaining({ dx: 4, dy: 1, canceled: false }),
    );
    pointer("move", [60, 90]);
    pointer("up", [50, 90]);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ dx: -56, dy: -10, canceled: false }),
    );
    expect(card()).not.toHaveAttribute("data-dragging");
    frame();
    expect(onMove).toHaveBeenCalledOnce();
  });

  it("takes the threshold off along the way it goes on both axes", () => {
    render(<Card axis="both" threshold={5} />);
    drag([103, 104]);
    expect(onStart).not.toHaveBeenCalled();
    pointer("move", [130, 140]);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ dx: 27, dy: 36 }));
  });

  it("calls onMove once a frame, with the last place", () => {
    render(<Card />);
    drag([110, 100], [120, 100], [130, 100]);
    expect(onMove).not.toHaveBeenCalled();
    frame();
    expect(onMove).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ dx: 24 }));
  });

  it.each([
    ["x", [102, 140]],
    ["y", [140, 102]],
  ] as const)("never starts on axis %s for a move across it", (axis, across) => {
    render(<Card axis={axis} />);
    drag([...across], [180, 180]);
    pointer("up", [180, 180]);
    expect(onStart).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
    click();
  });

  describe("the click after a drag", () => {
    const link = () => {
      const { container } = render(
        // biome-ignore lint/a11y/noStaticElementInteractions: it only counts what reaches it
        // biome-ignore lint/a11y/useKeyWithClickEvents: the same
        <div onClick={onClick}>
          <Card />
        </div>,
      );
      return container;
    };

    it("is taken away once", () => {
      link();
      drag([140, 100]);
      pointer("up", [140, 100]);
      expect(click()).toBe(false);
      expect(onClick).not.toHaveBeenCalled();
      expect(click()).toBe(true);
      expect(onClick).toHaveBeenCalledOnce();
    });

    it("isn't waited for longer than it can take, or into the next press", () => {
      link();
      drag([140, 100]);
      pointer("up", [140, 100]);
      act(() => void vi.advanceTimersByTime(60));
      click();
      drag([140, 100]);
      pointer("up", [140, 100]);
      pointer("down", [100, 100]);
      pointer("up", [100, 100]);
      click();
      expect(onClick).toHaveBeenCalledTimes(2);
    });

    it("isn't mistaken for one from a key or from code", () => {
      link();
      drag([140, 100]);
      pointer("up", [140, 100]);
      click(card(), 0);
      expect(onClick).toHaveBeenCalledOnce();
    });
  });

  describe("the speed", () => {
    /** Moves by so many px every 10 ms, then rests, then lets go. */
    const flick = (px: number, moves: number, rest = 0) => {
      pointer("down", [0, 0]);
      for (let i = 1; i <= moves; i++) pointer("move", [px * i, 0]);
      pointer("up", [px * moves, 0], { after: rest });
      return onEnd.mock.lastCall?.[0].vx;
    };

    it("is that of the last 80 ms", () => {
      render(<Card />);
      expect(flick(10, 20)).toBeCloseTo(1000);
      // Slow at first, and 160 px in the last 80 ms.
      pointer("down", [0, 0]);
      for (let i = 1; i <= 20; i++) pointer("move", [i, 0]);
      for (let i = 1; i <= 8; i++) pointer("move", [20 + 20 * i, 0]);
      pointer("up", [180, 0], { after: 0 });
      expect(onEnd.mock.lastCall?.[0].vx).toBeCloseTo(2000);
    });

    it("is 0 after a rest", () => {
      render(<Card />);
      expect(flick(10, 20, 100)).toBe(0);
    });

    it("outlives a page that was too busy to hear the moves", () => {
      render(<Card />);
      pointer("down", [0, 0]);
      pointer("move", [100, 0], { after: 100 });
      pointer("up", [100, 0], { after: 2 });
      expect(onEnd.mock.lastCall?.[0].vx).toBeGreaterThan(900);
    });

    it("isn't endless for two events at once", () => {
      render(<Card />);
      pointer("down", [0, 0]);
      pointer("move", [16, 0], { after: 0 });
      pointer("up", [16, 0], { after: 0 });
      expect(onEnd.mock.lastCall?.[0].vx).toBeCloseTo(1000);
    });
  });

  it("says that the browser took the pointer, and leaves the next click alone", () => {
    render(<Card />);
    drag([140, 100]);
    pointer("cancel", [140, 100]);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ canceled: true }));
    pointer("move", [180, 100]);
    pointer("up", [180, 100]);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(click()).toBe(true);
  });

  it("is broken off by Escape, which goes no further, and takes the click of the release", () => {
    const onKeyDown = vi.fn();
    document.addEventListener("keydown", onKeyDown);
    render(<Card />);
    fireEvent.keyDown(document.body, { key: "Escape" });
    drag([140, 100]);
    fireEvent.keyDown(document.body, { key: "Escape" });
    document.removeEventListener("keydown", onKeyDown);
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ canceled: true }));
    pointer("move", [160, 100]);
    pointer("up", [160, 100]);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(click()).toBe(false);
  });

  it("is broken off when it is disabled, and hears nothing from then on", () => {
    const { rerender } = render(<Card />);
    drag([140, 100]);
    rerender(<Card disabled />);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ canceled: true }));
    pointer("up", [140, 100]);
    vi.clearAllMocks();
    drag([140, 100]);
    expect(onStart).not.toHaveBeenCalled();
  });

  it("calls nothing more once it is unmounted, and leaves nothing behind", () => {
    const { unmount } = render(
      <StrictMode>
        <Card />
      </StrictMode>,
    );
    const listeners = countListeners();
    drag([140, 100]);
    unmount();
    expect(listeners()).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
    expect([onMove.mock.calls, onEnd.mock.calls]).toEqual([[], []]);
  });

  it("ends when the mouse was let go where nobody saw it", () => {
    render(<Card />);
    drag([140, 100]);
    pointer("move", [160, 100], { buttons: 0 });
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ canceled: true }));
    vi.clearAllMocks();
    // The left button goes up while the right one is held: that is a move, and an end like any other.
    drag([140, 100]);
    pointer("move", [160, 100], { button: 0, buttons: 2 });
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ canceled: false }));
  });

  it.each([
    ["the right button", { button: 2, buttons: 2 }],
    ["the middle button", { button: 1, buttons: 4 }],
    ["a second finger", { pointerType: "touch", isPrimary: false }],
  ])("ignores %s", (_, init) => {
    render(<Card />);
    pointer("down", [100, 100], init);
    pointer("move", [160, 100], { ...init, button: -1 });
    expect(onStart).not.toHaveBeenCalled();
  });

  it("follows the first of two fingers", () => {
    render(<Card />);
    const touch = { pointerType: "touch" };
    pointer("down", [100, 100], touch);
    pointer("move", [140, 100], touch);
    pointer("down", [200, 100], { ...touch, pointerId: 2, isPrimary: false });
    pointer("move", [300, 100], { ...touch, pointerId: 2, isPrimary: false });
    pointer("up", [300, 100], { ...touch, pointerId: 2, isPrimary: false });
    expect(onEnd).not.toHaveBeenCalled();
    pointer("up", [150, 100], touch);
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ dx: 44 }));
  });

  it("leaves fingers and pens to the browser when they are to scroll", () => {
    render(<Card touch="scroll" />);
    expect(card().style.touchAction).toBe("auto");
    for (const pointerType of ["touch", "pen"]) {
      pointer("down", [100, 100], { pointerType });
      pointer("move", [140, 100], { pointerType });
      pointer("up", [140, 100], { pointerType });
    }
    expect(onStart).not.toHaveBeenCalled();
    drag([140, 100]);
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it("starts nothing in a field or in text that is written in", () => {
    render(
      <Card>
        <input aria-label="Name" />
        <textarea aria-label="Note" />
        {/* biome-ignore lint/a11y/useSemanticElements: an editor's element */}
        <div role="textbox" tabIndex={0} contentEditable suppressContentEditableWarning>
          <b>Bold</b>
        </div>
        <p>Plain</p>
      </Card>,
    );
    for (const target of [...screen.getAllByRole("textbox"), screen.getByText("Bold")]) {
      pointer("down", [100, 100], { target });
      pointer("move", [160, 100], { target });
      pointer("up", [160, 100], { target });
    }
    expect(onStart).not.toHaveBeenCalled();
    pointer("down", [100, 100], { target: screen.getByText("Plain") });
    pointer("move", [160, 100], { target: screen.getByText("Plain") });
    expect(onStart).toHaveBeenCalledOnce();
  });

  it("gives way to what is dragged further in, and to a press that was taken", () => {
    const inner = { onStart: vi.fn(), onMove: vi.fn(), onEnd: vi.fn() };
    render(
      <Card>
        <Card name="inner" {...inner} />
        <button type="button" onPointerDown={(event) => event.preventDefault()}>
          Resize
        </button>
      </Card>,
    );
    const target = screen.getByTestId("inner");
    pointer("down", [100, 100], { target });
    pointer("move", [140, 100], { target });
    pointer("up", [140, 100], { target });
    expect(inner.onEnd).toHaveBeenCalledOnce();
    pointer("down", [100, 100], { target: screen.getByRole("button") });
    pointer("move", [140, 100], { target: screen.getByRole("button") });
    expect(onStart).not.toHaveBeenCalled();
  });

  it("uses the callbacks of the last render", () => {
    const later = vi.fn();
    const { rerender } = render(<Card />);
    drag([140, 100]);
    rerender(<Card onEnd={later} />);
    pointer("up", [140, 100]);
    expect(onEnd).not.toHaveBeenCalled();
    expect(later).toHaveBeenCalledOnce();
  });
});

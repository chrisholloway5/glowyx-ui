import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { createPortal } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSectionPointer } from "./use-section-pointer.js";

const onMove = vi.fn();
const onPress = vi.fn();
const onLeave = vi.fn();

/** Where the background lies in the window. Tests move it as a scroll does. */
let place = { left: 100, top: 50, width: 400, height: 200 };

function Background({ active = true }: { active?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useSectionPointer(ref, { onMove, onPress, onLeave }, active);
  return <div ref={ref} data-testid="root" />;
}

function Section({ active = true, shown = true }: { active?: boolean; shown?: boolean }) {
  return (
    <section data-slot="backdrop" data-testid="section">
      <div data-testid="layer">{shown && <Background active={active} />}</div>
      <button type="button" onPointerMove={(event) => event.stopPropagation()}>
        Book
      </button>
      {createPortal(<p>In a dialog</p>, document.body)}
    </section>
  );
}

const frame = () => act(() => vi.advanceTimersByTime(20));
const at = (clientX: number, clientY: number, pointerType = "mouse") => ({
  clientX,
  clientY,
  pointerType,
  button: 0,
});

beforeEach(() => {
  vi.useFakeTimers();
  place = { left: 100, top: 50, width: 400, height: 200 };
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => new DOMRect(place.left, place.top, place.width, place.height),
  );
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(200);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("useSectionPointer", () => {
  it("hears a move over a button in the content, also one that keeps its events to itself", () => {
    render(<Section />);
    fireEvent.pointerMove(screen.getByRole("button"), at(130, 60));
    frame();
    expect(onMove).toHaveBeenCalledExactlyOnceWith(30, 10);
  });

  it("listens to its parent without a Backdrop", () => {
    render(
      <div data-testid="parent">
        <Background />
      </div>,
    );
    fireEvent.pointerMove(screen.getByTestId("parent"), at(101, 52));
    frame();
    expect(onMove).toHaveBeenCalledExactlyOnceWith(1, 2);
  });

  it("answers once a frame, with the last place, and reads the box once", () => {
    render(<Section />);
    const read = vi.mocked(HTMLElement.prototype.getBoundingClientRect);
    read.mockClear();
    const button = screen.getByRole("button");
    for (const x of [110, 120, 130]) fireEvent.pointerMove(button, at(x, 60));
    fireEvent.pointerDown(button, at(130, 60));
    expect(read).not.toHaveBeenCalled();
    frame();
    expect(onMove).toHaveBeenCalledExactlyOnceWith(30, 10);
    expect(onPress).toHaveBeenCalledExactlyOnceWith(30, 10);
    expect(read).toHaveBeenCalledTimes(1);
    frame();
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("takes a scale out", () => {
    place = { left: 0, top: 0, width: 200, height: 100 };
    render(<Section />);
    fireEvent.pointerMove(screen.getByTestId("section"), at(50, 50));
    frame();
    expect(onMove).toHaveBeenCalledExactlyOnceWith(100, 100);
  });

  it("doesn't hear a press in a dialog that lies over the section", () => {
    render(<Section />);
    const dialog = screen.getByText("In a dialog");
    fireEvent.pointerMove(dialog, at(130, 60));
    fireEvent.pointerDown(dialog, at(130, 60));
    frame();
    expect(onMove).not.toHaveBeenCalled();
    expect(onPress).not.toHaveBeenCalled();
  });

  it("works the place out anew after a scroll, and leaves when the section has gone", () => {
    render(<Section />);
    fireEvent.pointerMove(screen.getByTestId("section"), at(130, 60));
    frame();
    place = { ...place, top: 20 };
    fireEvent.scroll(document);
    frame();
    expect(onMove).toHaveBeenLastCalledWith(30, 40);
    place = { ...place, top: -300 };
    fireEvent.scroll(document);
    frame();
    expect(onMove).toHaveBeenCalledTimes(2);
    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it("does nothing at a scroll while no pointer is there", () => {
    render(<Section />);
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockClear();
    fireEvent.scroll(document);
    frame();
    expect(HTMLElement.prototype.getBoundingClientRect).not.toHaveBeenCalled();
  });

  it("gives a touch as a press and never as a move, and the mouse is gone with it", () => {
    render(<Section />);
    const section = screen.getByTestId("section");
    fireEvent.pointerMove(section, at(130, 60));
    frame();
    fireEvent.pointerDown(section, at(200, 100, "touch"));
    expect(onLeave).toHaveBeenCalledTimes(1);
    fireEvent.pointerMove(section, at(210, 110, "touch"));
    frame();
    expect(onPress).toHaveBeenCalledExactlyOnceWith(100, 50);
    expect(onMove).toHaveBeenCalledTimes(1);
  });

  it("leaves out the other buttons of a mouse", () => {
    render(<Section />);
    fireEvent.pointerDown(screen.getByTestId("section"), { ...at(130, 60), button: 2 });
    frame();
    expect(onPress).not.toHaveBeenCalled();
  });

  it("says once that the pointer left, and only if it was there", () => {
    render(<Section />);
    const section = screen.getByTestId("section");
    const leave = () =>
      section.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
    leave();
    expect(onLeave).not.toHaveBeenCalled();
    fireEvent.pointerMove(section, at(130, 60));
    frame();
    leave();
    leave();
    frame();
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledTimes(1);
  });

  it("holds no listener and no frame while it isn't active", () => {
    const { rerender } = render(<Section active={false} shown={false} />);
    const add = vi.spyOn(EventTarget.prototype, "addEventListener");
    const remove = vi.spyOn(EventTarget.prototype, "removeEventListener");
    // React listens for what the props ask for: only what the hook adds counts.
    const ours = (spy: typeof add | typeof remove) =>
      spy.mock.calls.filter(([type]) => /^(pointer|scroll|resize)/.test(type)).length;
    rerender(<Section active={false} />);
    expect(ours(add)).toBe(0);

    rerender(<Section />);
    const added = ours(add);
    expect(added).toBeGreaterThan(0);
    fireEvent.pointerMove(screen.getByTestId("section"), at(130, 60));
    frame();
    fireEvent.pointerMove(screen.getByTestId("section"), at(140, 60));

    rerender(<Section active={false} />);
    expect(ours(remove)).toBe(added);
    expect(onLeave).toHaveBeenCalledTimes(1);
    frame();
    fireEvent.pointerMove(screen.getByTestId("section"), at(150, 60));
    frame();
    expect(onMove).toHaveBeenCalledTimes(1);
  });
});

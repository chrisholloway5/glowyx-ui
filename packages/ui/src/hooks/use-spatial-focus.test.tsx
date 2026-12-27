import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { type UseSpatialFocusOptions, useSpatialFocus } from "./use-spatial-focus.js";

/** Where a tile is drawn: x, y, width, height. jsdom has no layout, so every test says it. */
type Rect = readonly [x: number, y: number, width: number, height: number];

/** Gives an element its box, and nothing to those the test leaves out. */
function place(layout: Readonly<Record<string, Rect>>) {
  return (element: HTMLElement | null) => {
    if (!element) return;
    const box = layout[element.textContent ?? ""];
    element.getBoundingClientRect = () =>
      box ? new DOMRect(box[0], box[1], box[2], box[3]) : new DOMRect(0, 0, 0, 0);
  };
}

interface AreaProps extends UseSpatialFocusOptions {
  names: readonly string[];
  layout: Readonly<Record<string, Rect>>;
  disabled?: readonly string[];
  children?: ReactNode;
}

function Area({ names, layout, disabled = [], children, ...options }: AreaProps) {
  const ref = useRef<HTMLDivElement>(null);
  useSpatialFocus(ref, options);
  return (
    <div ref={ref}>
      {names.map((name) => (
        <button key={name} type="button" ref={place(layout)} disabled={disabled.includes(name)}>
          {name}
        </button>
      ))}
      {children}
    </div>
  );
}

const boxes: Readonly<Record<string, Rect>> = {
  Above: [0, 0, 100, 40],
  Name: [0, 60, 100, 40],
  Volume: [0, 120, 100, 40],
  Below: [0, 180, 100, 40],
  Beside: [120, 60, 100, 40],
};

/** Controls with a use of their own for the arrows, above, below and beside one another. */
function Fields() {
  const ref = useRef<HTMLDivElement>(null);
  useSpatialFocus(ref);
  const put = (name: string) => (element: HTMLElement | null) => {
    const [x, y, width, height] = boxes[name] ?? [0, 0, 0, 0];
    if (element) element.getBoundingClientRect = () => new DOMRect(x, y, width, height);
  };
  return (
    <div ref={ref}>
      <button type="button" ref={put("Above")}>
        Above
      </button>
      <input aria-label="Name" ref={put("Name")} />
      <input type="range" aria-label="Volume" ref={put("Volume")} />
      <button type="button" ref={put("Below")}>
        Below
      </button>
      <button
        type="button"
        ref={put("Beside")}
        // As a button that opens a menu.
        onKeyDown={(event) => event.preventDefault()}
      >
        Beside
      </button>
    </div>
  );
}

const tile = (name: string) => screen.getByText(name);
const press = (name: string, key: string) => fireEvent.keyDown(tile(name), { key });

/** A wall of nine, and one small tile that stands between two of them. */
const wall: Readonly<Record<string, Rect>> = {
  "1": [0, 0, 100, 100],
  "2": [120, 0, 100, 100],
  "3": [240, 0, 100, 100],
  "4": [0, 120, 100, 100],
  "5": [120, 120, 100, 100],
  "6": [240, 120, 100, 100],
  "7": [0, 240, 100, 100],
  "8": [120, 240, 100, 100],
  "9": [240, 240, 100, 100],
  x: [110, 120, 50, 50],
};

describe("useSpatialFocus", () => {
  it("goes to the nearest in each direction, and to the one in the row or column first", () => {
    render(<Area names={["1", "2", "3", "4", "5", "6", "7", "8", "9", "x"]} layout={wall} />);
    act(() => tile("1").focus());
    // "x" lies nearer to the right than "2" does, but not in its row.
    expect(press("1", "ArrowRight")).toBe(false);
    expect(tile("2")).toHaveFocus();
    expect(press("2", "ArrowDown")).toBe(false);
    expect(tile("5")).toHaveFocus();
    expect(press("5", "ArrowLeft")).toBe(false);
    expect(tile("4")).toHaveFocus();
    expect(press("4", "ArrowUp")).toBe(false);
    expect(tile("1")).toHaveFocus();
  });

  it("leaves the arrows to the browser with Ctrl, Alt, Command or Shift", () => {
    render(<Area names={["1", "2"]} layout={{ "1": [0, 0, 100, 100], "2": [120, 0, 100, 100] }} />);
    act(() => tile("1").focus());
    for (const modifier of ["ctrlKey", "altKey", "metaKey", "shiftKey"]) {
      expect(fireEvent.keyDown(tile("1"), { key: "ArrowRight", [modifier]: true })).toBe(true);
    }
    expect(tile("1")).toHaveFocus();
  });

  it("passes over a disabled tile and one with no size", () => {
    render(
      <Area
        names={["a", "b", "c", "d"]}
        layout={{
          a: [0, 0, 100, 100],
          b: [120, 0, 100, 100],
          c: [240, 0, 100, 100],
          d: [360, 0, 0, 0],
        }}
        disabled={["b"]}
      />,
    );
    act(() => tile("a").focus());
    expect(press("a", "ArrowRight")).toBe(false);
    expect(tile("c")).toHaveFocus();
  });

  it("leaves the arrows to a slider, and those to the side to a line of text", () => {
    render(<Fields />);
    const name = screen.getByLabelText("Name");
    const volume = screen.getByLabelText("Volume");
    act(() => name.focus());
    expect(fireEvent.keyDown(name, { key: "ArrowRight" })).toBe(true);
    expect(fireEvent.keyDown(name, { key: "ArrowDown", isComposing: true })).toBe(true);
    expect(name).toHaveFocus();
    expect(fireEvent.keyDown(name, { key: "ArrowDown" })).toBe(false);
    expect(volume).toHaveFocus();
    expect(fireEvent.keyDown(volume, { key: "ArrowDown" })).toBe(true);
    expect(volume).toHaveFocus();
  });

  it("leaves the arrows to a control that answers them itself", () => {
    render(<Fields />);
    act(() => tile("Beside").focus());
    // Its own handler is React's, and has to come first.
    expect(press("Beside", "ArrowLeft")).toBe(false);
    expect(tile("Beside")).toHaveFocus();
  });

  it("goes to the one at the middle of a wide tile, and on in the middle of its run", () => {
    const layout: Readonly<Record<string, Rect>> = {
      wide: [0, 0, 300, 50],
      a: [0, 60, 90, 50],
      b: [100, 60, 90, 50],
      c: [200, 60, 90, 50],
    };
    render(<Area names={["a", "b", "c", "wide"]} layout={layout} />);
    act(() => tile("wide").focus());
    press("wide", "ArrowDown");
    expect(tile("b")).toHaveFocus();
    press("b", "ArrowRight");
    expect(tile("c")).toHaveFocus();
    press("c", "ArrowUp");
    expect(tile("wide")).toHaveFocus();
    press("wide", "ArrowDown");
    expect(tile("c")).toHaveFocus();
    // Another focus begins another run.
    act(() => tile("a").focus());
    press("a", "ArrowUp");
    press("wide", "ArrowDown");
    expect(tile("a")).toHaveFocus();
  });

  it("tells when nothing more is there, and lets the page scroll without onLeave", () => {
    const onLeave = vi.fn();
    const { rerender } = render(
      <Area names={["1"]} layout={{ "1": [0, 0, 100, 100] }} onLeave={onLeave} />,
    );
    act(() => tile("1").focus());
    expect(press("1", "ArrowRight")).toBe(false);
    expect(onLeave).toHaveBeenCalledWith("right");
    expect(tile("1")).toHaveFocus();

    onLeave.mockReturnValue(false);
    expect(press("1", "ArrowUp")).toBe(true);
    rerender(<Area names={["1"]} layout={{ "1": [0, 0, 100, 100] }} />);
    expect(press("1", "ArrowLeft")).toBe(true);
    expect(tile("1")).toHaveFocus();
  });

  it("does nothing with enabled false", () => {
    const onLeave = vi.fn();
    render(
      <Area
        names={["1", "2"]}
        layout={{ "1": [0, 0, 100, 100], "2": [120, 0, 100, 100] }}
        enabled={false}
        onLeave={onLeave}
      />,
    );
    act(() => tile("1").focus());
    expect(press("1", "ArrowRight")).toBe(true);
    expect(press("1", "ArrowLeft")).toBe(true);
    expect(tile("1")).toHaveFocus();
    expect(onLeave).not.toHaveBeenCalled();
  });

  it("does nothing once the component is gone", () => {
    const onLeave = vi.fn();
    const { unmount } = render(
      <Area names={["1"]} layout={{ "1": [0, 0, 100, 100] }} onLeave={onLeave} />,
    );
    act(() => tile("1").focus());
    expect(press("1", "ArrowRight")).toBe(false);
    expect(onLeave).toHaveBeenCalledTimes(1);
    const last = tile("1");
    unmount();
    expect(fireEvent.keyDown(last, { key: "ArrowRight" })).toBe(true);
    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it("works in StrictMode and on a server", () => {
    const { unmount } = render(
      <Area names={["1", "2"]} layout={{ "1": [0, 0, 100, 100], "2": [120, 0, 100, 100] }} />,
      { wrapper: StrictMode },
    );
    act(() => tile("1").focus());
    expect(press("1", "ArrowRight")).toBe(false);
    expect(tile("2")).toHaveFocus();
    unmount();
    expect(
      renderToString(
        <Area names={["1", "2"]} layout={{ "1": [0, 0, 100, 100], "2": [120, 0, 100, 100] }} />,
      ),
    ).toContain("2");
  });
});

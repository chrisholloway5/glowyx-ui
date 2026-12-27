import { act, fireEvent, render, screen } from "@testing-library/react";
import { type CSSProperties, type ReactNode, StrictMode, useRef } from "react";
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

interface BoxProps {
  name: string;
  at: Rect;
  /** How large all is that it holds, and how far that has been scrolled. */
  holds?: readonly [width: number, height: number] | undefined;
  scrolled?: readonly [x: number, y: number] | undefined;
  style?: CSSProperties | undefined;
  children?: ReactNode;
}

/** A box that scrolls, and takes the focus as browsers let it. jsdom measures none of it. */
function Box({ name, at, holds, scrolled = [0, 0], style, children }: BoxProps) {
  const [x, y, width, height] = at;
  const measure = (element: HTMLElement | null) => {
    if (!element) return;
    element.tabIndex = 0;
    element.getBoundingClientRect = () => new DOMRect(x, y, width, height);
    const sizes = {
      clientWidth: width,
      clientHeight: height,
      scrollWidth: holds?.[0] ?? width,
      scrollHeight: holds?.[1] ?? height,
      scrollLeft: scrolled[0],
      scrollTop: scrolled[1],
    };
    for (const [key, value] of Object.entries(sizes))
      Object.defineProperty(element, key, { value, configurable: true });
  };
  return (
    <section
      aria-label={name}
      ref={measure}
      style={{ overflow: "auto", overflowX: "auto", overflowY: "auto", ...style }}
    >
      {children}
    </section>
  );
}

const tile = (name: string) => screen.getByText(name);
const box = (name: string) => screen.getByRole("region", { name });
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

  it("takes what is scrolled away for somewhere in its box, and only when nothing else is there", () => {
    const shelf = (names: readonly string[], layout: Readonly<Record<string, Rect>>) => (
      <Area names={["side"]} layout={{ side: [0, 0, 50, 60] }}>
        <div
          style={{ overflowY: "auto" }}
          ref={(element) => {
            if (element) element.getBoundingClientRect = () => new DOMRect(100, 0, 100, 100);
          }}
        >
          {names.map((name) => (
            <button key={name} type="button" ref={place(layout)}>
              {name}
            </button>
          ))}
        </div>
      </Area>
    );
    const layout: Readonly<Record<string, Rect>> = {
      gone: [100, -80, 100, 40],
      here: [100, 40, 100, 40],
      later: [100, 120, 100, 40],
    };
    const { unmount } = render(shelf(["gone", "here", "later"], layout));
    act(() => tile("side").focus());
    // Its place is below, but there is nothing to be seen.
    expect(press("side", "ArrowDown")).toBe(true);
    press("side", "ArrowRight");
    expect(tile("here")).toHaveFocus();
    unmount();

    render(shelf(["gone", "later"], layout));
    act(() => tile("side").focus());
    press("side", "ArrowRight");
    expect(tile("gone")).toHaveFocus();
  });

  it.each([
    ["down", "ArrowDown", (rect: Rect): Rect => rect],
    ["right", "ArrowRight", ([x, y, width, height]: Rect): Rect => [y, x, height, width]],
  ])("goes through all of the boxes that scroll round it before it goes on %s", (_, key, turn) => {
    const put = (name: string, rect: Rect) => (
      <button type="button" ref={place({ [name]: turn(rect) })}>
        {name}
      </button>
    );
    const [width, height] = turn([0, 0, 100, 400]).slice(2) as [number, number];
    render(
      <Area names={[]} layout={{}}>
        <Box name="outer" at={turn([0, 0, 100, 100])} holds={[width, height]}>
          <Box name="inner" at={turn([0, 0, 100, 80])} holds={[width, height]}>
            {put("here", [0, 0, 100, 40])}
            {put("later", [0, 240, 100, 40])}
          </Box>
          {put("after", [0, 300, 100, 40])}
        </Box>
        {/* The nearest to be seen. */}
        {put("under", [0, 110, 100, 40])}
      </Area>,
    );
    const comes = vi.fn();
    tile("later").scrollIntoView = comes;
    act(() => tile("here").focus());
    press("here", key);
    expect(tile("later")).toHaveFocus();
    expect(comes).toHaveBeenCalledTimes(1);
    press("later", key);
    expect(tile("after")).toHaveFocus();
  });

  it("enters a box that has the focus itself only where it shows something", () => {
    const layout: Readonly<Record<string, Rect>> = {
      here: [0, 40, 100, 40],
      flat: [0, 20, 100, 0],
      thin: [0, 20, 0, 10],
      later: [0, 120, 100, 40],
      aside: [120, 20, 100, 10],
      under: [0, 220, 100, 40],
    };
    const shelf = (names: readonly string[]) => (
      <Area names={["under"]} layout={layout}>
        <Box name="shelf" at={[0, 0, 100, 100]}>
          {names.map((name) => (
            <button key={name} type="button" ref={place(layout)}>
              {name}
            </button>
          ))}
        </Box>
      </Area>
    );
    const { rerender } = render(shelf(["flat", "thin", "here", "later"]));
    act(() => box("shelf").focus());
    fireEvent.keyDown(box("shelf"), { key: "ArrowDown" });
    expect(tile("here")).toHaveFocus();
    // From outside, the box is no stop as long as something in it can be seen.
    act(() => tile("under").focus());
    press("under", "ArrowUp");
    expect(tile("here")).toHaveFocus();

    rerender(shelf(["flat", "thin", "aside", "later"]));
    act(() => box("shelf").focus());
    fireEvent.keyDown(box("shelf"), { key: "ArrowDown" });
    expect(tile("under")).toHaveFocus();
    press("under", "ArrowUp");
    expect(box("shelf")).toHaveFocus();
  });

  const rtl = { direction: "rtl" } as const;
  const upright = { overflow: "hidden auto", overflowX: "hidden" } as const;
  it.each([
    ["Down", true, [100, 300], [0, 100], undefined],
    ["Down", false, [300, 200], [0, 100], undefined],
    ["Up", true, [100, 300], [0, 100], undefined],
    ["Up", false, [300, 200], [100, 0], undefined],
    ["Right", true, [300, 100], [100, 0], undefined],
    ["Right", false, [200, 300], [100, 0], undefined],
    ["Left", true, [300, 100], [100, 0], undefined],
    ["Left", false, [200, 300], [0, 100], undefined],
    ["Left", true, [200, 100], [0, 0], rtl],
    ["Right", false, [200, 100], [0, 0], rtl],
    ["Right", true, [200, 100], [-100, 0], rtl],
    ["Left", false, [200, 100], [-100, 0], rtl],
    ["Down", true, [300, 300], [0, 0], upright],
    ["Right", false, [300, 300], [0, 0], upright],
  ] as const)(
    "Arrow%s in a text that scrolls: left to the browser is %s, with %j at %j and %j",
    (way, isLeft, holds, scrolled, style) => {
      const layout: Readonly<Record<string, Rect>> = {
        Up: [120, 0, 100, 40],
        Down: [120, 180, 100, 40],
        Left: [0, 60, 100, 40],
        Right: [240, 60, 100, 40],
      };
      render(
        <Area names={Object.keys(layout)} layout={layout}>
          <Box
            name="text"
            at={[120, 60, 100, 100]}
            holds={holds}
            scrolled={scrolled}
            style={style}
          />
        </Area>,
      );
      act(() => box("text").focus());
      expect(fireEvent.keyDown(box("text"), { key: `Arrow${way}` })).toBe(isLeft);
      expect(isLeft ? box("text") : tile(way)).toHaveFocus();
    },
  );

  it("reaches what the selector names, also what Tab doesn't, and nothing else", () => {
    render(
      <Area names={["1", "2"]} layout={wall} selector="[data-tile]">
        <button type="button" data-tile tabIndex={-1} ref={place(wall)}>
          3
        </button>
      </Area>,
    );
    act(() => tile("1").focus());
    press("1", "ArrowRight");
    expect(tile("3")).toHaveFocus();
  });

  it("leaves the arrows alone while the area itself has the focus", () => {
    render(<Area names={["1", "2"]} layout={wall} />);
    const area = tile("1").parentElement as HTMLElement;
    area.tabIndex = -1;
    act(() => area.focus());
    expect(fireEvent.keyDown(area, { key: "ArrowRight" })).toBe(true);
    expect(area).toHaveFocus();
  });

  it("leaves tabs to the side they lie, and out of them the other way", () => {
    render(
      <Area names={["above"]} layout={{ above: [0, 0, 100, 40] }}>
        <div role="tablist">
          <button type="button" role="tab" aria-selected ref={place({ Films: [0, 60, 100, 40] })}>
            Films
          </button>
          <button type="button" role="tab" ref={place({ Series: [120, 60, 100, 40] })}>
            Series
          </button>
        </div>
        <div role="tablist" aria-orientation="vertical">
          <button type="button" role="tab" ref={place({ New: [0, 120, 100, 40] })}>
            New
          </button>
          <button type="button" role="tab" ref={place({ Old: [0, 180, 100, 40] })}>
            Old
          </button>
        </div>
      </Area>,
    );
    act(() => tile("Films").focus());
    expect(press("Films", "ArrowRight")).toBe(true);
    expect(press("Films", "ArrowDown")).toBe(false);
    expect(tile("New")).toHaveFocus();
    expect(press("New", "ArrowDown")).toBe(true);
    expect(tile("New")).toHaveFocus();
    expect(press("New", "ArrowUp")).toBe(true);
  });

  it("goes on where a tile stood that has gone with the focus", () => {
    const names = ["1", "2", "3", "4"];
    const { rerender } = render(<Area names={names} layout={wall} />);
    act(() => tile("3").focus());
    // The press that takes it away, as from a list of one's own.
    press("3", "Enter");
    // Those after it move up: the fourth stands in its place now.
    const moved = { ...wall, "4": wall["3"] as Rect };
    rerender(<Area names={["1", "2", "4"]} layout={moved} />);
    expect(document.body).toHaveFocus();
    // Any other key changes nothing about it.
    expect(fireEvent.keyDown(document.body, { key: "Shift" })).toBe(true);
    expect(fireEvent.keyDown(document.body, { key: "ArrowLeft" })).toBe(false);
    expect(tile("4")).toHaveFocus();
    // Somebody who has left it by a press beside it scrolls the page as ever.
    act(() => tile("4").blur());
    expect(fireEvent.keyDown(document.body, { key: "ArrowLeft" })).toBe(true);
    expect(document.body).toHaveFocus();
    // And so does somebody who was at work elsewhere when it went.
    const elsewhere = document.body.appendChild(document.createElement("button"));
    elsewhere.focus();
    rerender(<Area names={["1", "2"]} layout={wall} />);
    expect(fireEvent.keyDown(elsewhere, { key: "ArrowLeft" })).toBe(true);
    expect(elsewhere).toHaveFocus();
    elsewhere.remove();
    expect(fireEvent.keyDown(document.body, { key: "ArrowLeft" })).toBe(true);
    expect(document.body).toHaveFocus();
    // With the last one there is nowhere to go.
    act(() => tile("2").focus());
    press("2", "Enter");
    rerender(<Area names={[]} layout={wall} />);
    expect(fireEvent.keyDown(document.body, { key: "ArrowLeft" })).toBe(true);
  });

  it("goes on in a shadow root too, where nothing has the focus then", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const container = host
      .attachShadow({ mode: "open" })
      .appendChild(document.createElement("div"));
    const { rerender, unmount } = render(<Area names={["1", "2"]} layout={wall} />, { container });
    const [, second] = container.querySelectorAll("button");
    act(() => second?.focus());
    fireEvent.keyDown(second as Element, { key: "Enter" });
    rerender(<Area names={["1"]} layout={wall} />);
    expect(fireEvent.keyDown(document.body, { key: "ArrowLeft" })).toBe(false);
    expect(host.shadowRoot?.activeElement).toHaveTextContent("1");
    unmount();
    host.remove();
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

  it("stops when enabled turns false", () => {
    const { rerender } = render(<Area names={["1", "2"]} layout={wall} />);
    act(() => tile("1").focus());
    rerender(<Area names={["1", "2"]} layout={wall} enabled={false} />);
    expect(press("1", "ArrowRight")).toBe(true);
    expect(tile("1")).toHaveFocus();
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

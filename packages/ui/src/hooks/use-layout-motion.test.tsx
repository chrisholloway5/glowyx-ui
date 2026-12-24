import { act, render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type MockAnimation, recordAnimate, setReducedMotion } from "../../test/observers.js";
import { type UseLayoutMotionOptions, useLayoutMotion } from "./use-layout-motion.js";

/** Where each element is on the screen: left, top, width, height. */
let layout: Record<string, [number, number, number, number]>;
/** How far the running animations put each one, by its name. */
let offset: Record<string, [number, number]>;
let made: MockAnimation[];
let measure: () => void;

function List({ names, ...options }: { names: string[] } & UseLayoutMotionOptions) {
  const ref = useRef<HTMLUListElement>(null);
  measure = useLayoutMotion(ref, options);
  return (
    <ul ref={ref} data-testid="list">
      {names.map((name) => (
        <li key={name} data-motion-key={name}>
          <span data-motion-steady="">{name}</span>
        </li>
      ))}
    </ul>
  );
}

function Plain({ down }: { down: boolean }) {
  const ref = useRef<HTMLUListElement>(null);
  measure = useLayoutMotion(ref, { selector: "li" });
  return (
    <ul ref={ref}>
      <li>{String(down)}</li>
    </ul>
  );
}

const nameOf = (element: Element) =>
  element.getAttribute("data-motion-key") ?? (element.localName === "ul" ? "list" : "steady");
/** Each glide: who, and the first keyframe. */
const glides = (from = 0) =>
  made.slice(from).map(({ target, keyframes }) => {
    const { offset: _, ...first } = (keyframes as Keyframe[])[0] ?? {};
    return [nameOf(target), first];
  });
const change = (render: () => void) => {
  act(() => measure());
  render();
};

describe("useLayoutMotion", () => {
  beforeEach(() => {
    offset = {};
    layout = { list: [10, 20, 300, 600], a: [10, 20, 300, 100], b: [10, 120, 300, 100] };
    made = recordAnimate();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      const [x, y, width, height] = layout[nameOf(this)] ?? [0, 0, 0, 0];
      const [dx, dy] = offset[nameOf(this)] ?? [0, 0];
      return new DOMRect(x + dx, y + dy, width, height);
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts an element that moved 100 px down 100 px above its new place", () => {
    const { rerender } = render(<List names={["a", "b"]} />);
    expect(made).toEqual([]);
    change(() => {
      Object.assign(layout, { a: [10, 120, 300, 100], b: [10, 20, 300, 100] });
      rerender(<List names={["b", "a"]} />);
    });
    expect(glides()).toEqual([
      ["b", { translate: "0px 100px" }],
      ["a", { translate: "0px -100px" }],
    ]);
    expect(made[0]?.keyframes).toHaveLength(2);
    expect(made[0]?.options).toMatchObject({ duration: 300, composite: "add" });
  });

  it("does nothing in a render that nobody measured for", () => {
    const { rerender } = render(<List names={["a", "b"]} />);
    layout.a = [10, 300, 300, 100];
    rerender(<List names={["a", "b"]} />);
    expect(made).toEqual([]);
  });

  it("goes on from the visible place in mid-glide, and takes the old animation off only then", () => {
    const { rerender } = render(<List names={["a", "b"]} />);
    change(() => {
      layout.a = [10, 220, 300, 100];
      rerender(<List names={["b", "a"]} />);
    });
    expect(glides()).toEqual([["a", { translate: "0px -200px" }]]);
    // Half way there.
    offset.a = [0, -100];
    act(() => measure());
    expect(made[0]?.cancel).not.toHaveBeenCalled();
    made[0]?.cancel?.mockImplementation(() => {
      offset = {};
    });
    layout.a = [10, 20, 300, 100];
    rerender(<List names={["a", "b"]} />);
    expect(made[0]?.cancel).toHaveBeenCalledTimes(1);
    expect(glides(1)).toEqual([["a", { translate: "0px 100px" }]]);
  });

  it("animates nothing with reduced motion", () => {
    setReducedMotion(true);
    const { rerender } = render(<List names={["a", "b"]} />);
    change(() => {
      layout.a = [10, 300, 300, 100];
      rerender(<List names={["b", "a"]} />);
    });
    expect(made).toEqual([]);
  });

  it("leaves alone what is new, what is gone and what `skip` names", () => {
    const { rerender } = render(<List names={["a", "b"]} />);
    change(() => {
      Object.assign(layout, { b: [10, 20, 300, 100], c: [10, 120, 300, 100] });
      rerender(<List names={["b", "c"]} />);
    });
    expect(glides()).toEqual([["b", { translate: "0px 100px" }]]);
    change(() => {
      Object.assign(layout, { c: [10, 20, 300, 100], b: [10, 120, 300, 100] });
      rerender(<List names={["c", "b"]} skip={(one) => nameOf(one) === "b"} />);
    });
    expect(glides(1)).toEqual([["c", { translate: "0px 100px" }]]);
  });

  it("counts no scrolling, of the page or of the container", () => {
    const { rerender } = render(<List names={["a", "b"]} />);
    act(() => measure());
    // The page went up by 50, and the list scrolled by 30.
    layout = { list: [10, -30, 300, 600], a: [10, -60, 300, 100], b: [10, 40, 300, 100] };
    screen.getByTestId("list").scrollTop = 30;
    rerender(<List names={["a", "b"]} />);
    expect(made).toEqual([]);
  });

  it("waits for the render that moves things, but not for ever", () => {
    vi.useFakeTimers({ toFake: ["performance"] });
    const { rerender } = render(<List names={["a", "b"]} />);
    act(() => measure());
    rerender(<List names={["a", "b"]} />);
    layout.a = [10, 60, 300, 100];
    rerender(<List names={["a", "b"]} />);
    expect(made).toHaveLength(1);
    act(() => measure());
    vi.advanceTimersByTime(5000);
    layout.a = [10, 20, 300, 100];
    rerender(<List names={["a", "b"]} />);
    expect(made).toHaveLength(1);
    vi.useRealTimers();
  });

  it("moves an element that was measured hidden, or in a hidden container, not at all", () => {
    layout.a = [0, 0, 0, 0];
    const { rerender } = render(<List names={["a", "b"]} />);
    change(() => {
      layout.a = [10, 300, 300, 100];
      rerender(<List names={["a", "b"]} />);
    });
    change(() => {
      layout = {};
      rerender(<List names={["b", "a"]} />);
    });
    expect(made).toEqual([]);
  });

  it("scales only with `size`, and holds a steady child against it", () => {
    const { rerender } = render(<List names={["a"]} />);
    change(() => {
      layout.a = [10, 20, 300, 200];
      rerender(<List names={["a"]} />);
    });
    expect(made).toEqual([]);
    layout.steady = [10, 20, 300, 400];
    change(() => {
      layout.a = [10, 20, 300, 400];
      rerender(<List names={["a"]} size duration={500} />);
    });
    expect(glides()).toEqual([
      ["a", { translate: "0px -100px" }],
      ["a", { scale: "1 0.5" }],
      ["steady", { scale: "1 2", transformOrigin: "0px 0px" }],
    ]);
    expect(made[1]?.options).toMatchObject({ duration: 500 });
    expect((made.at(2)?.keyframes as Keyframe[] | undefined)?.at(-1)).toMatchObject({
      scale: "1 1",
    });
  });

  it("moves an element without a key as long as React keeps it", () => {
    layout.steady = [10, 20, 300, 100];
    const { rerender } = render(<Plain down={false} />);
    change(() => {
      layout.steady = [10, 50, 300, 100];
      rerender(<Plain down />);
    });
    expect(glides()).toEqual([["steady", { translate: "0px -30px" }]]);
  });

  it("puts things in place at once where elements can't be animated", () => {
    Reflect.deleteProperty(Element.prototype, "animate");
    const { rerender } = render(<List names={["a", "b"]} />);
    expect(() =>
      change(() => {
        layout.a = [10, 300, 300, 100];
        rerender(<List names={["b", "a"]} />);
      }),
    ).not.toThrow();
  });

  it("gives one function, renders on a server and in StrictMode, and stops when it goes", () => {
    const { rerender, unmount } = render(<List names={["a", "b"]} />, { wrapper: StrictMode });
    const first = measure;
    change(() => {
      layout.a = [10, 300, 300, 100];
      rerender(<List names={["b", "a"]} />);
    });
    expect(measure).toBe(first);
    expect(made).toHaveLength(1);
    unmount();
    expect(made[0]?.cancel).toHaveBeenCalled();
    expect(renderToString(<List names={["a"]} />)).toContain("data-motion-key");
  });
});

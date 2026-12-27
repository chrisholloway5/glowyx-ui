import { render } from "@testing-library/react";
import { type RefObject, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type UseScrollSyncOptions, useScrollSync } from "./use-scroll-sync.js";

/** What a stand-in area says about itself. jsdom has no layout, so every number is given. */
interface PaneSpec {
  /** What the area holds, in px. */
  height?: number;
  /** How much of it is seen, in px. */
  view?: number;
  width?: number;
  viewWidth?: number;
  direction?: "rtl" | "ltr";
  /** Stands in for the browser rounding the place it is given. */
  round?: (value: number) => number;
  /** Stands in for the browser stopping at the end, whatever place it is given. */
  stop?: number;
}

interface Pane {
  ref: RefObject<HTMLDivElement | null>;
  element: HTMLDivElement;
}

function makePane(spec: PaneSpec): Pane {
  const element = document.createElement("div");
  if (spec.direction) element.style.direction = spec.direction;
  const height = spec.height ?? 0;
  const view = spec.view ?? 0;
  const wide = Math.max(0, (spec.width ?? 0) - (spec.viewWidth ?? 0));
  const round = spec.round ?? ((value: number) => value);
  const cap = (value: number, most: number, least: number) =>
    spec.stop === undefined
      ? Math.min(Math.max(round(value), least), most)
      : Math.min(spec.stop, most);

  Object.defineProperty(element, "scrollHeight", { configurable: true, get: () => height });
  Object.defineProperty(element, "clientHeight", { configurable: true, get: () => view });
  Object.defineProperty(element, "scrollWidth", { configurable: true, get: () => spec.width ?? 0 });
  Object.defineProperty(element, "clientWidth", {
    configurable: true,
    get: () => spec.viewWidth ?? 0,
  });
  element.scrollTo = (options?: ScrollToOptions | number) => {
    const asked: ScrollToOptions = typeof options === "object" && options !== null ? options : {};
    const top = typeof asked.top === "number" ? asked.top : element.scrollTop;
    const left = typeof asked.left === "number" ? asked.left : element.scrollLeft;
    element.scrollTop = cap(top, Math.max(0, height - view), 0);
    element.scrollLeft = cap(left, wide, -wide);
  };
  document.body.append(element);
  return { ref: { current: element }, element };
}

/** Puts an area at a place and fires the scroll event the browser would fire. */
function scroll(pane: Pane, top: number): void {
  pane.element.scrollTop = top;
  pane.element.dispatchEvent(new Event("scroll"));
}

function scrollX(pane: Pane, left: number): void {
  pane.element.scrollLeft = left;
  pane.element.dispatchEvent(new Event("scroll"));
}

function Sync({
  refs,
  options,
}: {
  refs: readonly RefObject<Element | null>[];
  options?: UseScrollSyncOptions | undefined;
}) {
  useScrollSync(refs, options);
  return null;
}

function mount(panes: readonly Pane[], options?: UseScrollSyncOptions) {
  const view = render(<Sync refs={panes.map((pane) => pane.ref)} options={options} />);
  return {
    ...view,
    /** A new array of the same refs, which starts nothing anew. */
    again(withOptions?: UseScrollSyncOptions | undefined) {
      view.rerender(<Sync refs={panes.map((pane) => pane.ref)} options={withOptions} />);
    },
    with(more: readonly Pane[], withOptions?: UseScrollSyncOptions | undefined) {
      const all = [...panes, ...more];
      view.rerender(<Sync refs={all.map((pane) => pane.ref)} options={withOptions} />);
    },
  };
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useScrollSync", () => {
  it("the others follow the one that is scrolled, by share", () => {
    const first = makePane({ height: 1000, view: 500 });
    const second = makePane({ height: 2000, view: 500 });
    const third = makePane({ height: 1500, view: 500 });
    mount([first, second, third]);

    scroll(first, 250);
    expect([first.element.scrollTop, second.element.scrollTop, third.element.scrollTop]).toEqual([
      250, 750, 500,
    ]);

    // Whichever one is scrolled leads, so another one can take the lead.
    scroll(third, 200);
    expect([first.element.scrollTop, second.element.scrollTop, third.element.scrollTop]).toEqual([
      100, 300, 200,
    ]);
  });

  it("by distance keeps the same number of px from the start", () => {
    const first = makePane({ height: 1000, view: 500 });
    const second = makePane({ height: 2000, view: 500 });
    mount([first, second], { by: "distance" });

    scroll(first, 120);
    expect(second.element.scrollTop).toBe(120);
  });

  it("what a follower fires moves nothing back, also when the browser rounded", () => {
    const first = makePane({ height: 1500, view: 500 });
    const second = makePane({ height: 1500, view: 500 });
    const third = makePane({
      height: 1500,
      view: 500,
      round: (value) => Math.floor(value / 5) * 5,
    });
    mount([first, second, third]);

    scroll(first, 997);
    expect([first.element.scrollTop, second.element.scrollTop, third.element.scrollTop]).toEqual([
      997, 997, 995,
    ]);

    // The event of that setting comes later. It is the follower's own, and does nothing.
    third.element.dispatchEvent(new Event("scroll"));
    expect([first.element.scrollTop, second.element.scrollTop, third.element.scrollTop]).toEqual([
      997, 997, 995,
    ]);
  });

  it("what a follower fires moves nothing back, also when the browser stopped at the end", () => {
    const first = makePane({ height: 1500, view: 500 });
    const second = makePane({ height: 1500, view: 500, stop: 900 });
    mount([first, second]);

    scroll(first, 1000);
    expect(second.element.scrollTop).toBe(900);

    second.element.dispatchEvent(new Event("scroll"));
    expect(first.element.scrollTop).toBe(1000);
  });

  it("leaves the others at their start while Safari pulls one beyond its own", () => {
    const first = makePane({ height: 1500, view: 500 });
    const second = makePane({ height: 1500, view: 500 });
    mount([first, second]);
    scroll(first, 100);
    expect(second.element.scrollTop).toBe(100);
    scroll(first, -60);
    expect(second.element.scrollTop).toBe(0);
  });

  it("an area with nothing to scroll neither leads nor follows", () => {
    const first = makePane({ height: 1000, view: 500 });
    const still = makePane({ height: 500, view: 500 });
    mount([first, still]);

    scroll(first, 250);
    expect(still.element.scrollTop).toBe(0);

    still.element.scrollTop = 100;
    still.element.dispatchEvent(new Event("scroll"));
    expect(first.element.scrollTop).toBe(250);
  });

  it("from right to left the follower gets the sign of its own direction", () => {
    const first = makePane({ width: 1500, viewWidth: 500 });
    const second = makePane({ width: 2500, viewWidth: 500, direction: "rtl" });
    mount([first, second], { axis: "x" });

    scrollX(first, 500);
    expect(second.element.scrollLeft).toBe(-1000);

    // The one from right to left leads too, and counts from its own right.
    scrollX(second, -500);
    expect(first.element.scrollLeft).toBe(250);
  });

  it("enabled false lets them loose, and true brings them together again", () => {
    const first = makePane({ height: 1000, view: 500 });
    const second = makePane({ height: 2000, view: 500 });
    const view = mount([first, second]);

    scroll(first, 250);
    expect(second.element.scrollTop).toBe(750);

    view.again({ enabled: false });
    scroll(first, 500);
    expect(second.element.scrollTop).toBe(750);

    view.again({});
    expect(second.element.scrollTop).toBe(1500);
  });

  it("lets one lead that has grown since, at the second scrolling at the latest", () => {
    const first = makePane({ height: 1000, view: 500 });
    const second = makePane({ height: 2000, view: 500 });
    const view = mount([first, second]);
    scroll(first, 250);
    Object.defineProperty(second.element, "scrollHeight", { value: 2500 });
    // Perhaps the browser has moved it, and perhaps a person.
    scroll(second, 800);
    expect([first.element.scrollTop, second.element.scrollTop]).toEqual([250, 800]);
    scroll(second, 1000);
    expect(first.element.scrollTop).toBe(250);
    scroll(second, 2000);
    expect(first.element.scrollTop).toBe(500);

    scroll(first, 250);
    view.again({ enabled: false });
    Object.defineProperty(second.element, "scrollHeight", { value: 1500 });
    scroll(second, 0);
    view.again();
    expect(first.element.scrollTop).toBe(0);
  });

  it("takes the one that was scrolled last when they are brought together", () => {
    const first = makePane({ height: 1000, view: 500 });
    const second = makePane({ height: 2000, view: 500 });
    const view = mount([first, second]);
    scroll(first, 250);
    view.again({ enabled: false });
    scroll(second, 1500);
    view.again();
    expect(first.element.scrollTop).toBe(500);
  });

  it("leaves them where they are when nothing has changed", () => {
    const first = makePane({ height: 1000, view: 500 });
    const second = makePane({ height: 2000, view: 500 });
    const view = mount([first, second]);
    scroll(first, 250);
    const asked = vi.spyOn(second.element, "scrollTo");
    view.again();
    expect(asked).not.toHaveBeenCalled();
    view.again({ by: "distance" });
    expect(second.element.scrollTop).toBe(250);
  });

  it("begins with the place of one that is scrolled already", () => {
    const first = makePane({ height: 1000, view: 500 });
    const second = makePane({ height: 2000, view: 500 });
    second.element.scrollTop = 750;
    mount([first, second]);
    expect(first.element.scrollTop).toBe(250);
  });

  it("takes an area that comes later, and leaves nothing behind", () => {
    const first = makePane({ height: 1000, view: 500 });
    const second = makePane({ height: 2000, view: 500 });
    const later = makePane({ height: 1500, view: 500 });
    const view = mount([first, second]);

    scroll(first, 250);
    expect(second.element.scrollTop).toBe(750);

    view.again();
    expect(second.element.scrollTop).toBe(750);

    view.with([later]);
    expect(later.element.scrollTop).toBe(500);

    view.unmount();
    scroll(first, 500);
    expect([first.element.scrollTop, second.element.scrollTop, later.element.scrollTop]).toEqual([
      500, 750, 500,
    ]);
  });

  it("works in StrictMode and on a server", () => {
    const first = makePane({ height: 1000, view: 500 });
    const second = makePane({ height: 2000, view: 500 });
    const view = render(
      <StrictMode>
        <Sync refs={[first.ref, second.ref]} />
      </StrictMode>,
    );

    scroll(first, 250);
    expect(second.element.scrollTop).toBe(750);
    view.unmount();

    expect(renderToString(<Sync refs={[first.ref, second.ref]} />)).toBe("");
  });
});

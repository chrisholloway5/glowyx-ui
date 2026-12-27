import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MockResizeObserver, setReducedMotion, triggerResize } from "../../test/observers.js";
import {
  type PanZoomView,
  type UsePanZoomOptions,
  type UsePanZoomReturn,
  usePanZoom,
} from "./use-pan-zoom.js";

let api: UsePanZoomReturn;
const onLink = vi.fn();

/** A picture of 800 by 400 in a frame of 400 by 200: at a zoom of 1 it is 400 by 200. */
function Frame(options: Partial<UsePanZoomOptions>) {
  api = usePanZoom({ content: { width: 800, height: 400 }, ...options });
  return (
    // biome-ignore lint/a11y/useSemanticElements: a frame is no fieldset.
    <div
      ref={(element) => api.frameRef(element)}
      {...api.frameProps}
      role="group"
      aria-label="Plan"
    >
      <div ref={api.contentRef} {...api.contentProps} data-testid="content">
        <button type="button" onClick={onLink}>
          Room 4
        </button>
        <input aria-label="Name" />
      </div>
      <a href="#legend">Legend</a>
    </div>
  );
}

/** Somebody who keeps the view, and may have a say in it. */
function Kept({
  first,
  keep = (next) => next,
}: {
  first: PanZoomView;
  keep?: (next: PanZoomView, now: PanZoomView) => PanZoomView;
}) {
  const [view, setView] = useState(first);
  return <Frame view={view} onViewChange={(next) => setView((now) => keep(next, now))} />;
}

const frame = () => screen.getByRole("group", { name: "Plan" });
const content = () => screen.getByTestId("content");
const wait = (ms = 16) => act(() => vi.advanceTimersByTime(ms));
/** Long enough for any glide, and for a wheel to rest. */
const settle = () => wait(400);
const resize = (width: number, height: number) => act(() => triggerResize(frame(), width, height));

/** Where a place of the content is in the frame, in px from its top left corner. */
function whereIs({ x, y }: { x: number; y: number }, width = 400, height = 200) {
  const { view } = api;
  const scale = Math.min(width / 800, height / 400) * view.zoom;
  return {
    x: width / 2 + (x - view.x) * 800 * scale,
    y: height / 2 + (y - view.y) * 400 * scale,
  };
}
const near = (at: { x: number; y: number }) => ({
  x: expect.closeTo(at.x, 6),
  y: expect.closeTo(at.y, 6),
});

type Pointer = { id?: number; type?: string; target?: Element };
function pointer(name: string, x: number, y: number, { id = 1, type = "mouse", target }: Pointer) {
  fireEvent(
    target ?? frame(),
    new PointerEvent(name, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      pointerId: id,
      pointerType: type,
      isPrimary: id === 1,
      button: name === "pointermove" ? -1 : 0,
      buttons: name === "pointerup" ? 0 : 1,
    }),
  );
}
const down = (x: number, y: number, who: Pointer = {}) => pointer("pointerdown", x, y, who);
const move = (x: number, y: number, who: Pointer = {}) => {
  pointer("pointermove", x, y, { target: document.body, ...who });
  wait();
};
const up = (x: number, y: number, who: Pointer = {}) =>
  pointer("pointerup", x, y, { target: document.body, ...who });

/** Turns the wheel, and says whether the page may still scroll or zoom. */
function wheel(deltaY: number, init: WheelEventInit = {}) {
  const event = createEvent.wheel(frame(), {
    deltaY,
    clientX: 200,
    clientY: 100,
    ...init,
    cancelable: true,
  });
  fireEvent(frame(), event);
  wait();
  return !event.defaultPrevented;
}

function setup(options: Partial<UsePanZoomOptions> = {}) {
  const page = render(<Frame {...options} />);
  resize(400, 200);
  return page;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 400, 200),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  onLink.mockClear();
});

describe("usePanZoom", () => {
  it("shows the whole content on a server, sized by the frame alone", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToString(<Frame />);
    expect(html).toContain("width:min(100cqw, 200cqh);height:min(100cqh, 50cqw)");
    expect(html).toContain("transform:translate(-50%, -50%) scale(1)");
    expect(renderToString(<Frame actualSize />)).toContain("width:800px;height:400px");
    expect(error).not.toHaveBeenCalled();
  });

  it("begins with defaultView, moved only as far as the frame needs", () => {
    const onViewChange = vi.fn();
    setup({ defaultView: { x: 0.4, y: 0.6, zoom: 4 }, onViewChange });
    expect(api.view).toEqual({ x: 0.4, y: 0.6, zoom: 4 });
    expect(onViewChange).not.toHaveBeenCalled();
    expect(content().style.transform).toBe("translate(-10%, -90%) scale(4)");
  });

  describe("the wheel", () => {
    it("scrolls the page without Ctrl", () => {
      setup();
      expect(wheel(-100)).toBe(true);
      expect(api.view.zoom).toBe(1);
    });

    it.each([{ ctrlKey: true }, { metaKey: true }])("zooms towards the pointer with %o", (key) => {
      setup({ defaultView: { x: 0.5, y: 0.5, zoom: 2 } });
      const place = { x: 0.6, y: 0.4 };
      const before = whereIs(place);
      expect(wheel(-100, { ...key, clientX: before.x, clientY: before.y })).toBe(false);
      expect(api.view.zoom).toBeCloseTo(2 * Math.exp(0.25));
      expect(whereIs(place)).toEqual(near(before));
    });

    it("counts every turn, also of one frame", () => {
      setup();
      const turn = () =>
        fireEvent.wheel(frame(), { deltaY: -10, ctrlKey: true, clientX: 200, clientY: 100 });
      turn();
      turn();
      wait();
      expect(api.view.zoom).toBeCloseTo(Math.exp(0.2));
    });

    it("stops at the limits, and still keeps the page from zooming", () => {
      setup({ maxZoom: 1.2 });
      expect(wheel(-1000, { ctrlKey: true })).toBe(false);
      expect(api.view.zoom).toBe(1.2);
      expect(wheel(-1000, { ctrlKey: true })).toBe(false);
      expect(api.view.zoom).toBe(1.2);
      wheel(9000, { ctrlKey: true });
      expect(api.view.zoom).toBe(1);
    });

    it("can zoom always, or never", () => {
      const { rerender } = setup({ wheel: "always" });
      expect(wheel(-10)).toBe(false);
      expect(api.view.zoom).toBeGreaterThan(1);
      const { zoom } = api.view;
      rerender(<Frame wheel="off" />);
      expect(wheel(-10, { ctrlKey: true })).toBe(true);
      expect(api.view.zoom).toBe(zoom);
    });

    it("tells the view it ends with once it rests", () => {
      const onViewCommitted = vi.fn();
      setup({ onViewCommitted });
      wheel(-10, { ctrlKey: true });
      wheel(-10, { ctrlKey: true });
      expect(content().style.willChange).toBe("transform");
      expect(onViewCommitted).not.toHaveBeenCalled();
      settle();
      expect(onViewCommitted.mock.calls).toEqual([[api.view]]);
      expect(content().style.willChange).toBe("");
    });
  });

  describe("a drag", () => {
    it("moves the content with the pointer, and ends with it", () => {
      const onViewCommitted = vi.fn();
      setup({ defaultView: { x: 0.5, y: 0.5, zoom: 4 }, onViewCommitted });
      down(200, 100);
      move(210, 100);
      expect(api.dragging).toBe(true);
      expect(frame().style.cursor).toBe("grabbing");
      move(250, 120);
      // From where it was taken, at 210, to 250.
      expect(api.view.x).toBeCloseTo(0.5 - 40 / 1600);
      expect(api.view.y).toBeCloseTo(0.5 - 20 / 800);
      up(250, 120);
      expect(api.dragging).toBe(false);
      expect(onViewCommitted).toHaveBeenCalledTimes(1);
      const { view } = api;
      move(300, 100);
      expect(api.view).toEqual(view);
    });

    it("draws each step at once, whether or not React has rendered", () => {
      setup({ defaultView: { x: 0.5, y: 0.5, zoom: 4 } });
      down(200, 100);
      pointer("pointermove", 210, 100, { target: document.body });
      pointer("pointermove", 290, 100, { target: document.body });
      wait();
      expect(content().style.transform).toBe("translate(-30%, -50%) scale(4)");
    });

    it("can't lose the content", () => {
      const { rerender } = setup({ defaultView: { x: 0.5, y: 0.5, zoom: 2 } });
      const pull = () => {
        down(200, 100);
        move(210, 100);
        move(9000, 100);
        up(9000, 100);
      };
      pull();
      expect(whereIs({ x: 0, y: 0 }).x).toBeCloseTo(0);
      rerender(<Frame bounds="contain" />);
      pull();
      expect(whereIs({ x: 0, y: 0 }).x).toBeCloseTo(200);
      rerender(<Frame bounds="none" />);
      pull();
      expect(whereIs({ x: 0, y: 0 }).x).toBeGreaterThan(400);
    });

    it("leaves a click alone that moved a little, and presses nothing after a drag", () => {
      setup({ defaultView: { x: 0.5, y: 0.5, zoom: 2 } });
      const button = screen.getByRole("button");
      down(200, 100, { target: button });
      move(202, 101);
      up(202, 101, { target: button });
      fireEvent.click(button);
      expect(onLink).toHaveBeenCalledTimes(1);
      expect(api.view.x).toBe(0.5);

      down(200, 100, { target: button });
      move(240, 100);
      up(240, 100, { target: button });
      fireEvent.click(button);
      expect(onLink).toHaveBeenCalledTimes(1);
      // A later press by keyboard is one of its own.
      wait();
      fireEvent.click(button);
      expect(onLink).toHaveBeenCalledTimes(2);
    });

    it("doesn't begin in a field, or where nothing can move", () => {
      const { rerender } = setup({ defaultView: { x: 0.5, y: 0.5, zoom: 2 } });
      down(200, 100, { target: screen.getByRole("textbox") });
      move(260, 100);
      expect(api.dragging).toBe(false);
      up(260, 100);
      act(() => api.fit());
      settle();
      rerender(<Frame />);
      down(200, 100);
      move(260, 100);
      expect(api.dragging).toBe(false);
      expect(frame().style.cursor).toBe("");
    });

    it("ends when the browser takes the pointer away, or it is let go elsewhere", () => {
      setup({ defaultView: { x: 0.5, y: 0.5, zoom: 2 } });
      down(200, 100);
      move(220, 100);
      pointer("pointercancel", 220, 100, { target: document.body });
      expect(api.dragging).toBe(false);

      down(200, 100);
      move(220, 100);
      expect(api.dragging).toBe(true);
      fireEvent(
        document.body,
        new PointerEvent("pointermove", { bubbles: true, pointerId: 1, pointerType: "mouse" }),
      );
      expect(api.dragging).toBe(false);
    });

    it("goes on when a render gives React's ref another function", () => {
      const { rerender } = setup({ defaultView: { x: 0.5, y: 0.5, zoom: 2 } });
      down(200, 100);
      move(210, 100);
      rerender(<Frame maxZoom={9} />);
      wait();
      const { x } = api.view;
      move(250, 100);
      expect(api.view.x).toBeLessThan(x);
      expect(api.dragging).toBe(true);
    });

    it("stops when it is disabled", () => {
      const { rerender } = setup({ defaultView: { x: 0.5, y: 0.5, zoom: 2 } });
      down(200, 100);
      move(220, 100);
      rerender(<Frame disabled />);
      expect(api.dragging).toBe(false);
      expect(frame()).not.toHaveAttribute("tabindex");
      expect(wheel(-10, { ctrlKey: true })).toBe(true);
    });
  });

  describe("fingers", () => {
    const one = { id: 1, type: "touch" };
    const two = { id: 2, type: "touch" };

    it("scroll the page until the content is enlarged", () => {
      setup({ bounds: "none" });
      expect(frame().style.touchAction).toBe("pan-y");
      down(200, 100, one);
      move(260, 100, one);
      expect(api.view.x).toBe(0.5);
      up(260, 100, one);
      act(() => api.zoomTo(2));
      settle();
      expect(frame().style.touchAction).toBe("none");
      down(200, 100, one);
      move(260, 100, one);
      expect(api.dragging).toBe(true);
    });

    it("move it from a field too, where they mark nothing", () => {
      setup({ defaultView: { x: 0.5, y: 0.5, zoom: 2 } });
      down(200, 100, { ...one, target: screen.getByRole("textbox") });
      move(260, 100, one);
      expect(api.dragging).toBe(true);
    });

    it("pinch towards the place between them, and one goes on alone", () => {
      setup();
      down(150, 100, one);
      down(250, 100, two);
      move(100, 100, one);
      move(300, 100, two);
      expect(api.view.zoom).toBeCloseTo(2);
      expect(api.view.x).toBeCloseTo(0.5);
      // Both move to the right: the content goes with them.
      move(150, 100, one);
      move(350, 100, two);
      expect(whereIs({ x: 0.5, y: 0.5 }).x).toBeCloseTo(250);
      up(350, 100, two);
      move(100, 100, one);
      expect(whereIs({ x: 0.5, y: 0.5 }).x).toBeCloseTo(200);
      up(100, 100, one);
      expect(api.dragging).toBe(false);
    });

    it("end a pinch at rest when both leave before it is enlarged", () => {
      const onViewCommitted = vi.fn();
      setup({ minZoom: 0.5, onViewCommitted });
      down(100, 100, one);
      down(300, 100, two);
      move(150, 100, one);
      move(250, 100, two);
      up(250, 100, two);
      up(150, 100, one);
      expect(api.view.zoom).toBeCloseTo(0.5);
      expect(onViewCommitted).toHaveBeenCalledTimes(1);
      expect(content().style.willChange).toBe("");
    });

    it("keep the page from scrolling when there are two", () => {
      setup();
      const touches = (count: number) => {
        const event = new Event("touchmove", { bubbles: true, cancelable: true });
        Object.assign(event, { touches: Array.from({ length: count }) });
        frame().dispatchEvent(event);
        return event.defaultPrevented;
      };
      expect([touches(1), touches(2)]).toEqual([false, true]);
    });
  });

  it("ends a glide that began in the middle of a drag where the glide ends", () => {
    const onViewCommitted = vi.fn();
    setup({ defaultView: { x: 0.5, y: 0.5, zoom: 2 }, onViewCommitted });
    down(200, 100);
    move(220, 100);
    act(() => api.zoomTo(4));
    wait(32);
    up(220, 100);
    expect(onViewCommitted).not.toHaveBeenCalled();
    settle();
    expect(api.view.zoom).toBe(4);
    expect(onViewCommitted.mock.calls).toEqual([[api.view]]);
  });

  describe("a double press", () => {
    const press = (x: number, target?: Element) => {
      down(x, 100, { ...(target && { target }) });
      up(x, 100, { target: target ?? document.body });
    };

    it("goes to 2.5 at that place, and back", () => {
      setup();
      press(280);
      press(280);
      settle();
      expect(api.view.zoom).toBe(2.5);
      expect(whereIs({ x: 0.7, y: 0.5 }).x).toBeCloseTo(280);
      press(100);
      press(100);
      settle();
      expect(api.view).toEqual({ x: 0.5, y: 0.5, zoom: 1 });
    });

    it("marks no text", () => {
      setup();
      const marks = () =>
        fireEvent(content(), new Event("selectstart", { cancelable: true, bubbles: true }));
      down(280, 100);
      expect(marks()).toBe(true);
      up(280, 100);
      down(280, 100);
      expect(marks()).toBe(false);
      up(280, 100);
    });

    it("isn't one on a button, slowly, or in two places", () => {
      setup();
      press(200, screen.getByRole("button"));
      press(200, screen.getByRole("button"));
      settle();
      press(100);
      press(300);
      settle();
      press(300);
      settle();
      expect(api.view.zoom).toBe(1);
    });
  });

  describe("the keys", () => {
    const key = (key: string, init = {}) => {
      const free = fireEvent.keyDown(frame(), { key, ...init });
      settle();
      return free;
    };

    it("zoom, move and fit", () => {
      setup();
      expect(key("+")).toBe(false);
      expect(api.view.zoom).toBe(1.5);
      key("=");
      expect(api.view.zoom).toBe(2.25);
      key("ArrowRight");
      expect(api.view.x).toBeCloseTo(0.5 + 50 / 900);
      key("ArrowUp");
      expect(api.view.y).toBeCloseTo(0.5 - 25 / 450);
      key("-");
      expect(api.view.zoom).toBe(1.5);
      key("0");
      expect(api.view).toEqual({ x: 0.5, y: 0.5, zoom: 1 });
    });

    it("are left to the page when nothing can move, and to the browser with Ctrl", () => {
      setup();
      expect(key("ArrowDown")).toBe(true);
      expect(key("+", { ctrlKey: true })).toBe(true);
      expect(key("a")).toBe(true);
      expect(api.view.zoom).toBe(1);
    });

    it("are left to what is inside", () => {
      setup();
      expect(fireEvent.keyDown(screen.getByRole("textbox"), { key: "0" })).toBe(true);
      expect(fireEvent.keyDown(screen.getByRole("button"), { key: "+" })).toBe(true);
      settle();
      expect(api.view.zoom).toBe(1);
    });
  });

  describe("the functions", () => {
    it("glide, and count from where a glide is going", () => {
      const views: number[] = [];
      setup({ onViewChange: ({ zoom }) => views.push(zoom) });
      act(() => api.zoomBy(2));
      wait(32);
      expect(api.view.zoom).toBeGreaterThan(1);
      expect(api.view.zoom).toBeLessThan(2);
      act(() => api.zoomBy(2));
      settle();
      expect(api.view.zoom).toBe(4);
      expect(views).toEqual([...views].sort((a, b) => a - b));
    });

    it("keep the place given to them still all the way", () => {
      setup({ defaultView: { x: 0.5, y: 0.5, zoom: 2 } });
      const place = { x: 0.6, y: 0.45 };
      const before = whereIs(place);
      act(() => api.zoomTo(6, place));
      for (let frames = 0; frames < 15; frames++) {
        wait();
        expect(whereIs(place)).toEqual(near(before));
      }
      expect(api.view.zoom).toBe(6);
    });

    it("jump with reduced motion", () => {
      act(() => setReducedMotion(true));
      const onViewCommitted = vi.fn();
      setup({ onViewCommitted });
      act(() => api.zoomBy(2));
      expect(api.view.zoom).toBe(2);
      expect(onViewCommitted).toHaveBeenCalledTimes(1);
    });

    it("show a part, fill the frame, and fit", () => {
      render(<Frame />);
      resize(400, 400);
      act(() => api.showArea({ x: 0.5, y: 0.5, width: 0.25, height: 0.1 }));
      settle();
      expect(api.view).toEqual({ x: 0.625, y: expect.closeTo(0.55), zoom: 4 });
      act(() => api.showArea({ x: 0.3, y: 0.4, width: 0, height: 0 }));
      settle();
      expect(api.view).toEqual({ x: 0.3, y: 0.4, zoom: 4 });
      act(() => api.fill());
      settle();
      expect(api.view.zoom).toBe(2);
      act(() => api.fit());
      settle();
      expect(api.view).toEqual({ x: 0.5, y: 0.5, zoom: 1 });
    });

    it("work while it is disabled, and do nothing before there is a frame", () => {
      const { result } = { result: setup({ disabled: true }) };
      act(() => api.zoomBy(2));
      settle();
      expect(api.view.zoom).toBe(2);
      result.unmount();
      act(() => api.zoomBy(2));
      settle();
      expect(api.view.zoom).toBe(2);
    });

    it("stay the same functions", () => {
      const { rerender } = setup();
      const { zoomBy, fit, frameRef } = api;
      rerender(<Frame maxZoom={3} />);
      expect([api.zoomBy, api.fit, api.frameRef]).toEqual([zoomBy, fit, frameRef]);
    });
  });

  it("with actualSize, 1 is the content's own size", () => {
    setup({ actualSize: true, minZoom: 0.1 });
    expect(frame().style.touchAction).toBe("none");
    act(() => api.panBy(80, 0));
    settle();
    expect(api.view).toEqual({ x: 0.6, y: 0.5, zoom: 1 });
    act(() => api.fit());
    settle();
    expect(api.view.zoom).toBe(0.5);
    expect(frame().style.touchAction).toBe("pan-y");
  });

  it("keeps the middle when the frame changes its size, within the bounds", () => {
    setup({ defaultView: { x: 0.3, y: 0.7, zoom: 4 } });
    resize(300, 300);
    expect(api.view).toEqual({ x: 0.3, y: expect.closeTo(0.7), zoom: 4 });
    // Hidden, and there again.
    resize(0, 0);
    resize(400, 200);
    expect(api.view.x).toBe(0.3);
    act(() => api.showArea({ x: 0, y: 0, width: 0.5, height: 0.5 }));
    settle();
    expect(api.view).toEqual({ x: 0.25, y: 0.25, zoom: 2 });
    // Wider: the frame shows more of it, so its edge would come in.
    resize(800, 200);
    expect(api.view.x).toBe(0.5);
  });

  it("keeps to the bounds when the frame changes its size during a glide", () => {
    setup({ defaultView: { x: 0.5, y: 0.5, zoom: 4 } });
    act(() => api.showArea({ x: 0, y: 0, width: 0.5, height: 0.5 }));
    wait(32);
    resize(800, 200);
    settle();
    // The whole width is in the frame now, so it stays in the middle.
    expect(api.view).toEqual({ x: 0.5, y: 0.25, zoom: 2 });
  });

  it("keeps to the bounds when the content or the limits change", () => {
    const { rerender } = setup({ defaultView: { x: 0.2, y: 0.5, zoom: 4 } });
    rerender(<Frame maxZoom={2} />);
    expect(api.view).toEqual({ x: 0.25, y: 0.5, zoom: 2 });
    // The next picture is upright: all its width is in the frame.
    rerender(<Frame maxZoom={2} content={{ width: 200, height: 400 }} />);
    expect(api.view).toEqual({ x: 0.5, y: 0.5, zoom: 2 });
  });

  describe("the focus on something inside", () => {
    /** Puts the button at this place of the window, and the focus on it as Tab does. */
    const focus = (left: number, top: number, byKeyboard = true, role = "button", ms = 400) => {
      const button = screen.getByRole(role);
      button.getBoundingClientRect = () => new DOMRect(left, top, 80, 30);
      const matches = (selector: string) =>
        selector === ":focus-visible"
          ? byKeyboard
          : Element.prototype.matches.call(button, selector);
      Object.assign(button, { matches });
      act(() => button.focus());
      wait(ms);
    };

    it("moves what is out of view into it, and not further than that", () => {
      setup({ defaultView: { x: 0.5, y: 0.5, zoom: 4 } });
      focus(500, 60);
      // Its end stood at 580, and stands 8px from the edge at 400.
      expect(api.view).toEqual({ x: expect.closeTo(0.5 + 188 / 1600), y: 0.5, zoom: 4 });
    });

    it("moves nothing for what lies over the content, or close to the edge", () => {
      setup({ defaultView: { x: 0.5, y: 0.5, zoom: 4 } });
      focus(500, 60, true, "link");
      expect(api.view.x).toBe(0.5);
      focus(318, 2);
      expect(api.view).toEqual({ x: 0.5, y: 0.5, zoom: 4 });
    });

    it("moves nothing for what is in view, or was pressed", () => {
      const { rerender } = setup({ defaultView: { x: 0.5, y: 0.5, zoom: 4 } });
      focus(100, 60);
      expect(api.view.x).toBe(0.5);
      act(() => screen.getByRole("button").blur());
      focus(500, 60, false);
      expect(api.view.x).toBe(0.5);
      act(() => screen.getByRole("button").blur());
      rerender(<Frame disabled />);
      focus(-300, 60);
      expect(api.view.x).toBeLessThan(0.5);
    });

    it("keeps the page at the frame when the browser scrolls it late to where that was", () => {
      setup({ defaultView: { x: 0.5, y: 0.5, zoom: 4 } });
      const stay = vi.fn();
      Object.assign(frame(), { scrollIntoView: stay });
      focus(500, 60, true, "button", 100);
      stay.mockClear();
      fireEvent.scroll(document);
      expect(stay).toHaveBeenCalledExactlyOnceWith({ block: "nearest", inline: "nearest" });
      settle();
      stay.mockClear();
      // From then on the page is scrolled by somebody.
      fireEvent.scroll(document);
      expect(stay).not.toHaveBeenCalled();
    });

    it("moves nothing under a mouse that presses a field", () => {
      setup({ defaultView: { x: 0.5, y: 0.5, zoom: 4 } });
      down(390, 60, { target: screen.getByRole("textbox") });
      focus(350, 60, true, "textbox");
      expect(api.view.x).toBe(0.5);
    });
  });

  describe("a view that somebody else keeps", () => {
    it("is drawn as it is", () => {
      const { rerender } = setup({ view: { x: 0.2, y: 0.5, zoom: 1 } });
      expect(content().style.transform).toBe("translate(-20%, -50%) scale(1)");
      rerender(<Frame view={{ x: 0.5, y: 0.5, zoom: 3 }} />);
      expect(api.view.zoom).toBe(3);
      expect(content().style.transform).toBe("translate(-50%, -50%) scale(3)");
    });

    it("stays when a change is refused", () => {
      const onViewChange = vi.fn();
      setup({ view: { x: 0.5, y: 0.5, zoom: 2 }, onViewChange });
      down(200, 100);
      move(210, 100);
      move(250, 100);
      expect(onViewChange).toHaveBeenCalled();
      expect(content().style.transform).toBe("translate(-50%, -50%) scale(2)");
      wheel(-10, { ctrlKey: true });
      expect(content().style.transform).toBe("translate(-50%, -50%) scale(2)");
    });

    it("moves as they let it", () => {
      render(
        <Kept
          first={{ x: 0.5, y: 0.5, zoom: 2 }}
          keep={(next) => ({ ...next, y: 0.5, zoom: Math.round(next.zoom) })}
        />,
      );
      resize(400, 200);
      act(() => api.zoomBy(2));
      settle();
      expect(api.view).toEqual({ x: 0.5, y: 0.5, zoom: 4 });
    });
  });

  it("takes any content's size until it is known", () => {
    setup({ content: { width: 0, height: 0 } });
    expect(content().style.width).toBe("100cqw");
    act(() => api.zoomBy(2));
    settle();
    expect(api.view).toEqual({ x: 0.5, y: 0.5, zoom: 2 });
  });

  it("lets go of everything when it goes, also in the middle of a drag", async () => {
    const onViewCommitted = vi.fn();
    const { unmount } = render(
      <Frame defaultView={{ x: 0.5, y: 0.5, zoom: 2 }} onViewCommitted={onViewCommitted} />,
      { wrapper: StrictMode },
    );
    resize(400, 200);
    const removed = vi.spyOn(document, "removeEventListener");
    down(200, 100);
    move(220, 100);
    unmount();
    await act(async () => {});
    expect(removed.mock.calls.map(([name]) => name)).toContain("pointermove");
    expect([...MockResizeObserver.instances].flatMap((one) => [...one.elements])).toEqual([]);
    move(260, 100);
    expect(onViewCommitted).not.toHaveBeenCalled();
  });

  it("tells nobody of a view once it has gone", async () => {
    const onViewChange = vi.fn();
    const { unmount } = setup({ defaultView: { x: 0.5, y: 0.5, zoom: 2 }, onViewChange });
    down(200, 100);
    move(220, 100);
    pointer("pointermove", 260, 100, { target: document.body });
    onViewChange.mockClear();
    unmount();
    await act(async () => {});
    expect(onViewChange).not.toHaveBeenCalled();
  });
});

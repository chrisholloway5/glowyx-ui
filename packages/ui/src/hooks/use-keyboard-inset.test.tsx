import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { type UseKeyboardInsetOptions, useKeyboardInset } from "./use-keyboard-inset.js";

interface Phone {
  /** The page's own height, which most browsers leave alone. */
  page?: number;
  width?: number;
  height?: number;
  offsetTop?: number;
  scale?: number;
}

const start = { page: 800, width: 390, height: 800, offsetTop: 0, scale: 1 };
let view: EventTarget & { height: number; offsetTop: number; scale: number };

/** Changes what is seen of the page, without telling anybody. */
function set(now: Phone) {
  const { page, width, ...seen } = { ...start, ...now };
  vi.stubGlobal("innerHeight", page);
  vi.stubGlobal("innerWidth", width);
  Object.assign(view, seen);
}

const frame = () => act(() => vi.advanceTimersByTime(20));

/** jsdom has no visual viewport and no keyboard. */
function change(now: Phone, event = "resize") {
  set(now);
  view.dispatchEvent(new Event(event));
  frame();
}

const renders = vi.fn();
let inset = () => -1;

function Bar({ name = "bar", ...options }: { name?: string } & UseKeyboardInsetOptions) {
  const keyboard = useKeyboardInset(options);
  renders();
  inset = keyboard.inset;
  return (
    <div ref={keyboard.ref} data-testid={name}>
      <input />
      {keyboard.open ? "open" : "closed"}
    </div>
  );
}

function Later({ shown }: { shown: boolean }) {
  const { ref, open } = useKeyboardInset();
  return (
    <>
      <p>{open ? "open" : "closed"}</p>
      {shown && <div ref={ref} data-testid="bar" />}
    </>
  );
}

const variable = (name = "bar") =>
  screen.getByTestId(name).style.getPropertyValue("--glowyx-keyboard-inset");
const says = (name = "bar") => screen.getByTestId(name).textContent;

beforeEach(() => {
  vi.useFakeTimers();
  view = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 });
  vi.stubGlobal("visualViewport", view);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)" }));
  set({});
  renders.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("sets the variable and open while a keyboard covers the page", () => {
  render(<Bar />);
  expect([variable(), says(), inset()]).toEqual(["0px", "closed", 0]);
  change({ height: 499.6 });
  expect([variable(), says(), inset()]).toEqual(["300px", "open", 300]);
  change({});
  expect([variable(), says(), inset()]).toEqual(["0px", "closed", 0]);
});

it("counts only what is covered below when the browser pushes the page up", () => {
  render(<Bar />);
  change({ height: 500 });
  change({ height: 500, offsetTop: 120 }, "scroll");
  expect(variable()).toBe("180px");
  // All of it: the bar is where it should be, and somebody still types.
  change({ height: 500, offsetTop: 310 }, "scroll");
  expect([variable(), says()]).toEqual(["0px", "open"]);
  // A page pulled past its beginning doesn't lift the bar off the keyboard.
  change({ height: 500, offsetTop: -40 }, "scroll");
  expect(variable()).toBe("300px");
});

it("takes neither the browser's bars nor a zoomed page for a keyboard", () => {
  render(<Bar />);
  change({ height: 720 });
  expect([variable(), says()]).toEqual(["0px", "closed"]);
  change({ height: 719 });
  expect([variable(), says()]).toEqual(["81px", "open"]);
  change({ height: 400, scale: 2, offsetTop: 90 });
  expect([variable(), says(), inset()]).toEqual(["0px", "closed", 0]);
  // A page too wide for the phone, which the browser itself makes smaller.
  change({ height: 500, scale: 0.8 });
  expect([variable(), says()]).toEqual(["300px", "open"]);
});

it("leaves no hole where the page itself got shorter, and still says open", () => {
  render(<Bar />);
  const shorter = { page: 500, height: 500 };
  // Nobody types: the window is only smaller.
  change(shorter);
  expect([variable(), says()]).toEqual(["0px", "closed"]);
  change({});
  screen.getByRole("textbox").focus();
  change(shorter);
  expect([variable(), says()]).toEqual(["0px", "open"]);
  change({});
  expect(says()).toBe("closed");
  // The phone on its side.
  change({ page: 390, height: 390, width: 800 });
  expect(says()).toBe("closed");
});

it("doesn't take a smaller window on a desktop for a keyboard", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  render(<Bar />);
  screen.getByRole("textbox").focus();
  change({ page: 400, height: 400 });
  expect(says()).toBe("closed");
});

it("writes once a frame, and renders only when open changes", () => {
  render(<Bar />);
  change({ height: 500 });
  const before = renders.mock.calls.length;
  const write = vi.spyOn(screen.getByTestId("bar").style, "setProperty");
  for (const offsetTop of [20, 40, 60]) {
    set({ height: 500, offsetTop });
    view.dispatchEvent(new Event("scroll"));
    view.dispatchEvent(new Event("resize"));
  }
  frame();
  expect(write.mock.calls).toEqual([["--glowyx-keyboard-inset", "240px"]]);
  // The same again is no reason to write.
  change({ height: 500, offsetTop: 60 });
  expect(write).toHaveBeenCalledTimes(1);
  expect(renders).toHaveBeenCalledTimes(before);
});

it("serves two at once with one pair of listeners, and lets go of them after the last", () => {
  const add = vi.spyOn(view, "addEventListener");
  const remove = vi.spyOn(view, "removeEventListener");
  const { rerender, unmount } = render([<Bar key="a" name="a" />, <Bar key="b" name="b" />], {
    wrapper: StrictMode,
  });
  change({ height: 500 });
  expect([variable("a"), variable("b")]).toEqual(["300px", "300px"]);
  rerender([<Bar key="b" name="b" />]);
  change({ height: 450 });
  expect([variable("b"), says("b")]).toEqual(["350px", "open"]);
  // One that goes in the middle of a burst.
  view.dispatchEvent(new Event("resize"));
  unmount();
  expect(add.mock.calls.length).toBeGreaterThan(0);
  expect(remove).toHaveBeenCalledTimes(add.mock.calls.length);
  expect(vi.getTimerCount()).toBe(0);
});

it("knows a keyboard that was open before it came, and an element that comes later", () => {
  set({ height: 500 });
  const { rerender } = render(<Later shown={false} />);
  expect(screen.getByText("open")).toBeTruthy();
  rerender(<Later shown />);
  expect(variable()).toBe("300px");
});

it("lets go when it is turned off", () => {
  const { rerender } = render(<Bar />);
  change({ height: 500 });
  rerender(<Bar enabled={false} />);
  expect([variable(), says(), inset()]).toEqual(["", "closed", 0]);
  change({ height: 450 });
  expect(variable()).toBe("");
  rerender(<Bar />);
  expect([variable(), says()]).toEqual(["350px", "open"]);
});

it("is closed without a visual viewport", () => {
  vi.stubGlobal("visualViewport", undefined);
  const { unmount } = render(<Bar />);
  expect([variable(), says(), inset()]).toEqual(["0px", "closed", 0]);
  unmount();
});

it("renders on a server, and is taken over with the keyboard open, without a word", () => {
  const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
  const container = document.createElement("div");
  document.body.append(container);
  container.innerHTML = renderToString(<Bar />);
  expect(container.textContent).toBe("closed");
  set({ height: 500 });
  const { unmount } = render(<Bar />, { container, hydrate: true });
  expect([variable(), says()]).toEqual(["300px", "open"]);
  expect(complaint).not.toHaveBeenCalled();
  unmount();
  container.remove();
});

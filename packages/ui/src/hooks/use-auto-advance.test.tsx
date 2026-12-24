import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setReducedMotion, triggerIntersection } from "../../test/observers.js";
import { type UseAutoAdvanceOptions, useAutoAdvance } from "./use-auto-advance.js";
import { MotionScopeContext } from "./use-motion-scope.js";

interface TourProps extends Partial<Omit<UseAutoAdvanceOptions, "ref" | "value">> {
  start?: number;
  /** Refuses every change. */
  refuses?: boolean;
  field?: boolean;
}

function Tour({
  count = 3,
  start = 0,
  refuses,
  field = true,
  onValueChange,
  ...options
}: TourProps) {
  const region = useRef<HTMLElement>(null);
  const [value, setValue] = useState(start);
  const { playing, canPlay, toggle, stop, progress } = useAutoAdvance({
    ...options,
    count,
    value,
    ref: region,
    onValueChange: (next) => {
      onValueChange?.(next);
      if (!refuses) setValue(next);
    },
  });
  return (
    <>
      <section ref={region} aria-label="Tour">
        {canPlay && (
          <button type="button" onClick={toggle}>
            {playing ? "Stop changing" : "Start changing"}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            stop();
            setValue(1);
          }}
        >
          Second
        </button>
        {field && <input aria-label="Name" />}
        <output>{value}</output>
        <i key={progress.key} data-testid="time" style={progress.style} />
      </section>
      <button type="button">Elsewhere</button>
    </>
  );
}

const region = () => screen.getByRole("region");
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const see = (inView = true) => act(() => triggerIntersection(region(), inView));
const expectPanel = (panel: number) =>
  expect(screen.getByRole("status")).toHaveTextContent(String(panel));
const button = (name: string) => screen.getByRole("button", { name });

function show(props: TourProps = {}) {
  const view = render(<Tour {...props} />);
  see();
  return view;
}

function setHidden(hidden: boolean) {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(hidden ? "hidden" : "visible");
  fireEvent(document, new Event("visibilitychange"));
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("useAutoAdvance", () => {
  it("advances after the interval, and stops after one round on the panel it began with", () => {
    show();
    wait(5999);
    expectPanel(0);
    wait(1);
    expectPanel(1);
    wait(6000);
    expectPanel(2);
    wait(6000);
    expectPanel(0);
    expect(button("Start changing")).toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
    wait(60_000);
    expectPanel(0);
  });

  it("goes round once more from where it is when it is started again", () => {
    show({ start: 2, interval: 1000 });
    for (const panel of [0, 1, 2]) {
      wait(1000);
      expectPanel(panel);
    }
    fireEvent.click(button("Start changing"));
    for (const panel of [0, 1, 2]) {
      wait(1000);
      expectPanel(panel);
    }
    expect(button("Start changing")).toBeInTheDocument();
  });

  const holds: [string, () => void, () => void][] = [
    [
      "the pointer over it",
      () => fireEvent.pointerOver(region()),
      () => fireEvent.pointerLeave(region()),
    ],
    [
      "the focus inside",
      () => act(() => screen.getByLabelText("Name").focus()),
      () => act(() => button("Elsewhere").focus()),
    ],
    ["a hidden tab", () => setHidden(true), () => setHidden(false)],
    ["being out of view", () => see(false), () => see()],
  ];
  it.each(holds)("waits for %s, and then gives the full time again", (_, hold, release) => {
    show();
    const time = () => screen.getByTestId("time");
    expect(time().style.animationPlayState).toBe("running");
    wait(4000);
    const before = time();
    hold();
    expect(time()).toBe(before);
    expect(time().style.animationPlayState).toBe("paused");
    expect(button("Stop changing")).toBeInTheDocument();
    wait(20_000);
    expectPanel(0);
    release();
    // Another element, so that its animation starts from nothing.
    expect(time()).not.toBe(before);
    expect(time().style.animationPlayState).toBe("running");
    wait(5999);
    expectPanel(0);
    wait(1);
    expectPanel(1);
  });

  it("waits until it has been seen", () => {
    render(<Tour />);
    wait(20_000);
    expectPanel(0);
  });

  it("waits while a scope round it is paused", () => {
    const scope = (paused: boolean) => (
      <MotionScopeContext.Provider value={{ paused, setPaused() {} }}>
        <Tour />
      </MotionScopeContext.Provider>
    );
    const { rerender } = render(scope(true));
    see();
    wait(20_000);
    expectPanel(0);
    rerender(scope(false));
    wait(6000);
    expectPanel(1);
  });

  it("goes on when what had the focus leaves the page", () => {
    const { rerender } = show();
    act(() => screen.getByLabelText("Name").focus());
    rerender(<Tour field={false} />);
    wait(6000);
    expectPanel(1);
  });

  it("keeps waiting when the focus moves within, or the window loses it", () => {
    show();
    act(() => screen.getByLabelText("Name").focus());
    act(() => button("Second").focus());
    vi.spyOn(document, "hasFocus").mockReturnValue(false);
    fireEvent.focusOut(button("Second"));
    wait(20_000);
    expectPanel(0);
  });

  it("stops for good when a panel is chosen, and only toggle starts it", () => {
    show();
    fireEvent.click(button("Second"));
    fireEvent.pointerOver(region());
    fireEvent.pointerLeave(region());
    see(false);
    see();
    wait(20_000);
    expectPanel(1);
    fireEvent.click(button("Start changing"));
    wait(6000);
    expectPanel(2);
    fireEvent.click(button("Stop changing"));
    wait(20_000);
    expectPanel(2);
  });

  it("runs once started, though the pointer and the focus are still on the button", () => {
    show();
    act(() => button("Stop changing").focus());
    fireEvent.pointerOver(button("Stop changing"));
    fireEvent.click(button("Stop changing"));
    const start = button("Start changing");
    fireEvent.click(start);
    fireEvent.pointerOver(start);
    wait(6000);
    expectPanel(1);
    // The panel itself holds it again.
    fireEvent.pointerOver(screen.getByRole("status"));
    wait(20_000);
    expectPanel(1);
    fireEvent.pointerOver(start);
    wait(6000);
    expectPanel(2);
    act(() => screen.getByLabelText("Name").focus());
    wait(20_000);
    expectPanel(2);
  });

  it("never starts with reduced motion, and follows the setting", () => {
    setReducedMotion(true);
    show();
    expect(screen.queryByRole("button", { name: /changing/ })).toBeNull();
    wait(20_000);
    expectPanel(0);
    act(() => setReducedMotion(false));
    wait(6000);
    expectPanel(1);
    act(() => setReducedMotion(true));
    expect(screen.queryByRole("button", { name: /changing/ })).toBeNull();
    wait(20_000);
    expectPanel(1);
  });

  it.each([
    { enabled: false },
    { count: 1 },
    { count: 0 },
    { interval: 0 },
    { interval: Number.NaN },
  ])("has nothing to pause with %o", (props) => {
    const onValueChange = vi.fn();
    show({ ...props, onValueChange });
    expect(screen.queryByRole("button", { name: /changing/ })).toBeNull();
    wait(20_000);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("asks again when the change is refused, and never counts it as a round", () => {
    const onValueChange = vi.fn();
    show({ refuses: true, onValueChange });
    for (let turn = 0; turn < 5; turn++) wait(6000);
    expect(onValueChange.mock.calls).toEqual([[1], [1], [1], [1], [1]]);
    expectPanel(0);
  });

  it("moves to the last panel when there are fewer", () => {
    const { rerender } = show({ count: 5, start: 4 });
    rerender(<Tour count={0} start={4} />);
    expectPanel(4);
    rerender(<Tour count={2} start={4} />);
    expectPanel(1);
  });

  it("starts the time anew with another interval, not with another callback", () => {
    const { rerender } = show();
    wait(4000);
    rerender(<Tour onValueChange={() => {}} />);
    wait(2000);
    expectPanel(1);
    wait(2000);
    rerender(<Tour interval={3000} />);
    wait(2999);
    expectPanel(1);
    wait(1);
    expectPanel(2);
  });

  it("keeps one timer in StrictMode, and none after it is gone", () => {
    const onValueChange = vi.fn();
    const { unmount } = render(
      <StrictMode>
        <Tour onValueChange={onValueChange} />
      </StrictMode>,
    );
    see();
    expect(vi.getTimerCount()).toBe(1);
    wait(6000);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    wait(20_000);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["pointer", true, 0],
    // After a tap, :hover stays where the finger was.
    ["finger", false, 1],
  ])("knows a %s that was over it before the script came", async (_, canHover, panel) => {
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(<Tour />);
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector) {
      return selector === ":hover" ? this === region() : matches.call(this, selector);
    });
    const matchMedia = window.matchMedia;
    vi.spyOn(window, "matchMedia").mockImplementation((query) =>
      query === "(hover: hover)"
        ? ({ matches: canHover } as MediaQueryList)
        : matchMedia.call(window, query),
    );
    const root = await act(async () => hydrateRoot(box, <Tour />));
    see();
    wait(6000);
    expectPanel(panel);
    fireEvent.pointerLeave(region());
    wait(6000);
    expectPanel(panel + 1);
    act(() => root.unmount());
    box.remove();
  });

  it("leaves the button out on a server, and draws it once it can be pressed", async () => {
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(<Tour />);
    expect(box.textContent).not.toContain("changing");
    const root = await act(async () => hydrateRoot(box, <Tour />));
    expect(button("Stop changing")).toBeInTheDocument();
    act(() => root.unmount());
    box.remove();
  });
});

import { act, render, renderHook, screen } from "@testing-library/react";
import { type ReactNode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { triggerIntersection } from "../../test/observers.js";
import { MotionScopeContext } from "./use-motion-scope.js";
import { pausedValue, useRunning, useSpeed, useStopped } from "./use-running.js";

function Probe({ stopped }: { stopped?: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null);
  return (
    <p ref={ref} data-testid="probe">
      {String(useRunning(ref, stopped))}
    </p>
  );
}

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("useRunning", () => {
  afterEach(() => {
    // Drop the own property so jsdom's own getter answers again.
    Reflect.deleteProperty(document, "visibilityState");
  });

  it("is true on screen, and false before and after", () => {
    expect(renderToString(<Probe />)).toContain("false");
    render(<Probe />);
    const el = screen.getByTestId("probe");
    expect(el).toHaveTextContent("false");
    act(() => triggerIntersection(el, true));
    expect(el).toHaveTextContent("true");
    act(() => triggerIntersection(el, false));
    expect(el).toHaveTextContent("false");
  });

  it("is false in a hidden tab", () => {
    render(<Probe />);
    const el = screen.getByTestId("probe");
    act(() => triggerIntersection(el, true));
    act(() => setVisibility("hidden"));
    expect(el).toHaveTextContent("false");
    act(() => setVisibility("visible"));
    expect(el).toHaveTextContent("true");
  });

  it("is false while the effect is stopped", () => {
    const { rerender } = render(<Probe stopped />);
    const el = screen.getByTestId("probe");
    act(() => triggerIntersection(el, true));
    expect(el).toHaveTextContent("false");
    rerender(<Probe stopped={false} />);
    expect(el).toHaveTextContent("true");
  });
});

describe("useStopped", () => {
  const inScope = (paused: boolean) => ({
    wrapper: ({ children }: { children: ReactNode }) => (
      <MotionScopeContext.Provider value={{ paused, setPaused: () => {} }}>
        {children}
      </MotionScopeContext.Provider>
    ),
  });

  it("is what the effect's own prop says, outside a scope and in one that runs", () => {
    for (const options of [undefined, inScope(false)]) {
      expect(renderHook(() => useStopped(true), options).result.current).toBe(true);
      expect(renderHook(() => useStopped(false), options).result.current).toBe(false);
    }
  });

  it("is true in a scope that is paused, whatever the prop says", () => {
    expect(renderHook(() => useStopped(false), inScope(true)).result.current).toBe(true);
    // Every effect with a speed asks through useSpeed.
    expect(renderHook(() => useSpeed(2), inScope(true)).result.current).toEqual({
      rate: 2,
      stopped: true,
    });
  });
});

describe("useSpeed", () => {
  it.each([
    ["the default", undefined, undefined, { rate: 1, stopped: false }],
    ["2", 2, undefined, { rate: 2, stopped: false }],
    ["an infinite speed", Number.POSITIVE_INFINITY, undefined, { rate: 1, stopped: false }],
    ["0", 0, undefined, { rate: 1, stopped: true }],
    ["-1", -1, undefined, { rate: 1, stopped: true }],
    ["NaN", Number.NaN, undefined, { rate: 1, stopped: true }],
    ["paused", 1, true, { rate: 1, stopped: true }],
    ["2 and paused", 2, true, { rate: 2, stopped: true }],
  ])("gives a rate that is safe to divide by, with %s", (_, speed, paused, expected) => {
    expect(renderHook(() => useSpeed(speed, paused)).result.current).toEqual(expected);
  });

  // With another duration the animation would jump to another place as it stops.
  it("keeps its rate while a speed of 0 holds it", () => {
    const { result, rerender } = renderHook((speed: number) => useSpeed(speed), {
      initialProps: 2,
    });
    rerender(0);
    expect(result.current).toEqual({ rate: 2, stopped: true });
    rerender(Number.NaN);
    expect(result.current).toEqual({ rate: 2, stopped: true });
    rerender(3);
    expect(result.current).toEqual({ rate: 3, stopped: false });
  });
});

describe("pausedValue", () => {
  it.each([
    [true, false, "asked"],
    [true, true, "asked"],
    [false, false, ""],
    [false, true, undefined],
  ])("with stopped %s and running %s is %j", (stopped, running, expected) => {
    expect(pausedValue(stopped, running)).toBe(expected);
  });
});

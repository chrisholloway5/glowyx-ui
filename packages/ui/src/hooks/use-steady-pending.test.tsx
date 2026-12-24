import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseSteadyPendingOptions, useSteadyPending } from "./use-steady-pending.js";

interface Props extends UseSteadyPendingOptions {
  pending: boolean;
}

/** The hook, with every answer it gave. */
function watch(initialProps: Props) {
  const answers: boolean[] = [];
  const hook = renderHook(
    ({ pending, ...options }: Props) => {
      const visible = useSteadyPending(pending, options);
      answers.push(visible);
      return visible;
    },
    { initialProps, wrapper: StrictMode },
  );
  return { ...hook, answers };
}

const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

function Probe(props: UseSteadyPendingOptions) {
  return String(useSteadyPending(true, props));
}

describe("useSteadyPending", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("never turns on for a wait shorter than the delay", () => {
    const { rerender, answers } = watch({ pending: true });
    pass(199);
    rerender({ pending: false });
    pass(5000);
    expect(answers).not.toContain(true);
  });

  it("turns on after the delay, and stays on for the minimum", () => {
    const { result, rerender } = watch({ pending: true });
    pass(199);
    expect(result.current).toBe(false);
    pass(1);
    expect(result.current).toBe(true);
    pass(50);
    rerender({ pending: false });
    pass(349);
    expect(result.current).toBe(true);
    pass(1);
    expect(result.current).toBe(false);
  });

  it("goes as soon as the wait ends when it was on for longer than the minimum", () => {
    const { result, rerender } = watch({ pending: true });
    pass(200);
    pass(1000);
    rerender({ pending: false });
    pass(0);
    expect(result.current).toBe(false);
  });

  it("starts the delay anew when the wait does", () => {
    const { result, rerender } = watch({ pending: true });
    pass(150);
    rerender({ pending: false });
    rerender({ pending: true });
    pass(199);
    expect(result.current).toBe(false);
    pass(1);
    expect(result.current).toBe(true);
  });

  it("leaves no gap when a second wait begins during the minimum", () => {
    const { result, rerender, answers } = watch({ pending: true });
    pass(200);
    rerender({ pending: false });
    pass(300);
    answers.length = 0;
    rerender({ pending: true });
    pass(1000);
    expect(answers).not.toContain(false);
    rerender({ pending: false });
    pass(0);
    expect(result.current).toBe(false);
  });

  it("shows and hides in the same render without a delay and a minimum", () => {
    const { result, rerender } = watch({ pending: false, delay: 0, minimum: 0 });
    expect(result.current).toBe(false);
    rerender({ pending: true, delay: 0, minimum: 0 });
    expect(result.current).toBe(true);
    rerender({ pending: false, delay: 0, minimum: 0 });
    expect(result.current).toBe(false);
  });

  it("takes a new delay for the next wait, not for this one", () => {
    const { result, rerender } = watch({ pending: true, delay: 200 });
    pass(100);
    rerender({ pending: true, delay: 1000 });
    pass(100);
    expect(result.current).toBe(true);
    rerender({ pending: false, delay: 1000 });
    pass(400);
    rerender({ pending: true, delay: 1000 });
    pass(999);
    expect(result.current).toBe(false);
    pass(1);
    expect(result.current).toBe(true);
  });

  it.each([Number.NaN, -5, Number.POSITIVE_INFINITY])("takes the default for %s", (wrong) => {
    const { result, rerender } = watch({ pending: true, delay: wrong, minimum: wrong });
    pass(199);
    expect(result.current).toBe(false);
    pass(1);
    expect(result.current).toBe(true);
    rerender({ pending: false, delay: wrong, minimum: wrong });
    pass(399);
    expect(result.current).toBe(true);
    pass(1);
    expect(result.current).toBe(false);
  });

  it("doesn't turn a very long delay into none", () => {
    const { result } = watch({ pending: true, delay: 2 ** 40 });
    pass(60_000);
    expect(result.current).toBe(false);
  });

  it("keeps one timer in StrictMode, and none after it is gone", () => {
    const { unmount } = watch({ pending: true });
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);

    const later = watch({ pending: true });
    pass(200);
    later.rerender({ pending: false });
    expect(vi.getTimerCount()).toBe(1);
    later.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("is on in a server's HTML only without a delay", () => {
    expect(renderToString(<Probe />)).toBe("false");
    expect(renderToString(<Probe delay={0} />)).toBe("true");
  });
});

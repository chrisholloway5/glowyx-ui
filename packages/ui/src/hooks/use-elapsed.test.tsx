import { act, render, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseElapsedOptions, useElapsed } from "./use-elapsed.js";

const NOW = Date.parse("2026-12-24T09:00:20.500Z");

const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
function setHidden(hidden: boolean) {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(hidden ? "hidden" : "visible");
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
}

type Props = UseElapsedOptions & { start: Parameters<typeof useElapsed>[0] };
function watch(initialProps: Props, wrapper?: typeof StrictMode) {
  let renders = 0;
  const hook = renderHook(
    ({ start, ...options }: Props) => {
      renders += 1;
      return useElapsed(start, options);
    },
    { initialProps, ...(wrapper && { wrapper }) },
  );
  return { ...hook, renders: () => renders };
}

function Probe({ start, ...options }: Props) {
  return <i>{String(useElapsed(start, options))}</i>;
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useElapsed", () => {
  it("counts the full seconds since the start, and renders once for each", () => {
    const { result, renders } = watch({ start: NOW - 4300 });
    expect(result.current).toBe(4300);
    const before = renders();
    pass(699);
    expect(result.current).toBe(4300);
    pass(1);
    expect(result.current).toBe(5000);
    for (let i = 0; i < 3; i++) pass(1000);
    expect(result.current).toBe(8000);
    expect(renders() - before).toBe(4);
  });

  it("measures from the start and doesn't add up ticks", () => {
    const { result } = watch({ start: NOW });
    pass(2000);
    // The computer sleeps: the clock goes on, and no timer runs.
    vi.setSystemTime(Date.now() + 90_000);
    pass(1000);
    expect(result.current).toBe(93_000);
  });

  it("rests in a hidden tab and catches up when it is seen", () => {
    const { result } = watch({ start: NOW });
    setHidden(true);
    expect(vi.getTimerCount()).toBe(0);
    pass(60_000);
    expect(result.current).toBe(0);
    setHidden(false);
    expect(result.current).toBe(60_000);
  });

  it("gives the exact length once there is an end, without a timer", () => {
    const { result, rerender } = watch({ start: new Date(NOW - 1000) });
    pass(1500);
    rerender({ start: new Date(NOW - 1000), endedAt: new Date(NOW + 1234).toISOString() });
    expect(result.current).toBe(2234);
    expect(vi.getTimerCount()).toBe(0);
    expect(watch({ start: 5000, endedAt: 4000 }).result.current).toBe(0);
  });

  it("keeps the time at which it stopped, also when that was in a hidden tab", () => {
    const { result, rerender } = watch({ start: NOW });
    pass(5000);
    setHidden(true);
    pass(55_400);
    rerender({ start: NOW, running: false });
    expect(result.current).toBe(60_400);
    setHidden(false);
    pass(9000);
    expect(result.current).toBe(60_400);
    expect(vi.getTimerCount()).toBe(0);
    rerender({ start: NOW, running: true });
    expect(result.current).toBe(69_400);
  });

  it("doesn't make up the length of a run that it never saw going on", () => {
    const { result, rerender } = watch({ start: NOW - 9e8, running: false });
    expect(result.current).toBeNull();
    rerender({ start: NOW - 2000, running: true });
    expect(result.current).toBe(2000);
    rerender({ start: NOW - 7000, running: false });
    expect(result.current).toBeNull();
  });

  it("gives 0 for a start that is still to come, and nothing without one", () => {
    const { result, rerender } = watch({ start: NOW + 700 });
    expect(result.current).toBe(0);
    pass(1700);
    expect(result.current).toBe(1000);
    rerender({ start: null });
    expect(result.current).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    pass(3000);
    rerender({ start: Date.now() });
    expect(result.current).toBe(0);
  });

  it("shares one timer between ten users, and leaves none behind", () => {
    const { unmount } = render(
      <StrictMode>
        {Array.from({ length: 10 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: they never change places
          <Probe key={i} start={NOW - i * 130} />
        ))}
      </StrictMode>,
    );
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("is null on a server but for a run that has ended, and hydrates without a complaint", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const both = (
      <>
        <Probe start={NOW - 4000} />
        <Probe start={NOW - 4000} endedAt={NOW} />
      </>
    );
    const box = document.createElement("div");
    box.innerHTML = renderToString(both);
    expect(box.textContent).toBe("null4000");
    pass(2000);
    let root: Root | undefined;
    act(() => {
      root = hydrateRoot(box, both);
    });
    expect(box.textContent).toBe("60004000");
    expect(error).not.toHaveBeenCalled();
    act(() => root?.unmount());
  });
});

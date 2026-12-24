import { act, renderHook, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseDeadlineOptions, useDeadline } from "./use-deadline.js";

const START = new Date("2026-05-04T09:00:00Z").getTime();
const HOUR = 3_600_000;

interface Props extends UseDeadlineOptions {
  deadline: number | Date | null;
}

function watch(initialProps: Props) {
  const answers: (number | null)[] = [];
  const hook = renderHook(
    ({ deadline, ...options }: Props) => {
      const answer = useDeadline(deadline, options);
      answers.push(answer.remaining);
      return answer;
    },
    { initialProps },
  );
  return { ...hook, answers };
}

const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
/** What a sleeping computer does: the time of day goes on, and no timer runs. */
const sleep = (ms: number) => vi.setSystemTime(Date.now() + ms);
const wake = () => act(() => void document.dispatchEvent(new Event("visibilitychange")));

function Probe() {
  return <output>{String(useDeadline(START + 9000).remaining)}</output>;
}

describe("useDeadline", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("counts down in whole ticks and stops at 0", () => {
    const { result, answers } = watch({ deadline: START + 3000 });
    for (let i = 0; i < 6; i += 1) pass(1000);
    expect(answers).toEqual([3000, 2000, 1000, 0]);
    expect(result.current.expired).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("changes at the full second, wherever it began", () => {
    const { answers } = watch({ deadline: new Date(START + 2500) });
    pass(499);
    expect(answers).toEqual([2500]);
    pass(1);
    expect(answers).toEqual([2500, 2000]);
  });

  it("is right after the clock jumped by an hour in the background", () => {
    const onExpire = vi.fn();
    const { result } = watch({ deadline: START + 2 * HOUR, onExpire });
    sleep(HOUR);
    wake();
    expect(result.current.remaining).toBe(HOUR);
    sleep(2 * HOUR);
    expect(onExpire).not.toHaveBeenCalled();
    act(() => void window.dispatchEvent(new Event("focus")));
    expect(result.current).toMatchObject({ remaining: 0, expired: true });
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("calls onExpire once, the latest one, in StrictMode too", () => {
    const first = vi.fn();
    const latest = vi.fn();
    const { rerender } = renderHook(
      ({ onExpire }: UseDeadlineOptions) => useDeadline(START + 1000, { onExpire }),
      { initialProps: { onExpire: first }, wrapper: StrictMode },
    );
    rerender({ onExpire: latest });
    pass(1000);
    wake();
    pass(5000);
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
  });

  it("expires in an effect when the deadline is past already, once in StrictMode", () => {
    const onExpire = vi.fn();
    let duringRender = 0;
    const { result } = renderHook(
      () => {
        const answer = useDeadline(START - 1, { onExpire });
        duringRender += onExpire.mock.calls.length && !answer.expired ? 1 : 0;
        return answer;
      },
      { wrapper: StrictMode },
    );
    expect(result.current).toMatchObject({ remaining: 0, expired: true });
    expect(duringRender).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("keeps what was left between pause and resume", () => {
    const onExpire = vi.fn();
    const { result } = watch({ deadline: START + 10_000, onExpire });
    pass(4300);
    act(() => result.current.pause());
    act(() => result.current.pause());
    expect(result.current).toMatchObject({ remaining: 6000, paused: true });
    sleep(HOUR);
    wake();
    pass(60_000);
    expect(result.current.remaining).toBe(6000);
    act(() => result.current.resume());
    act(() => result.current.resume());
    expect(result.current.paused).toBe(false);
    pass(5699);
    expect(onExpire).not.toHaveBeenCalled();
    pass(1);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("starts over with a new deadline, in the same render", () => {
    const onExpire = vi.fn();
    const { result, rerender, answers } = watch({ deadline: START + 1000, onExpire });
    pass(1000);
    act(() => result.current.pause());
    expect(result.current.paused).toBe(false);
    answers.length = 0;
    rerender({ deadline: START + 6000, onExpire });
    expect(new Set(answers)).toEqual(new Set([5000]));
    expect(result.current.expired).toBe(false);
    pass(5000);
    expect(onExpire).toHaveBeenCalledTimes(2);
  });

  it("takes the same moment in another Date for the same deadline", () => {
    const { result, rerender } = watch({ deadline: new Date(START + 5000) });
    act(() => result.current.pause());
    rerender({ deadline: new Date(START + 5000) });
    expect(result.current.paused).toBe(true);
  });

  it.each([null, Number.NaN, new Date("no date")])("counts nothing with %s", (deadline) => {
    const onExpire = vi.fn();
    const { result } = watch({ deadline, onExpire });
    pass(HOUR);
    act(() => result.current.pause());
    act(() => result.current.resume());
    expect(result.current).toMatchObject({ remaining: null, expired: false, paused: false });
    expect(onExpire).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("renders as often as the tick function says", () => {
    const { answers } = watch({
      deadline: START + 3 * 60_000,
      tick: (left) => (left > 60_000 ? 60_000 : 20_000),
    });
    for (let i = 0; i < 200; i += 1) pass(1000);
    expect(answers).toEqual([180_000, 120_000, 60_000, 40_000, 20_000, 0]);
  });

  it("follows a new tick at once", () => {
    const { result, rerender } = watch({ deadline: START + 60_000, tick: 60_000 });
    pass(5000);
    rerender({ deadline: START + 60_000, tick: 1000 });
    expect(result.current.remaining).toBe(55_000);
  });

  it.each([0, -1, Number.NaN])("ticks each second with a tick of %s", (tick) => {
    const { answers } = watch({ deadline: START + 2000, tick });
    for (let i = 0; i < 4; i += 1) pass(1000);
    expect(answers).toEqual([2000, 1000, 0]);
  });

  it("doesn't grow when the clock is set back, and goes on counting", () => {
    const { result } = watch({ deadline: START + 10_000 });
    pass(4000);
    sleep(-HOUR);
    wake();
    expect(result.current.remaining).toBe(6000);
    pass(6000);
    expect(result.current.expired).toBe(true);
  });

  it("waits for a deadline further away than a timer reaches", () => {
    const onExpire = vi.fn();
    watch({ deadline: START + 2 ** 33, tick: 2 ** 33, onExpire });
    pass(60_000);
    expect(onExpire).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(1);
  });

  it("leaves no timer and no listener behind", () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const ours = (spy: typeof add | typeof remove) =>
      spy.mock.calls.filter(([type]) => type === "focus" || type === "pageshow");
    const { unmount } = watch({ deadline: START + 5000 });
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(ours(add)).toHaveLength(2);
    expect(ours(remove)).toEqual(ours(add));
    add.mockRestore();
    remove.mockRestore();
  });

  it("says nothing in a server's HTML, so that hydration agrees", async () => {
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(<Probe />);
    expect(box).toHaveTextContent("null");
    sleep(2000);
    const onRecoverableError = vi.fn();
    const root = await act(async () => hydrateRoot(box, <Probe />, { onRecoverableError }));
    expect(screen.getByRole("status")).toHaveTextContent("7000");
    expect(onRecoverableError).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
  });
});

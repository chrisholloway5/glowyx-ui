import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseIdleOptions, useIdle } from "./use-idle.js";

const onIdle = vi.fn();
const onActive = vi.fn();
const key = "glowyx-idle:account";

beforeEach(() => void vi.useFakeTimers({ now: 1_000_000 }));
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  onIdle.mockReset();
  onActive.mockReset();
  localStorage.clear();
});

const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
/** The time goes on, and no timer runs. */
const sleep = (ms: number) => vi.setSystemTime(Date.now() + ms);
const press = (type = "keydown") => act(() => void window.dispatchEvent(new Event(type)));
const move = (screenX: number) =>
  act(() => void window.dispatchEvent(new MouseEvent("pointermove", { screenX })));
/** What another tab writes, and this one hears. */
const elsewhere = (time: number, oldValue = localStorage.getItem(key)) => {
  localStorage.setItem(key, `${time}`);
  const event = new StorageEvent("storage", { key, oldValue, newValue: `${time}` });
  act(() => void window.dispatchEvent(event));
};

type Props = UseIdleOptions & { after?: number };
const start = (props: Props = {}) =>
  renderHook(({ after = 5000, ...options }: Props) => useIdle(after, options), {
    initialProps: { onIdle, onActive, ...props },
    wrapper: StrictMode,
  });

const Server = () => <p>{useIdle(0) ? "away" : "here"}</p>;

describe("useIdle", () => {
  it("turns true after the time without a sign, and calls once for each change", () => {
    const { result } = start();
    wait(4000);
    press();
    const last = Date.now();
    wait(4999);
    expect(result.current).toBe(false);
    wait(1);
    expect(result.current).toBe(true);
    wait(60_000);
    expect(onIdle.mock.calls).toEqual([[last]]);
    expect(onActive).not.toHaveBeenCalled();
    press("wheel");
    press("wheel");
    expect(result.current).toBe(false);
    expect(onActive).toHaveBeenCalledTimes(1);
  });

  it("sets no new timer for a move, and takes a mouse that lies still for none", () => {
    const { result } = start();
    move(10);
    const set = vi.spyOn(globalThis, "setTimeout");
    for (let x = 11; x < 100; x++) move(x);
    expect(set).not.toHaveBeenCalled();
    wait(3000);
    move(99);
    wait(2000);
    expect(result.current).toBe(true);
  });

  it("takes the first word of where the mouse lies for no sign", () => {
    const { result } = start();
    wait(5000);
    // A dialog opened under it.
    move(10);
    expect(result.current).toBe(true);
    move(11);
    expect(result.current).toBe(false);
  });

  it("is idle at once after sleep, before the first press counts", () => {
    const { result } = start();
    sleep(8 * 3_600_000);
    act(() => void window.dispatchEvent(new Event("focus")));
    expect(result.current).toBe(true);
    press();
    expect(result.current).toBe(false);
    sleep(8 * 3_600_000);
    press();
    expect(onIdle).toHaveBeenCalledTimes(2);
    expect(onActive).toHaveBeenCalledTimes(2);
  });

  it("lets two with one name both see that it was too late", () => {
    const end = vi.fn();
    start({ after: 4000, tabs: "account" });
    start({ after: 5000, tabs: "account", onIdle: end });
    wait(1000);
    sleep(3_600_000);
    press();
    expect(onIdle).toHaveBeenCalledTimes(1);
    expect(end).toHaveBeenCalledTimes(1);
  });

  it("takes showing the tab for a sign only in time", () => {
    const { result } = start();
    const show = () => act(() => void document.dispatchEvent(new Event("visibilitychange")));
    wait(4000);
    show();
    wait(4000);
    expect(result.current).toBe(false);
    sleep(5000);
    show();
    expect(result.current).toBe(true);
  });

  it("counts what is done in another tab, and tells it what is done here", () => {
    const { result } = start({ tabs: "account" });
    wait(4000);
    elsewhere(Date.now());
    wait(4000);
    expect(result.current).toBe(false);
    wait(1000);
    expect(result.current).toBe(true);
    elsewhere(Date.now());
    expect(result.current).toBe(false);
    wait(2000);
    press();
    wait(0);
    expect(localStorage.getItem(key)).toBe(`${Date.now()}`);
    const write = vi.spyOn(Storage.prototype, "setItem");
    for (let i = 0; i < 20; i++) {
      press();
      wait(100);
    }
    expect(write.mock.calls.length).toBeLessThanOrEqual(2);
  });

  it("notices a gap that another tab ended", () => {
    start({ tabs: "account" });
    wait(1000);
    const before = Date.now();
    elsewhere(before);
    sleep(3_600_000);
    elsewhere(Date.now(), `${before}`);
    expect(onIdle.mock.calls).toEqual([[before]]);
    expect(onActive).toHaveBeenCalledTimes(1);
  });

  it("is held back by ignoreWhile, in the other tabs too, and begins anew after it", () => {
    const { result, rerender } = start({ tabs: "account", ignoreWhile: true });
    wait(60_000);
    expect(result.current).toBe(false);
    expect(Date.now() - Number(localStorage.getItem(key))).toBeLessThan(5000);
    rerender({ onIdle, onActive, tabs: "account", ignoreWhile: false });
    wait(4000);
    expect(result.current).toBe(false);
    wait(1000);
    expect(result.current).toBe(true);
    rerender({ onIdle, onActive, tabs: "account", ignoreWhile: true });
    expect(result.current).toBe(false);
  });

  it("asks again when the time changes, and is quiet when it is switched off", () => {
    const { result, rerender } = start();
    wait(5000);
    expect(result.current).toBe(true);
    rerender({ onIdle, onActive, after: 9000 });
    expect(result.current).toBe(false);
    wait(4000);
    expect(result.current).toBe(true);
    onActive.mockReset();
    rerender({ onIdle, onActive, enabled: false });
    expect(result.current).toBe(false);
    wait(60_000);
    expect(result.current).toBe(false);
    expect(onActive).not.toHaveBeenCalled();
  });

  it("counts alone where storage is forbidden, and is false on a server", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("forbidden");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("forbidden");
    });
    const { result } = start({ tabs: "account" });
    wait(5000);
    expect(result.current).toBe(true);
    expect(renderToString(<Server />)).toContain("here");
  });
});

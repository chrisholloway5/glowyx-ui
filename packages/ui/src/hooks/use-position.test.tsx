import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type Position, type UsePositionOptions, usePosition } from "./use-position.js";

function Where() {
  const { status, position } = usePosition();
  return (
    <p>
      <output>{status}</output>
      <output>{String(position)}</output>
    </p>
  );
}

/** The parts of the browser's answers that this hook reads. */
interface Answer {
  coords: {
    latitude: number;
    longitude: number;
    accuracy: number;
    altitude: number | null;
    heading: number | null;
    speed: number | null;
  };
  timestamp: number;
}

interface Fault {
  code: number;
  message: string;
}

interface Settings {
  enableHighAccuracy: boolean;
  maximumAge: number;
  timeout: number;
}

/** What the browser gives for a place, with the parts this hook passes on. */
const fix = (latitude: number, longitude: number): Answer => ({
  coords: {
    latitude,
    longitude,
    accuracy: 12,
    altitude: 30,
    heading: null,
    speed: null,
  },
  timestamp: 1_700_000_000_000,
});

const fault = (code: number): Fault => ({ code, message: "no place" });

/** Puts something in the place of a part of the browser, and gives back what was there. */
function replace(object: object, name: string, value: unknown) {
  const before = Object.getOwnPropertyDescriptor(object, name);
  Object.defineProperty(object, name, { configurable: true, value });
  return () =>
    Object.defineProperty(object, name, before ?? { configurable: true, value: undefined });
}

/** The browser's answers, which jsdom never gives. Each watch gets a number of its own. */
function stubGeolocation() {
  let watches = 0;
  const geo = {
    getCurrentPosition:
      vi.fn<
        (good: (answer: Answer) => void, bad: (fault: Fault) => void, settings: Settings) => void
      >(),
    watchPosition: vi.fn<
      (good: (answer: Answer) => void, bad: (fault: Fault) => void, settings: Settings) => number
    >(() => ++watches),
    clearWatch: vi.fn<(id: number) => void>(),
  };
  const putBack = replace(navigator, "geolocation", geo);
  return { geo, putBack };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("usePosition", () => {
  it("asks nothing before ask() is called", () => {
    const { geo, putBack } = stubGeolocation();
    const { result } = renderHook(() => usePosition());
    expect(result.current.status).toBe("idle");
    expect(result.current.position).toBeNull();
    expect(geo.getCurrentPosition).not.toHaveBeenCalled();
    expect(geo.watchPosition).not.toHaveBeenCalled();
    putBack();
  });

  it("gives the position and its accuracy, and resolves the promise", async () => {
    const { geo, putBack } = stubGeolocation();
    const onPosition = vi.fn();
    const { result } = renderHook(() => usePosition({ onPosition }));
    let answer: Promise<Position | null> = Promise.resolve(null);
    act(() => {
      answer = result.current.ask();
    });
    expect(result.current.status).toBe("asking");
    const [good] = geo.getCurrentPosition.mock.calls[0] ?? [];
    if (!good) throw new Error("the browser was not asked");
    act(() => good(fix(51.5, -0.13)));
    expect(await answer).toEqual({
      latitude: 51.5,
      longitude: -0.13,
      accuracy: 12,
      altitude: 30,
      heading: null,
      speed: null,
      at: 1_700_000_000_000,
    });
    expect(result.current.status).toBe("known");
    expect(result.current.position?.accuracy).toBe(12);
    expect(onPosition).toHaveBeenCalledTimes(1);
    putBack();
  });

  it("says refused, unavailable and timeout", async () => {
    const { geo, putBack } = stubGeolocation();
    const { result } = renderHook(() => usePosition());
    for (const [code, status] of [
      [1, "refused"],
      [2, "unavailable"],
      [3, "timeout"],
    ] as const) {
      let answer: Promise<Position | null> = Promise.resolve(null);
      act(() => {
        answer = result.current.ask();
      });
      const [, bad] = geo.getCurrentPosition.mock.calls.at(-1) ?? [];
      if (!bad) throw new Error("the browser was not asked");
      act(() => bad(fault(code)));
      expect(result.current.status).toBe(status);
      expect(result.current.position).toBeNull();
      expect(await answer).toBeNull();
    }
    putBack();
  });

  it("is unavailable where the page isn't secure", async () => {
    const { putBack } = stubGeolocation();
    const secure = replace(window, "isSecureContext", false);
    const { result } = renderHook(() => usePosition());
    let answer: Promise<Position | null> = Promise.resolve(null);
    act(() => {
      answer = result.current.ask();
    });
    expect(result.current.status).toBe("unavailable");
    expect(await answer).toBeNull();
    secure();
    putBack();
  });

  it("is unavailable without geolocation", async () => {
    const { putBack } = stubGeolocation();
    const without = replace(navigator, "geolocation", undefined);
    const { result } = renderHook(() => usePosition());
    let answer: Promise<Position | null> = Promise.resolve(null);
    act(() => {
      answer = result.current.ask();
    });
    expect(result.current.status).toBe("unavailable");
    expect(await answer).toBeNull();
    without();
    putBack();
  });

  it("a second ask drops the answer of the first", async () => {
    const { geo, putBack } = stubGeolocation();
    const { result } = renderHook(() => usePosition());
    let first: Promise<Position | null> = Promise.resolve(null);
    let second: Promise<Position | null> = Promise.resolve(null);
    act(() => {
      first = result.current.ask();
    });
    act(() => {
      second = result.current.ask();
    });
    const [firstGood] = geo.getCurrentPosition.mock.calls[0] ?? [];
    const [secondGood] = geo.getCurrentPosition.mock.calls[1] ?? [];
    if (!firstGood || !secondGood) throw new Error("the browser was not asked twice");
    act(() => firstGood(fix(51.5, -0.13)));
    expect(await first).toBeNull();
    expect(result.current.status).toBe("asking");
    act(() => secondGood(fix(52.1, -0.2)));
    expect(await second).toMatchObject({ latitude: 52.1 });
    expect(result.current.status).toBe("known");
    putBack();
  });

  it("a watch goes on until stop", async () => {
    const { geo, putBack } = stubGeolocation();
    const onPosition = vi.fn();
    const { result } = renderHook(() => usePosition({ watch: true, onPosition }));
    let answer: Promise<Position | null> = Promise.resolve(null);
    act(() => {
      answer = result.current.ask();
    });
    expect(geo.watchPosition).toHaveBeenCalledTimes(1);
    const [good] = geo.watchPosition.mock.calls[0] ?? [];
    if (!good) throw new Error("the watch was not started");
    act(() => good(fix(51.5, -0.13)));
    act(() => good(fix(51.6, -0.14)));
    expect(onPosition).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe("known");
    expect(result.current.position?.latitude).toBe(51.6);
    // The promise of the question is answered with the first place, and no more.
    expect(await answer).toMatchObject({ latitude: 51.5 });

    act(() => result.current.stop());
    expect(geo.clearWatch).toHaveBeenCalledWith(1);
    expect(result.current.status).toBe("known");
    expect(result.current.position?.latitude).toBe(51.6);

    // A late answer of a watch that is over changes nothing.
    act(() => good(fix(53, -0.15)));
    expect(result.current.position?.latitude).toBe(51.6);
    putBack();
  });

  it("keeps the last position when a watch faults", async () => {
    const { geo, putBack } = stubGeolocation();
    const { result } = renderHook(() => usePosition({ watch: true }));
    act(() => void result.current.ask());
    const [good, bad] = geo.watchPosition.mock.calls[0] ?? [];
    if (!good || !bad) throw new Error("the watch was not started");
    act(() => good(fix(51.5, -0.13)));
    act(() => bad(fault(1)));
    expect(result.current.status).toBe("refused");
    expect(result.current.position?.latitude).toBe(51.5);
    // The watch goes on, so that a fault now doesn't end it for good.
    expect(geo.clearWatch).not.toHaveBeenCalled();
    act(() => result.current.stop());
    expect(geo.clearWatch).toHaveBeenCalledTimes(1);
    putBack();
  });

  it("clears the watch when the component is gone", () => {
    const { geo, putBack } = stubGeolocation();
    const { result, unmount } = renderHook(() => usePosition({ watch: true }));
    act(() => void result.current.ask());
    expect(geo.watchPosition).toHaveBeenCalledTimes(1);
    unmount();
    expect(geo.clearWatch).toHaveBeenCalledWith(1);
    putBack();
  });

  it("changes nothing after unmounting, and gives null to a promise still open", async () => {
    const { geo, putBack } = stubGeolocation();
    const { result, unmount } = renderHook(() => usePosition());
    let answer: Promise<Position | null> = Promise.resolve(null);
    act(() => {
      answer = result.current.ask();
    });
    const [good] = geo.getCurrentPosition.mock.calls[0] ?? [];
    if (!good) throw new Error("the browser was not asked");
    unmount();
    act(() => good(fix(51.5, -0.13)));
    expect(await answer).toBeNull();
    expect(result.current.status).toBe("asking");
    expect(result.current.position).toBeNull();
    putBack();
  });

  it("uses the options of the last render", () => {
    const { geo, putBack } = stubGeolocation();
    const { result, rerender } = renderHook((options: UsePositionOptions) => usePosition(options), {
      initialProps: {},
    });
    act(() => void result.current.ask());
    const [, , first] = geo.getCurrentPosition.mock.calls[0] ?? [];
    expect(first).toEqual({ enableHighAccuracy: false, maximumAge: 0, timeout: 10_000 });
    // A change of options counts at the next question, not at the one now open.
    rerender({ precise: true, maximumAge: 60_000, timeout: 5_000, watch: true });
    act(() => void result.current.ask());
    const [, , second] = geo.watchPosition.mock.calls[0] ?? [];
    expect(second).toEqual({ enableHighAccuracy: true, maximumAge: 60_000, timeout: 5_000 });
    putBack();
  });

  it("keeps ask and stop the same at every render", () => {
    const { putBack } = stubGeolocation();
    const { result, rerender } = renderHook(() => usePosition());
    const { ask, stop } = result.current;
    rerender();
    expect(result.current.ask).toBe(ask);
    expect(result.current.stop).toBe(stop);
    putBack();
  });

  it("works in StrictMode", async () => {
    const { geo, putBack } = stubGeolocation();
    const { result } = renderHook(() => usePosition(), { wrapper: StrictMode });
    let answer: Promise<Position | null> = Promise.resolve(null);
    act(() => {
      answer = result.current.ask();
    });
    const [good] = geo.getCurrentPosition.mock.calls[0] ?? [];
    if (!good) throw new Error("the browser was not asked");
    act(() => good(fix(51.5, -0.13)));
    expect(result.current.status).toBe("known");
    expect(await answer).toMatchObject({ latitude: 51.5 });
    putBack();
  });

  it("is idle and null on a server, and nothing in the console", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToString(<Where />);
    expect(html).toContain(">idle<");
    expect(html).toContain(">null<");
    expect(error).not.toHaveBeenCalled();
  });

  it("tells the handler of the newest render while it watches", () => {
    const { geo, putBack } = stubGeolocation();
    const [old, now] = [vi.fn(), vi.fn()];
    const { result, rerender } = renderHook(
      ({ onPosition }) => usePosition({ watch: true, onPosition }),
      { initialProps: { onPosition: old } },
    );
    act(() => {
      void result.current.ask();
    });
    rerender({ onPosition: now });
    act(() => geo.watchPosition.mock.calls[0]?.[0](fix(1, 2)));
    expect(old).not.toHaveBeenCalled();
    expect(now).toHaveBeenCalledOnce();
    putBack();
  });

  it("has no heading for somebody who stands still", () => {
    const { geo, putBack } = stubGeolocation();
    const { result } = renderHook(() => usePosition());
    act(() => {
      void result.current.ask();
    });
    const { coords, timestamp } = fix(1, 2);
    // What browsers give at a speed of 0.
    const still = { coords: { ...coords, speed: 0, heading: Number.NaN }, timestamp };
    act(() => geo.getCurrentPosition.mock.calls[0]?.[0](still));
    expect(result.current.position).toMatchObject({ speed: 0, heading: null });
    putBack();
  });
});

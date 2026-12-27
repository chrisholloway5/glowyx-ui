import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMotionBudget } from "./use-motion-budget.js";
import { MotionScopeContext } from "./use-motion-scope.js";

function Probe() {
  return <p>{useMotionBudget()}</p>;
}

function put(target: object, name: string, value: unknown) {
  Object.defineProperty(target, name, { configurable: true, writable: true, value });
}

/** What of the browser the test speaks for: it keeps who listens. */
class Source extends EventTarget {
  heard = 0;
  addEventListener(...args: Parameters<EventTarget["addEventListener"]>) {
    this.heard++;
    super.addEventListener(...args);
  }
  removeEventListener(...args: Parameters<EventTarget["removeEventListener"]>) {
    this.heard--;
    super.removeEventListener(...args);
  }
}

let now = 0;
let frames = new Map<number, FrameRequestCallback>();
let nextFrame = 1;

/** Frames that are `gap` milliseconds apart, for `time` milliseconds, and the timers between. */
function run(time: number, gap: number) {
  act(() => {
    for (let gone = 0; gone < time; gone += gap) {
      now += gap;
      const due = [...frames.values()];
      frames.clear();
      for (const callback of due) callback(now);
      vi.advanceTimersByTime(gap);
    }
  });
}

function show(state: DocumentVisibilityState) {
  put(document, "visibilityState", state);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
}

beforeEach(() => {
  now = 1000;
  frames = new Map();
  nextFrame = 1;
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(nextFrame, callback);
    return nextFrame++;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  put(navigator, "connection", undefined);
  put(navigator, "getBattery", undefined);
  put(document, "visibilityState", "visible");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useMotionBudget", () => {
  it("is full on a server and where the browser says nothing", () => {
    expect(renderToString(<Probe />)).toBe("<p>full</p>");
    expect(renderHook(() => useMotionBudget()).result.current).toBe("full");
  });

  it("is still for people who asked for less motion, whatever else is wrong", () => {
    const query = Object.assign(new Source(), { matches: true, media: "" });
    vi.stubGlobal("matchMedia", () => query);
    put(navigator, "connection", Object.assign(new Source(), { saveData: true }));
    expect(renderHook(() => useMotionBudget()).result.current).toBe("still");
  });

  it("is less while data is saved, and full again after it", () => {
    const connection = Object.assign(new Source(), { saveData: true });
    put(navigator, "connection", connection);
    const { result, unmount } = renderHook(() => useMotionBudget(), { wrapper: StrictMode });
    expect(result.current).toBe("less");
    act(() => {
      connection.saveData = false;
      connection.dispatchEvent(new Event("change"));
    });
    expect(result.current).toBe("full");
    unmount();
    expect(connection.heard).toBe(0);
  });

  it("says so in the first render already, before a film has begun", () => {
    put(navigator, "connection", Object.assign(new Source(), { saveData: true }));
    const seen: string[] = [];
    renderHook(() => seen.push(useMotionBudget()));
    expect(new Set(seen)).toEqual(new Set(["less"]));
  });

  it("is still inside a part of the page that somebody has paused", () => {
    const { result } = renderHook(() => useMotionBudget(), {
      wrapper: ({ children }) => (
        <MotionScopeContext.Provider value={{ paused: true, setPaused: () => {} }}>
          {children}
        </MotionScopeContext.Provider>
      ),
    });
    expect(result.current).toBe("still");
  });

  it("is less while the battery is low, but not while it charges", async () => {
    const battery = Object.assign(new Source(), { level: 0.1, charging: false });
    put(navigator, "getBattery", async () => battery);
    const { result, unmount } = renderHook(() => useMotionBudget());
    expect(result.current).toBe("full");
    await act(async () => {});
    expect(result.current).toBe("less");
    act(() => {
      battery.charging = true;
      battery.dispatchEvent(new Event("chargingchange"));
    });
    expect(result.current).toBe("full");
    unmount();
    expect(battery.heard).toBe(0);
  });

  it("hears nothing of a battery that answers after everybody has gone", async () => {
    const battery = Object.assign(new Source(), { level: 0.1, charging: false });
    put(navigator, "getBattery", async () => battery);
    renderHook(() => useMotionBudget()).unmount();
    await act(async () => {});
    expect(battery.heard).toBe(0);
  });

  it("goes on when a frame may not ask for the battery", async () => {
    put(navigator, "getBattery", () => Promise.reject(new Error("Not allowed")));
    const { result } = renderHook(() => useMotionBudget());
    await act(async () => {});
    expect(result.current).toBe("full");
  });

  it("is less once the page has jerked for two seconds, and stays so", () => {
    const { result } = renderHook(() => useMotionBudget());
    run(2000, 50);
    expect(result.current).toBe("full");
    run(3000, 50);
    expect(result.current).toBe("less");
    run(30_000, 16);
    expect(result.current).toBe("less");
    expect(frames.size).toBe(0);
  });

  it("sees a page that hardly gets a frame at all", () => {
    const { result } = renderHook(() => useMotionBudget());
    run(6000, 300);
    expect(result.current).toBe("less");
  });

  it("forgives a page that comes, one bad second, and a computer that slept", () => {
    const { result } = renderHook(() => useMotionBudget());
    // The first two seconds, while the page loads.
    run(2000, 200);
    run(1100, 50);
    run(20_000, 16);
    expect(result.current).toBe("full");
    run(60_000, 5000);
    run(20_000, 16);
    expect(result.current).toBe("full");
  });

  it("takes one frame a second for a page that the browser rests, not for a slow one", () => {
    // So Firefox does with a frame that is scrolled out of sight.
    const { result } = renderHook(() => useMotionBudget());
    run(30_000, 1000);
    expect(result.current).toBe("full");
  });

  it("is content with 30 frames a second, as a phone gives that saves its battery", () => {
    const { result } = renderHook(() => useMotionBudget());
    run(20_000, 1000 / 30);
    expect(result.current).toBe("full");
  });

  it("looks at no frame while the page is hidden", () => {
    const { result } = renderHook(() => useMotionBudget());
    run(2500, 50);
    show("hidden");
    expect(frames.size).toBe(0);
    run(10_000, 50);
    expect(result.current).toBe("full");
    show("visible");
    run(6000, 50);
    expect(result.current).toBe("less");
  });

  it("looks at the frames once for all components, and no more after the last", () => {
    const first = renderHook(() => useMotionBudget());
    const second = renderHook(() => useMotionBudget());
    run(2100, 16);
    expect(frames.size).toBe(1);
    first.unmount();
    expect(frames.size).toBe(1);
    second.unmount();
    expect(frames.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("leaves the frames out with measure off, also when that changes", () => {
    const { result, rerender } = renderHook(({ measure }) => useMotionBudget({ measure }), {
      initialProps: { measure: true },
    });
    run(6000, 50);
    expect(result.current).toBe("less");
    rerender({ measure: false });
    expect(result.current).toBe("full");
    expect(vi.getTimerCount()).toBe(0);
  });
});

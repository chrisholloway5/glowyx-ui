import { act, render, renderHook } from "@testing-library/react";
import { Profiler, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { type UseNowOptions, useNow, useToday } from "./use-now.js";

const START = Date.parse("2026-12-24T09:00:20.500Z");
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
/** What a sleeping computer does: the time of day goes on, and no timer runs. */
const sleep = (ms: number) => vi.setSystemTime(Date.now() + ms);

function setHidden(hidden: boolean) {
  const spy = vi.spyOn(document, "visibilityState", "get");
  spy.mockReturnValue(hidden ? "hidden" : "visible");
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
}

function watch(initialProps: UseNowOptions = {}) {
  let renders = 0;
  const hook = renderHook(
    (options: UseNowOptions) => {
      renders += 1;
      return useNow(options);
    },
    { initialProps },
  );
  return { ...hook, renders: () => renders };
}

function Probe({ now }: { now?: string }) {
  const time = useNow({ every: "second", now });
  return (
    <p>
      {String(time)} {String(useToday({ now }))} {String(useToday({ now, timeZone: "Asia/Tokyo" }))}
    </p>
  );
}

function Clock() {
  return <i>{useNow({ every: "second" })}</i>;
}

beforeEach(() => {
  vi.useFakeTimers({ now: START });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useNow", () => {
  it("changes on the full minute, not a minute after mounting", () => {
    const { result, renders } = watch();
    expect(result.current).toBe(START);
    pass(39_499);
    expect(result.current).toBe(START);
    pass(1);
    expect(result.current).toBe(Date.parse("2026-12-24T09:01:00Z"));
    pass(MINUTE);
    expect(result.current).toBe(Date.parse("2026-12-24T09:02:00Z"));
    expect(renders()).toBe(3);
  });

  it.each([
    ["second", 500],
    ["hour", 59 * MINUTE + 39_500],
  ] as const)("changes at each full %s", (every, wait) => {
    const { result } = watch({ every });
    pass(wait - 1);
    expect(result.current).toBe(START);
    pass(1);
    expect(result.current).toBe(START + wait);
  });

  it("changes at the reader's midnight for a day", () => {
    const { result } = watch({ every: "day" });
    const midnight = new Date(START).setHours(24, 0, 0, 0);
    pass(midnight - START - 1);
    expect(result.current).toBe(START);
    pass(1);
    expect(result.current).toBe(midnight);
  });

  it("has its full hours where the reader is, half past in UTC for India", () => {
    const zone = process.env.TZ;
    onTestFinished(() => {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    });
    process.env.TZ = "Asia/Kolkata";
    const { result } = watch({ every: "hour" });
    pass(HOUR);
    expect(result.current).toBe(Date.parse("2026-12-24T09:30:00Z"));
  });

  it("asks a function when to come back", () => {
    const every = vi.fn((now: number) => (now < START + 3000 ? 1000 : Number.POSITIVE_INFINITY));
    const { result } = watch({ every });
    for (let i = 0; i < 6; i++) pass(1000);
    expect(result.current).toBe(START + 3000);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("isn't held up by a function that is new in every render", () => {
    const { result, rerender } = watch({ every: () => 1000 });
    for (let i = 0; i < 4; i++) {
      pass(400);
      rerender({ every: () => 1000 });
    }
    expect(result.current).toBeGreaterThan(START + 900);
  });

  it.each([0, -5, Number.NaN])("doesn't spin when a function says %s", (wait) => {
    const every = vi.fn(() => wait);
    watch({ every });
    pass(160);
    expect(every.mock.calls.length).toBeLessThan(15);
  });

  it("does not fire at once for a wait of 40 days", () => {
    const { result, renders } = watch({ every: () => 40 * DAY });
    pass(3 * HOUR);
    expect(renders()).toBe(1);
    sleep(40 * DAY);
    pass(HOUR);
    expect(result.current).toBeGreaterThan(START + 40 * DAY);
  });

  it("shares one timer between 100 users and clears it after the last", () => {
    const add = vi.spyOn(document, "addEventListener");
    const users = Array.from({ length: 99 }, (_, i) =>
      watch({ every: i % 2 ? "minute" : () => 10_000 + i }),
    );
    const last = watch({ every: "second" });
    expect(vi.getTimerCount()).toBe(1);
    expect(add.mock.calls.filter(([type]) => type === "visibilitychange")).toHaveLength(1);
    pass(1000);
    expect(last.result.current).toBe(START + 500);
    expect(users[1]?.renders()).toBe(1);
    for (const { unmount } of users) unmount();
    expect(vi.getTimerCount()).toBe(1);
    last.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("stops in a hidden tab and catches up when it is seen", () => {
    const { result, renders } = watch({ every: "second" });
    setHidden(true);
    expect(vi.getTimerCount()).toBe(0);
    pass(HOUR);
    expect(renders()).toBe(1);
    setHidden(false);
    expect(result.current).toBe(START + HOUR);
    expect(vi.getTimerCount()).toBe(1);
  });

  it("sets no timer when it mounts in a hidden tab", () => {
    setHidden(true);
    const { result } = watch({ every: "second" });
    expect(vi.getTimerCount()).toBe(0);
    sleep(HOUR);
    setHidden(false);
    expect(result.current).toBe(START + HOUR);
  });

  it("is right when a sleeping computer wakes up, or its clock is set back", () => {
    const { result } = watch({ every: "hour" });
    sleep(5 * HOUR);
    act(() => void window.dispatchEvent(new Event("focus")));
    expect(result.current).toBe(START + 5 * HOUR);
    sleep(-4 * HOUR);
    act(() => void window.dispatchEvent(new Event("focus")));
    expect(result.current).toBe(START + HOUR);
  });

  it("keeps its time while paused, and is right again after it", () => {
    const { result, rerender } = watch({ every: "second" });
    rerender({ every: "second", paused: true });
    expect(vi.getTimerCount()).toBe(0);
    pass(MINUTE);
    expect(result.current).toBe(START);
    rerender({ every: "second" });
    pass(0);
    expect(result.current).toBe(START + MINUTE);
  });

  it("keeps a given time when it is paused from the start", () => {
    const { result } = watch({ now: "2026-01-01T00:00:00Z", paused: true });
    expect(result.current).toBe(Date.parse("2026-01-01T00:00:00Z"));
  });

  it("works in StrictMode, and leaves nothing behind", () => {
    const { result, unmount } = renderHook(() => useNow({ every: "second" }), {
      wrapper: StrictMode,
    });
    pass(500);
    expect(result.current).toBe(START + 500);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("useToday", () => {
  const today = (timeZone?: string) => renderHook(() => useToday({ timeZone })).result;

  it("moves today at midnight of the given zone", () => {
    // 09:00:20.5 in UTC: 22:00 in Auckland, and 01:00 in Los Angeles.
    const auckland = today("Pacific/Auckland");
    const angeles = today("America/Los_Angeles");
    expect(auckland.current).toBe("2026-12-24");
    pass(2 * HOUR - 20_501);
    expect(auckland.current).toBe("2026-12-24");
    pass(1);
    expect(auckland.current).toBe("2026-12-25");
    expect(angeles.current).toBe("2026-12-24");
  });

  it("moves at midnight after a day of 23 hours", () => {
    vi.setSystemTime(Date.parse("2026-03-29T00:00:00+01:00"));
    const berlin = today("Europe/Berlin");
    pass(23 * HOUR - 1);
    expect(berlin.current).toBe("2026-03-29");
    pass(1);
    expect(berlin.current).toBe("2026-03-30");
  });

  it("follows another zone at once, and renders once a day", () => {
    let renders = 0;
    const { result, rerender } = renderHook(
      ({ timeZone }) => {
        renders += 1;
        return useToday({ timeZone });
      },
      { initialProps: { timeZone: "UTC" } },
    );
    pass(10 * HOUR);
    expect(renders).toBe(1);
    rerender({ timeZone: "Pacific/Auckland" });
    expect(result.current).toBe("2026-12-25");
  });
});

describe("on a server", () => {
  async function hydrate(now?: string) {
    const box = document.body.appendChild(document.createElement("div"));
    const page = now === undefined ? <Probe /> : <Probe now={now} />;
    const html = renderToString(page);
    box.innerHTML = html;
    const text = box.textContent;
    sleep(2 * DAY);
    const onRecoverableError = vi.fn();
    const root = await act(async () => hydrateRoot(box, page, { onRecoverableError }));
    onTestFinished(() => {
      act(() => root.unmount());
      box.remove();
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    return { before: text, after: box.textContent };
  }

  it("doesn't read the clock there, which Next.js refuses in a page made ahead", () => {
    const clock = vi.spyOn(Date, "now");
    renderToString(<Probe />);
    expect(clock).not.toHaveBeenCalled();
  });

  it("is null, and hydrates without a warning", async () => {
    const { before, after } = await hydrate();
    expect(before).toBe("null null null");
    expect(after).toMatch(/^\d+ 2026-12-26 2026-12-26$/);
  });

  it("says the server's time on both sides, and then the reader's", async () => {
    const { before, after } = await hydrate("2026-12-24T20:00:00Z");
    expect(before).toBe(`${Date.parse("2026-12-24T20:00:00Z")} 2026-12-24 2026-12-25`);
    expect(after).toMatch(new RegExp(`^${START + 2 * DAY} 2026-12-26`));
  });
});

it("draws a page of clocks in one go", () => {
  const onRender = vi.fn();
  render(
    <Profiler id="clocks" onRender={onRender}>
      {["Berlin", "Lagos", "Lima", "Osaka"].map((city) => (
        <Clock key={city} />
      ))}
    </Profiler>,
  );
  onRender.mockClear();
  pass(500);
  expect(onRender).toHaveBeenCalledTimes(1);
});

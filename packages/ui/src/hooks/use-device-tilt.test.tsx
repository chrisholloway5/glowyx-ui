import { act, renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseDeviceTiltOptions, useDeviceTilt } from "./use-device-tilt.js";

const START = 1_800_000_000_000;

let frames = new Map<number, FrameRequestCallback>();
let nextFrame = 1;

function Tilt() {
  const { status, tilt } = useDeviceTilt();
  return createElement("p", null, `${status} ${tilt === null ? "none" : "set"}`);
}

beforeEach(() => {
  frames = new Map();
  nextFrame = 1;
  vi.useFakeTimers({ now: START });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    const id = nextFrame;
    nextFrame += 1;
    frames.set(id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    frames.delete(id);
  });
  secure(true);
  noSensor();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** jsdom has no setter for this, so it is put in place by hand. */
function secure(value: boolean) {
  Object.defineProperty(window, "isSecureContext", { configurable: true, value });
}

/** A browser without the sensor at all, as a computer has. */
function noSensor() {
  Object.defineProperty(window, "DeviceOrientationEvent", { configurable: true, value: undefined });
}

/** A browser with the sensor, and with or without the question an iPhone asks first. */
function sensor(ask?: () => Promise<string>) {
  Object.defineProperty(window, "DeviceOrientationEvent", {
    configurable: true,
    value: ask ? { requestPermission: ask } : {},
  });
}

/** One frame of the screen, with everything asked for it. */
function flushFrames() {
  act(() => {
    for (const [id, callback] of [...frames]) {
      frames.delete(id);
      callback(0);
    }
  });
}

function send(type: string, values: Record<string, unknown>) {
  const event = new Event(type);
  Object.assign(event, values);
  window.dispatchEvent(event);
}

function orientation(alpha: number | null, beta: number | null, gamma: number | null) {
  act(() => send("deviceorientation", { alpha, beta, gamma }));
}

function push(z: number) {
  send("devicemotion", {
    acceleration: { x: 0, y: 0, z },
    accelerationIncludingGravity: null,
  });
}
/** There, back and there again. */
function shake(z: number) {
  for (const force of [z, -z, z]) push(force);
}

function setup(options: UseDeviceTiltOptions = {}) {
  const hook = renderHook((props: UseDeviceTiltOptions) => useDeviceTilt(props), {
    initialProps: options,
    wrapper: StrictMode,
  });
  return { ...hook, now: () => hook.result.current };
}

/** Starts on a browser that has the sensor, and waits until the device is heard. */
function listening(options: UseDeviceTiltOptions = {}) {
  sensor();
  const hook = setup(options);
  act(() => void hook.result.current.start());
  orientation(0, 0, 0);
  flushFrames();
  return hook;
}

describe("useDeviceTilt", () => {
  it("starts nothing by itself", () => {
    sensor();
    const { now } = setup();
    expect(now()).toMatchObject({ status: "idle", tilt: null });
    orientation(10, 20, 30);
    shake(20);
    flushFrames();
    expect(now()).toMatchObject({ status: "idle", tilt: null });
    expect(frames.size).toBe(0);
  });

  it("is idle and without a tilt on a server", () => {
    expect(renderToString(createElement(Tilt))).toBe("<p>idle none</p>");
  });

  it("asks the phone first, and is on with the first event that has values", async () => {
    const ask = vi.fn(async () => "granted");
    sensor(ask);
    const { now } = setup();
    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = now().start();
    });
    expect(now().status).toBe("asking");
    await act(async () => {});
    expect(ask).toHaveBeenCalledTimes(1);
    expect(now().status).toBe("asking");
    orientation(10, 20, 30);
    flushFrames();
    expect(await answer).toBe(true);
    expect(now()).toMatchObject({ status: "on", tilt: { front: 20, side: 30, turn: 10 } });
  });

  it("says refused when the phone says no, and when asking throws", async () => {
    sensor(async () => "denied");
    const refused = setup();
    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = refused.now().start();
    });
    await act(async () => {
      expect(await answer).toBe(false);
    });
    expect(refused.now().status).toBe("refused");
    expect(frames.size).toBe(0);

    sensor(async () => {
      throw new Error("no");
    });
    const thrown = setup();
    act(() => {
      answer = thrown.now().start();
    });
    await act(async () => {
      expect(await answer).toBe(false);
    });
    expect(thrown.now().status).toBe("refused");
  });

  it("says unavailable where there is no sensor, or no secure page", async () => {
    const without = setup();
    expect(await act(() => without.now().start())).toBe(false);
    expect(without.now().status).toBe("unavailable");

    secure(false);
    sensor(async () => "granted");
    const insecure = setup();
    expect(await act(() => insecure.now().start())).toBe(false);
    expect(insecure.now().status).toBe("unavailable");
  });

  it("gives front, side and turn once per frame, and tells every event", () => {
    const onTilt = vi.fn();
    const { now } = listening({ onTilt });
    orientation(1, 2, 3);
    orientation(4, 5, 6);
    orientation(7, 8, 9);
    expect(onTilt).toHaveBeenCalledTimes(4);
    // Nothing is set while the frame is still to come.
    expect(now().tilt).toEqual({ front: 0, side: 0, turn: 0 });
    flushFrames();
    expect(onTilt).toHaveBeenCalledTimes(4);
    expect(now()).toMatchObject({ status: "on", tilt: { front: 8, side: 9, turn: 7 } });
    expect(frames.size).toBe(0);
  });

  it("says unavailable when the sensor sends an event without values", async () => {
    sensor();
    const { now } = setup();
    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = now().start();
    });
    orientation(null, null, null);
    await act(async () => {
      expect(await answer).toBe(false);
    });
    expect(now()).toMatchObject({ status: "unavailable", tilt: null });
    expect(frames.size).toBe(0);
  });

  it("says unavailable when nothing comes within a second", async () => {
    sensor();
    const { now } = setup();
    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = now().start();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(999);
      expect(now().status).toBe("asking");
      await vi.advanceTimersByTimeAsync(1);
      expect(await answer).toBe(false);
    });
    expect(now()).toMatchObject({ status: "unavailable", tilt: null });
  });

  it("starts nothing when stop comes while the phone is still asked", async () => {
    let settle: (state: string) => void = () => {};
    sensor(
      () =>
        new Promise<string>((done) => {
          settle = done;
        }),
    );
    const { now } = setup();
    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = now().start();
    });
    expect(now().status).toBe("asking");
    act(() => now().stop());
    expect(now().status).toBe("idle");
    await act(async () => {
      settle("granted");
      expect(await answer).toBe(false);
    });
    expect(now().status).toBe("idle");
    orientation(1, 2, 3);
    flushFrames();
    expect(now().tilt).toBe(null);
    expect(frames.size).toBe(0);
  });

  it("doesn't take a late no to the first question for the answer to the second", async () => {
    const refuse: (() => void)[] = [];
    sensor(() => new Promise((_, reject) => refuse.push(() => reject(new Error("no")))));
    const { now } = setup();
    act(() => void now().start());
    act(() => now().stop());
    act(() => void now().start());
    await act(async () => refuse[0]?.());
    expect(now().status).toBe("asking");
    await act(async () => refuse[1]?.());
    expect(now().status).toBe("refused");
  });

  it("asks nothing and hears nothing any more once the component is gone", async () => {
    const ask = vi.fn(async () => "granted");
    sensor(ask);
    const onTilt = vi.fn();
    const { now, unmount } = setup({ onTilt });
    const { start } = now();
    unmount();
    expect(await start()).toBe(false);
    expect(ask).not.toHaveBeenCalled();
    orientation(1, 2, 3);
    expect(onTilt).not.toHaveBeenCalled();
  });

  it("changes nothing when it is asked to start twice", async () => {
    sensor();
    const { now } = setup();
    let first: Promise<boolean> | undefined;
    let second: Promise<boolean> | undefined;
    act(() => {
      first = now().start();
    });
    act(() => {
      second = now().start();
    });
    expect(second).toBe(first);
    orientation(0, 10, 20);
    flushFrames();
    expect(await first).toBe(true);
    expect(await now().start()).toBe(true);
    expect(now()).toMatchObject({ status: "on", tilt: { front: 10, side: 20, turn: 0 } });
  });

  it("tells a shake once a second at most, and only above the limit", () => {
    const onShake = vi.fn();
    const { now } = listening({ onShake, shakeAt: 15 });
    shake(20);
    expect(onShake).toHaveBeenCalledTimes(1);
    shake(20);
    expect(onShake).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(999);
    });
    shake(20);
    expect(onShake).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    shake(20);
    expect(onShake).toHaveBeenCalledTimes(2);
    // Below the limit is no shake, and a phone that gives no acceleration says nothing.
    shake(10);
    expect(onShake).toHaveBeenCalledTimes(2);
    send("devicemotion", { acceleration: null, accelerationIncludingGravity: null });
    expect(onShake).toHaveBeenCalledTimes(2);
    expect(now().status).toBe("on");
  });

  it("takes off the weight of a phone that can't do it by itself, however it is held", () => {
    const onShake = vi.fn();
    listening({ onShake });
    const none = { x: null, y: null, z: null };
    const held = (x: number, y: number, z: number) =>
      send("devicemotion", {
        acceleration: none,
        accelerationIncludingGravity: { x, y, z },
      });
    held(0, 0, 9.81);
    held(0, 9.81, 0);
    held(1, -14, 5);
    // 20 with its weight, 10 without it.
    for (const side of [20, -20, 20]) held(side, 0, 0);
    expect(onShake).not.toHaveBeenCalled();
    held(20, 20, 9);
    held(-20, -20, 9);
    held(20, 20, 9);
    expect(onShake).toHaveBeenCalledTimes(1);
  });

  it("takes a knock for no shake, nor one long push, nor a hand that swings slowly", () => {
    const onShake = vi.fn();
    listening({ onShake });
    const later = (time: number) => act(() => void vi.advanceTimersByTime(time));
    // Put down on a table.
    push(40);
    later(2000);
    for (let i = 0; i < 10; i++) push(20);
    later(2000);
    for (const force of [20, -20, 20, -20]) {
      push(force);
      later(600);
    }
    expect(onShake).not.toHaveBeenCalled();
    shake(20);
    expect(onShake).toHaveBeenCalledTimes(1);
  });

  it("draws a component that doesn't read tilt for its status alone", () => {
    const onTilt = vi.fn();
    sensor();
    let draws = 0;
    const { result, rerender } = renderHook(
      ({ reads }) => {
        draws++;
        const device = useDeviceTilt({ onTilt });
        return { status: device.status, start: device.start, tilt: reads ? device.tilt : null };
      },
      { initialProps: { reads: false } },
    );
    act(() => void result.current.start());
    orientation(0, 0, 0);
    flushFrames();
    expect(result.current.status).toBe("on");
    const before = draws;
    for (const front of [10, 20, 30]) {
      orientation(0, front, 0);
      flushFrames();
    }
    expect(onTilt).toHaveBeenCalledTimes(4);
    expect(draws).toBe(before);

    // Whoever begins to read it gets the newest, and is drawn from then on.
    rerender({ reads: true });
    expect(result.current.tilt).toEqual({ front: 30, side: 0, turn: 0 });
    orientation(0, 40, 0);
    flushFrames();
    expect(result.current.tilt).toEqual({ front: 40, side: 0, turn: 0 });
  });

  it("speaks of the page, also when the phone is turned on its side", () => {
    const { now } = listening();
    const turned = (angle: number) => {
      vi.stubGlobal("screen", { orientation: { angle } });
      orientation(null, 10, 30);
      flushFrames();
      return now().tilt;
    };
    expect(turned(0)).toEqual({ front: 10, side: 30, turn: null });
    expect(turned(90)).toEqual({ front: -30, side: 10, turn: null });
    expect(turned(180)).toEqual({ front: -10, side: -30, turn: null });
    expect(turned(270)).toEqual({ front: 30, side: -10, turn: null });
  });

  it("draws nothing for a phone that trembles by less than a tenth of a degree", () => {
    const { now } = listening();
    orientation(0, 1.01, 2);
    flushFrames();
    const before = now().tilt;
    orientation(0, 1.04, 2.02);
    flushFrames();
    expect(now().tilt).toBe(before);
  });

  it("draws for a side or a turn alone, and stays on when an event has no values", () => {
    const { now } = listening();
    orientation(0, 0, 5);
    flushFrames();
    expect(now().tilt).toEqual({ front: 0, side: 5, turn: 0 });
    orientation(90, 0, 5);
    flushFrames();
    expect(now().tilt).toEqual({ front: 0, side: 5, turn: 90 });
    orientation(null, null, null);
    flushFrames();
    expect(now()).toMatchObject({ status: "on", tilt: { front: 0, side: 5, turn: 90 } });
  });

  it("hears a shake only while it is asked for", () => {
    const onShake = vi.fn();
    sensor();
    const { now, rerender } = setup();
    act(() => void now().start());
    orientation(0, 0, 0);
    flushFrames();
    shake(20);
    expect(onShake).not.toHaveBeenCalled();
    rerender({ onShake });
    shake(20);
    expect(onShake).toHaveBeenCalledTimes(1);
    rerender({});
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    shake(20);
    expect(onShake).toHaveBeenCalledTimes(1);
  });

  it("stays off when it is stopped before the next frame, and draws again after a new start", () => {
    const { now } = listening();
    orientation(0, 10, 0);
    act(() => now().stop());
    flushFrames();
    expect(now().status).toBe("idle");

    act(() => void now().start());
    orientation(0, 20, 0);
    orientation(0, 30, 0);
    flushFrames();
    expect(now()).toMatchObject({ status: "on", tilt: { front: 30 } });
  });

  it("takes the listeners away at stop and at unmounting", () => {
    const onTilt = vi.fn();
    const onShake = vi.fn();
    const stopped = listening({ onTilt, onShake });
    orientation(0, 1, 2);
    flushFrames();
    act(() => stopped.now().stop());
    expect(stopped.now()).toMatchObject({ status: "idle", tilt: { front: 1, side: 2, turn: 0 } });
    orientation(0, 3, 4);
    shake(20);
    flushFrames();
    expect(onTilt).toHaveBeenCalledTimes(2);
    expect(onShake).not.toHaveBeenCalled();
    expect(stopped.now().tilt).toEqual({ front: 1, side: 2, turn: 0 });

    const gone = listening({ onTilt, onShake });
    gone.unmount();
    orientation(0, 5, 6);
    shake(20);
    flushFrames();
    expect(onTilt).toHaveBeenCalledTimes(3);
    expect(onShake).not.toHaveBeenCalled();
    expect(frames.size).toBe(0);
  });

  it("keeps start and stop the same, and uses the options of the last render", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { now, rerender } = setup({ onTilt: first });
    sensor();
    const { start, stop } = now();
    act(() => void start());
    orientation(0, 0, 0);
    flushFrames();
    rerender({ onTilt: second });
    orientation(1, 2, 3);
    flushFrames();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(now().start).toBe(start);
    expect(now().stop).toBe(stop);
  });
});

import { act, render, renderHook } from "@testing-library/react";
import * as React from "react";
import { type ComponentType, type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseVoiceRecorderOptions, useVoiceRecorder } from "./use-voice-recorder.js";

class FakeTrack extends EventTarget {
  readyState = "live";
  stop() {
    this.readyState = "ended";
  }
  /** The microphone is pulled out. */
  end() {
    this.stop();
    this.dispatchEvent(new Event("ended"));
  }
}

class FakeStream {
  tracks = [new FakeTrack()];
  getTracks = () => this.tracks;
}

let recorders: FakeRecorder[] = [];
let supported = ["audio/webm"];
/** Whether the recorder hears anything before it is stopped. */
let sound = true;

class FakeRecorder {
  static isTypeSupported = (type: string) => supported.includes(type);
  state = "inactive";
  timeslice: number | undefined;
  mimeType: string;
  onstart?: () => void;
  onstop?: () => void;
  onerror?: () => void;
  ondataavailable?: (event: { data: Blob }) => void;
  constructor(
    readonly stream: FakeStream,
    options?: { mimeType: string },
  ) {
    this.mimeType = options?.mimeType ?? "";
    recorders.push(this);
  }
  start(timeslice?: number) {
    this.timeslice = timeslice;
    this.state = "recording";
    queueMicrotask(() => this.onstart?.());
  }
  pause() {
    this.state = "paused";
  }
  resume() {
    this.state = "recording";
  }
  stop() {
    if (this.state === "inactive") throw new Error("InvalidStateError");
    this.state = "inactive";
    queueMicrotask(() => {
      this.give(sound ? "end" : "");
      this.onstop?.();
    });
  }
  give(text: string) {
    this.ondataavailable?.({ data: new Blob([text]) });
  }
}

const getUserMedia = vi.fn<(constraints: MediaStreamConstraints) => Promise<FakeStream>>();
let streams: FakeStream[] = [];

const settle = () => act(async () => {});
const wait = (ms: number) => act(async () => vi.advanceTimersByTimeAsync(ms));
const isOff = () =>
  streams.every(({ tracks }) => tracks.every(({ readyState }) => readyState === "ended"));

function setup(options: UseVoiceRecorderOptions = {}) {
  const onComplete = vi.fn<NonNullable<UseVoiceRecorderOptions["onComplete"]>>();
  const hook = renderHook((props: UseVoiceRecorderOptions) => useVoiceRecorder(props), {
    initialProps: { onComplete, ...options },
  });
  const run = async (name: "start" | "pause" | "resume" | "stop" | "cancel") => {
    act(() => hook.result.current[name]());
    await settle();
  };
  return { ...hook, onComplete, run, now: () => hook.result.current };
}

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 });
  recorders = [];
  streams = [];
  supported = ["audio/webm"];
  sound = true;
  getUserMedia.mockReset().mockImplementation(async () => {
    const stream = new FakeStream();
    streams.push(stream);
    return stream;
  });
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia }, configurable: true });
  vi.stubGlobal("MediaRecorder", FakeRecorder);
});
afterEach(() => {
  Reflect.deleteProperty(navigator, "mediaDevices");
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// React has it since version 19.2.
const { Activity } = React as {
  Activity?: ComponentType<{ mode: "visible" | "hidden"; children: ReactNode }>;
};

const Probe = () => <i>{useVoiceRecorder().state}</i>;
function Button() {
  const { state, start } = useVoiceRecorder();
  return (
    <button type="button" onClick={start}>
      {state}
    </button>
  );
}

describe("useVoiceRecorder", () => {
  it("asks, records, and hands over the sound with its length and its type", async () => {
    const { result, run, now, onComplete } = setup();
    expect(now()).toMatchObject({ state: "idle", stream: null, startedAt: null, error: null });
    expect(getUserMedia).not.toHaveBeenCalled();
    const first = result.current;
    act(() => first.start());
    expect(now().state).toBe("asking");
    await settle();
    expect(now()).toMatchObject({ state: "recording", stream: streams[0], startedAt: 1_000_000 });
    await wait(3000);
    await run("stop");
    expect(now()).toMatchObject({ state: "idle", stream: null, startedAt: null });
    expect(isOff()).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);
    const [blob, details] = onComplete.mock.lastCall ?? [];
    expect(details).toEqual({ duration: 3000, type: "audio/webm" });
    expect(blob?.type).toBe("audio/webm");
    expect(blob?.size).toBe(3);
    expect(now().start).toBe(first.start);
  });

  it("takes the first type the browser records, or leaves the choice to it", async () => {
    supported = ["audio/ogg", "audio/mp4"];
    const { run } = setup();
    await run("start");
    expect(recorders[0]?.mimeType).toBe("audio/mp4");
    await run("cancel");
    supported = [];
    await run("start");
    expect(recorders[1]?.mimeType).toBe("");
    await run("cancel");
  });

  it("does nothing at a second start while it asks or records", async () => {
    const { result, run } = setup();
    act(() => {
      result.current.start();
      result.current.start();
    });
    await settle();
    await run("start");
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(recorders).toHaveLength(1);
  });

  it("throws everything away at cancel, and turns the microphone off", async () => {
    const { run, now, onComplete } = setup();
    await run("start");
    await run("cancel");
    expect(now().state).toBe("idle");
    expect(isOff()).toBe(true);
    expect(onComplete).not.toHaveBeenCalled();
    expect(recorders[0]?.state).toBe("inactive");
  });

  it.each(["cancel", "stop", "unmount"])(
    "gives back a permission that comes after %s",
    async (how) => {
      let allow = (_: FakeStream) => {};
      getUserMedia.mockReturnValue(
        new Promise((resolve) => {
          allow = resolve;
        }),
      );
      const { run, unmount, now, onComplete } = setup();
      await run("start");
      if (how === "unmount") unmount();
      else await run(how as "cancel" | "stop");
      const stream = new FakeStream();
      streams.push(stream);
      allow(stream);
      await settle();
      expect(isOff()).toBe(true);
      expect(recorders).toHaveLength(0);
      expect(onComplete).not.toHaveBeenCalled();
      if (how !== "unmount") expect(now().state).toBe("idle");
    },
  );

  it("turns the microphone off when the component goes, and never on again after it", async () => {
    const { run, result, unmount, onComplete } = setup();
    await run("start");
    unmount();
    await settle();
    expect(isOff()).toBe(true);
    expect(onComplete).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    result.current.start();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["NotAllowedError", "denied"],
    ["SecurityError", "denied"],
    ["NotFoundError", "no-device"],
    ["OverconstrainedError", "no-device"],
    ["NotReadableError", "in-use"],
    ["TypeError", "failed"],
  ])("says why: %s is %s", async (name, reason) => {
    getUserMedia.mockRejectedValueOnce(Object.assign(new Error("No"), { name }));
    const { run, now } = setup();
    await run("start");
    expect(now()).toMatchObject({ state: "error", error: reason });
    // And tries again.
    await run("start");
    expect(now()).toMatchObject({ state: "recording", error: null });
  });

  it("says that it is unsupported on a page without HTTPS, and in a browser that can't", async () => {
    Reflect.deleteProperty(navigator, "mediaDevices");
    const plain = setup();
    await plain.run("start");
    expect(plain.now()).toMatchObject({ state: "error", error: "unsupported" });
    await plain.run("cancel");
    expect(plain.now()).toMatchObject({ state: "idle", error: null });
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia },
      configurable: true,
    });
    vi.stubGlobal("MediaRecorder", undefined);
    const old = setup();
    await old.run("start");
    expect(old.now().error).toBe("unsupported");
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("turns the microphone off when it can't begin", async () => {
    vi.stubGlobal(
      "MediaRecorder",
      class extends FakeRecorder {
        override start() {
          throw new Error("NotSupportedError");
        }
      },
    );
    const { run, now } = setup();
    await run("start");
    expect(now().error).toBe("failed");
    expect(isOff()).toBe(true);
  });

  it("hands over what there is when the microphone is pulled out", async () => {
    const { run, now, onComplete } = setup();
    await run("start");
    await wait(2000);
    act(() => streams[0]?.tracks[0]?.end());
    await settle();
    expect(now()).toMatchObject({ state: "idle", error: null });
    expect(onComplete.mock.lastCall?.[1].duration).toBe(2000);
  });

  it("says that it failed halfway, and still hands over what there is", async () => {
    const { run, now, onComplete } = setup();
    await run("start");
    act(() => recorders[0]?.onerror?.());
    await settle();
    expect(now()).toMatchObject({ state: "error", error: "failed" });
    expect(isOff()).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("counts pauses neither in the length nor in startedAt", async () => {
    const { run, now, onComplete } = setup();
    await run("start");
    await wait(1000);
    await run("pause");
    expect(now()).toMatchObject({ state: "paused", pausedAt: 1_001_000, startedAt: 1_000_000 });
    expect(isOff()).toBe(false);
    await wait(5000);
    await run("resume");
    expect(now()).toMatchObject({ state: "recording", pausedAt: null, startedAt: 1_005_000 });
    await wait(500);
    expect(Date.now() - (now().startedAt ?? 0)).toBe(1500);
    await run("pause");
    await wait(5000);
    await run("stop");
    expect(onComplete.mock.lastCall?.[1].duration).toBe(1500);
  });

  it("stops by itself at maxDuration, pauses not counted", async () => {
    const { run, now, onComplete } = setup({ maxDuration: 2000 });
    await run("start");
    await wait(1500);
    await run("pause");
    await wait(9000);
    await run("resume");
    await wait(400);
    expect(now().state).toBe("recording");
    await wait(101);
    expect(now().state).toBe("idle");
    expect(onComplete.mock.lastCall?.[1].duration).toBe(2000);
    expect(isOff()).toBe(true);
  });

  it("gives the pieces to onData once a second, and none after cancel", async () => {
    const onData = vi.fn();
    const { run, onComplete } = setup({ onData });
    await run("start");
    expect(recorders[0]?.timeslice).toBe(1000);
    recorders[0]?.give("one");
    recorders[0]?.give("");
    expect(onData).toHaveBeenCalledTimes(1);
    await run("stop");
    expect(onData).toHaveBeenCalledTimes(2);
    expect(onComplete.mock.lastCall?.[0].size).toBe(6);
    await run("start");
    await run("cancel");
    expect(onData).toHaveBeenCalledTimes(2);
    const quiet = setup();
    await quiet.run("start");
    expect(recorders.at(-1)?.timeslice).toBeUndefined();
  });

  it("still hands over what was stopped in the press that closed it", async () => {
    const { result, run, unmount, onComplete } = setup();
    await run("start");
    act(() => result.current.stop());
    unmount();
    await settle();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(isOff()).toBe(true);
  });

  it("asks for the chosen microphone", async () => {
    const { run } = setup({ deviceId: "desk" });
    await run("start");
    expect(getUserMedia).toHaveBeenLastCalledWith({ audio: { deviceId: { exact: "desk" } } });
  });

  it("hands over nothing when nothing was recorded", async () => {
    sound = false;
    const { run, now, onComplete } = setup();
    await run("start");
    await run("stop");
    expect(now().state).toBe("idle");
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("may begin anew before the last recording has arrived", async () => {
    const { result, now, run, onComplete } = setup();
    await run("start");
    act(() => {
      result.current.stop();
      result.current.stop();
      result.current.start();
    });
    await settle();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(now()).toMatchObject({ state: "recording", stream: streams[1] });
    await run("cancel");
  });

  it("doesn't count the last recording into one that ends before it has begun", async () => {
    const { result, run, onComplete } = setup();
    await run("start");
    await wait(3000);
    await run("stop");
    vi.stubGlobal(
      "MediaRecorder",
      class extends FakeRecorder {
        override start() {
          this.state = "recording";
          this.stream.tracks[0]?.end();
        }
      },
    );
    act(() => result.current.start());
    await settle();
    expect(onComplete).toHaveBeenCalledTimes(2);
    expect(onComplete.mock.lastCall?.[1].duration).toBe(0);
  });

  it.runIf(Activity)("is idle when it comes back after it was hidden", async () => {
    const Hides = Activity as NonNullable<typeof Activity>;
    const page = (mode: "visible" | "hidden") => (
      <Hides mode={mode}>
        <Button />
      </Hides>
    );
    const { container, rerender } = render(page("visible"));
    act(() => container.querySelector("button")?.click());
    await settle();
    expect(container).toHaveTextContent("recording");
    rerender(page("hidden"));
    await settle();
    expect(isOff()).toBe(true);
    rerender(page("visible"));
    expect(container).toHaveTextContent("idle");
  });

  it("works in StrictMode, and is idle on a server", async () => {
    const { result } = renderHook(() => useVoiceRecorder(), { wrapper: StrictMode });
    act(() => result.current.start());
    await settle();
    expect(result.current.state).toBe("recording");
    expect(renderToString(<Probe />)).toBe("<i>idle</i>");
  });
});

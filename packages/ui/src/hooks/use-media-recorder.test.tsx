import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseMediaRecorderOptions, useMediaRecorder } from "./use-media-recorder.js";

class FakeTrack extends EventTarget {
  readyState = "live";
  kind: "video" | "audio";
  constructor(kind: "video" | "audio") {
    super();
    this.kind = kind;
  }
  stop() {
    this.readyState = "ended";
  }
  /** Somebody ends the sharing in the browser's bar, or pulls the camera out. */
  end() {
    this.stop();
    this.dispatchEvent(new Event("ended"));
  }
}

class FakeStream {
  constructor(readonly tracks: FakeTrack[]) {}
  getTracks = () => [...this.tracks];
}

const stream = (...kinds: ("video" | "audio")[]) =>
  new FakeStream(kinds.map((kind) => new FakeTrack(kind)));

let recorders: FakeRecorder[] = [];
let supported = ["video/webm;codecs=vp9,opus", "audio/webm;codecs=opus"];
/** Whether the recorder hears anything before it is stopped. */
let sound = true;

class FakeRecorder {
  static isTypeSupported = (type: string) => supported.includes(type);
  state = "inactive";
  timeslice: number | undefined;
  mimeType: string;
  settings: MediaRecorderOptions | undefined;
  onstart?: () => void;
  onstop?: () => void;
  onerror?: () => void;
  ondataavailable?: (event: { data: Blob }) => void;
  constructor(
    readonly source: FakeStream,
    options?: MediaRecorderOptions,
  ) {
    this.mimeType = options?.mimeType ?? "";
    this.settings = options;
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

const settle = () => act(async () => {});
const wait = (ms: number) => act(async () => vi.advanceTimersByTimeAsync(ms));

function setup(options: UseMediaRecorderOptions = {}) {
  const onComplete = vi.fn<NonNullable<UseMediaRecorderOptions["onComplete"]>>();
  const hook = renderHook((props: UseMediaRecorderOptions) => useMediaRecorder(props), {
    initialProps: { onComplete, ...options } as UseMediaRecorderOptions,
  });
  const run = async (name: "pause" | "resume" | "stop" | "cancel") => {
    act(() => hook.result.current[name]());
    await settle();
  };
  const begin = (source: FakeStream) => {
    let made = false;
    act(() => {
      made = hook.result.current.start(source as unknown as MediaStream);
    });
    return made;
  };
  return { ...hook, onComplete, run, begin, now: () => hook.result.current };
}

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 });
  recorders = [];
  supported = ["video/webm;codecs=vp9,opus", "audio/webm;codecs=opus"];
  sound = true;
  vi.stubGlobal("MediaRecorder", FakeRecorder);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const Probe = () => <i>{useMediaRecorder().state}</i>;

describe("useMediaRecorder", () => {
  it("records a stream and hands over one Blob with its length and its type", async () => {
    const { now, begin, run, onComplete } = setup();
    expect(now()).toMatchObject({ state: "idle", startedAt: null, error: null });
    expect(begin(stream("video", "audio"))).toBe(true);
    await settle();
    expect(now()).toMatchObject({ state: "recording", startedAt: 1_000_000 });
    // A second start while one goes on does nothing, and the first goes on.
    expect(begin(stream("audio"))).toBe(false);
    await wait(3000);
    await run("stop");
    expect(now()).toMatchObject({ state: "idle", startedAt: null });
    expect(onComplete).toHaveBeenCalledTimes(1);
    const [blob, details] = onComplete.mock.lastCall ?? [];
    expect(details).toEqual({ duration: 3000, type: "video/webm;codecs=vp9,opus" });
    expect(blob?.type).toBe("video/webm;codecs=vp9,opus");
    expect(blob?.size).toBe(3);
  });

  it("picks a type for film and one for sound, or leaves the choice to the browser", async () => {
    const { begin, run } = setup();
    supported = ["video/mp4", "video/webm;codecs=vp9,opus"];
    begin(stream("video", "audio"));
    expect(recorders[0]?.mimeType).toBe("video/webm;codecs=vp9,opus");
    await run("cancel");
    supported = ["audio/ogg;codecs=opus"];
    begin(stream("audio"));
    expect(recorders[1]?.settings).toEqual({ mimeType: "audio/ogg;codecs=opus" });
    await run("cancel");
    supported = [];
    begin(stream("audio"));
    expect(recorders[2]?.mimeType).toBe("");
    await run("cancel");
  });

  it("names no sound for a stream without one, for which Firefox would wait for ever", async () => {
    const { begin, run } = setup({ type: "video/webm;codecs=vp8,opus" });
    supported = [
      "video/webm;codecs=vp8,opus",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8",
    ];
    begin(stream("video"));
    expect(recorders[0]?.mimeType).toBe("video/webm;codecs=vp8");
    await run("cancel");
    begin(stream("video", "audio"));
    expect(recorders[1]?.mimeType).toBe("video/webm;codecs=vp8,opus");
  });

  it("counts no track that has ended when it picks the type", async () => {
    const { begin, run } = setup();
    supported = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp9", "audio/webm;codecs=opus"];
    // The microphone was pulled out of a shared screen, and the camera switched off in a call.
    const screen = stream("video", "audio");
    screen.tracks[1]?.stop();
    begin(screen);
    expect(recorders[0]?.mimeType).toBe("video/webm;codecs=vp9");
    await run("cancel");
    const call = stream("video", "audio");
    call.tracks[0]?.stop();
    begin(call);
    expect(recorders[1]?.mimeType).toBe("audio/webm;codecs=opus");
  });

  it("lets go of a track too that was taken out of the stream meanwhile", async () => {
    const { begin, run } = setup();
    const source = stream("video", "audio");
    const [, sound] = source.tracks;
    const remove = vi.spyOn(sound as FakeTrack, "removeEventListener");
    begin(source);
    await settle();
    source.tracks.pop();
    await run("stop");
    expect(remove).toHaveBeenCalledWith("ended", expect.any(Function));
  });

  it("records the type you want when the browser can", async () => {
    const { begin, run, rerender } = setup({ type: "video/mp4" });
    supported = ["video/webm", "video/mp4"];
    begin(stream("video"));
    expect(recorders[0]?.mimeType).toBe("video/mp4");
    await run("cancel");
    rerender({ type: "video/quicktime" });
    begin(stream("video"));
    expect(recorders[1]?.mimeType).toBe("video/webm");
  });

  it("passes the timeslice and the bit rates to the recorder", async () => {
    const { begin } = setup({
      onData: () => {},
      timeslice: 500,
      videoBitsPerSecond: 2_000_000,
      audioBitsPerSecond: 128_000,
    });
    begin(stream("video", "audio"));
    expect(recorders[0]?.timeslice).toBe(500);
    expect(recorders[0]?.settings).toMatchObject({
      videoBitsPerSecond: 2_000_000,
      audioBitsPerSecond: 128_000,
    });
  });

  it("leaves the tracks of the stream alone", async () => {
    const { begin, run } = setup();
    const first = stream("video", "audio");
    begin(first);
    await run("stop");
    expect(first.tracks.every((track) => track.readyState === "live")).toBe(true);
    const second = stream("audio");
    begin(second);
    await run("cancel");
    expect(second.tracks.every((track) => track.readyState === "live")).toBe(true);
  });

  it("leaves nothing behind on a stream that goes on", async () => {
    const { begin, run } = setup();
    const source = stream("video");
    const track = source.tracks[0] as FakeTrack;
    const add = vi.spyOn(track, "addEventListener");
    const remove = vi.spyOn(track, "removeEventListener");
    for (const end of ["stop", "cancel"] as const) {
      begin(source);
      await run(end);
    }
    expect(add).toHaveBeenCalledTimes(2);
    expect(remove.mock.calls).toEqual(add.mock.calls);
  });

  it("ends by itself when every track ends from outside, and hands over what there is", async () => {
    const { begin, now, onComplete } = setup();
    const source = stream("video", "audio");
    begin(source);
    await settle();
    await wait(2000);
    // One track ending is not the end of the sharing.
    act(() => source.tracks[0]?.end());
    await settle();
    expect(now().state).toBe("recording");
    act(() => source.tracks[1]?.end());
    await settle();
    expect(now()).toMatchObject({ state: "idle", error: null });
    expect(onComplete.mock.lastCall?.[1].duration).toBe(2000);
  });

  it("stops by itself at maxDuration, pauses not counted", async () => {
    const { begin, run, now, onComplete } = setup({ maxDuration: 2000 });
    begin(stream("audio"));
    await wait(1500);
    await run("pause");
    await wait(9000);
    await run("resume");
    await wait(400);
    expect(now().state).toBe("recording");
    await wait(101);
    expect(now().state).toBe("idle");
    expect(onComplete.mock.lastCall?.[1].duration).toBe(2000);
  });

  it("counts pauses neither in the length nor in startedAt", async () => {
    const { begin, run, now, onComplete } = setup();
    begin(stream("audio"));
    await settle();
    await wait(1000);
    await run("pause");
    expect(now()).toMatchObject({ state: "paused", pausedAt: 1_001_000, startedAt: 1_000_000 });
    await wait(5000);
    await run("resume");
    expect(now()).toMatchObject({ state: "recording", pausedAt: null, startedAt: 1_005_000 });
    await wait(500);
    await run("stop");
    expect(onComplete.mock.lastCall?.[1].duration).toBe(1500);
  });

  it("gives the pieces to onData, and none after cancel, also when one comes late", async () => {
    const onData = vi.fn();
    const { begin, run, now, onComplete } = setup({ onData });
    begin(stream("audio"));
    await settle();
    expect(recorders[0]?.timeslice).toBe(1000);
    recorders[0]?.give("one");
    recorders[0]?.give("");
    expect(onData).toHaveBeenCalledTimes(1);
    await run("cancel");
    expect(now().state).toBe("idle");
    recorders[0]?.give("two");
    await settle();
    expect(onData).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("keeps the pieces of a second recording apart from the first", async () => {
    const { result, begin, run, onComplete } = setup();
    begin(stream("audio"));
    await settle();
    recorders[0]?.give("first");
    act(() => {
      result.current.stop();
      result.current.start(stream("audio") as unknown as MediaStream);
    });
    await settle();
    expect(recorders).toHaveLength(2);
    recorders[1]?.give("second");
    await run("stop");
    expect(onComplete).toHaveBeenCalledTimes(2);
    expect(onComplete.mock.calls[0]?.[0].size).toBe(8);
    expect(onComplete.mock.lastCall?.[0].size).toBe(9);
  });

  it("says why it can't", async () => {
    const { begin, run, now } = setup();
    const dead = stream("audio");
    dead.tracks[0]?.stop();
    expect(begin(dead)).toBe(false);
    expect(now()).toMatchObject({ state: "error", error: "no-track" });
    await run("cancel");
    expect(now()).toMatchObject({ state: "idle", error: null });
    vi.stubGlobal("MediaRecorder", undefined);
    expect(begin(stream("audio"))).toBe(false);
    expect(now()).toMatchObject({ state: "error", error: "unsupported" });
    await run("cancel");
    vi.stubGlobal(
      "MediaRecorder",
      class {
        static isTypeSupported = () => true;
        constructor() {
          throw new Error("NotSupportedError");
        }
      },
    );
    expect(begin(stream("audio"))).toBe(false);
    expect(now()).toMatchObject({ state: "error", error: "failed" });
    await run("cancel");
    vi.stubGlobal(
      "MediaRecorder",
      class extends FakeRecorder {
        override start() {
          throw new Error("NotSupportedError");
        }
      },
    );
    expect(begin(stream("audio"))).toBe(false);
    expect(now()).toMatchObject({ state: "error", error: "failed" });
    // And tries again.
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    expect(begin(stream("audio"))).toBe(true);
    await settle();
    expect(now()).toMatchObject({ state: "recording", error: null });
  });

  it("hands over nothing when nothing was recorded", async () => {
    sound = false;
    const { begin, run, now, onComplete } = setup();
    begin(stream("audio"));
    await run("stop");
    expect(now().state).toBe("idle");
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("throws a running recording away at unmount, and still hands over one stopped before it", async () => {
    const { begin, unmount, onComplete } = setup();
    begin(stream("audio"));
    await settle();
    unmount();
    await settle();
    expect(onComplete).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);

    const second = setup();
    second.begin(stream("audio"));
    await settle();
    act(() => second.result.current.stop());
    second.unmount();
    await settle();
    expect(second.onComplete).toHaveBeenCalledTimes(1);
  });

  it("works in StrictMode, and is idle on a server", async () => {
    const { result } = renderHook(() => useMediaRecorder(), { wrapper: StrictMode });
    act(() => {
      result.current.start(stream("audio") as unknown as MediaStream);
    });
    await settle();
    expect(result.current.state).toBe("recording");
    expect(renderToString(<Probe />)).toBe("<i>idle</i>");
  });
});

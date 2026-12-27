import { act, render, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useScreenShare } from "./use-screen-share.js";

let api: ReturnType<typeof useScreenShare>;

function Share() {
  const share = useScreenShare();
  api = share;
  return <output>{`${share.status} ${share.stream === null ? "none" : "stream"}`}</output>;
}

/** jsdom has no MediaStream, so a stand-in that does what the hook asks of one. */
class FakeTrack extends EventTarget {
  readonly kind: string;
  readyState = "live";
  stops = 0;
  constructor(kind: string) {
    super();
    this.kind = kind;
  }
  stop() {
    this.stops += 1;
    this.readyState = "ended";
  }
}

class FakeStream {
  readonly tracks: FakeTrack[];
  constructor(kinds: readonly string[]) {
    this.tracks = kinds.map((kind) => new FakeTrack(kind));
  }
  getTracks() {
    return [...this.tracks];
  }
  getVideoTracks() {
    return this.tracks.filter((track) => track.kind === "video");
  }
  getAudioTracks() {
    return this.tracks.filter((track) => track.kind === "audio");
  }
}

const asStream = (stream: FakeStream) => stream as unknown as MediaStream;

/** One open dialog, and the way to answer it. */
let dialogs: { yes: (stream: MediaStream) => void; no: (error: unknown) => void }[] = [];
const ask = vi.fn(
  () =>
    new Promise<MediaStream>((yes, no) => {
      dialogs.push({ yes, no });
    }),
);

const stubDevices = (value: unknown) => {
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value });
};

/** Answers the dialog of one start, as the browser does when the person picks a screen. */
async function answer(index: number, stream: FakeStream) {
  await act(async () => {
    dialogs[index]?.yes(asStream(stream));
  });
}

async function refuse(index: number, error: unknown) {
  await act(async () => {
    dialogs[index]?.no(error);
  });
}

const stops = (stream: FakeStream) => stream.tracks.map((track) => track.stops);

beforeEach(() => {
  dialogs = [];
  ask.mockClear();
  stubDevices({ getDisplayMedia: ask });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("useScreenShare", () => {
  it("asks nothing before start()", () => {
    const { result } = renderHook(() => useScreenShare());
    expect(result.current.status).toBe("idle");
    expect(result.current.stream).toBe(null);
    expect(ask).not.toHaveBeenCalled();
  });

  it("gives its first value on a server and touches nothing of the browser", () => {
    expect(renderToString(<Share />)).toContain(">idle none<");
    expect(ask).not.toHaveBeenCalled();
  });

  it("gives the stream and says it is sharing", async () => {
    const { result } = renderHook(() => useScreenShare());
    const screen = new FakeStream(["video", "audio"]);
    let given: MediaStream | null = null;
    act(() => {
      void result.current.start().then((stream) => {
        given = stream;
      });
    });
    expect(result.current.status).toBe("asking");
    expect(ask).toHaveBeenCalledWith({ video: true, audio: false });
    await answer(0, screen);
    expect(given).toBe(asStream(screen));
    expect(result.current.status).toBe("sharing");
    expect(result.current.stream).toBe(asStream(screen));
  });

  it("asks for sound when it is told to", async () => {
    const { result, rerender } = renderHook(
      ({ audio }: { audio: boolean }) => useScreenShare({ audio }),
      { initialProps: { audio: false } },
    );
    const before = { start: result.current.start, stop: result.current.stop };
    rerender({ audio: true });
    expect(result.current.start).toBe(before.start);
    expect(result.current.stop).toBe(before.stop);
    act(() => {
      void result.current.start();
    });
    expect(ask).toHaveBeenCalledWith({ video: true, audio: true });
  });

  it("ends when the browser's own bar does, and calls onEnd once", async () => {
    const onEnd = vi.fn();
    const { result } = renderHook(() => useScreenShare({ onEnd }));
    const screen = new FakeStream(["video", "audio"]);
    act(() => {
      void result.current.start();
    });
    await answer(0, screen);
    act(() => {
      screen.getVideoTracks()[0]?.dispatchEvent(new Event("ended"));
    });
    expect(result.current.status).toBe("idle");
    expect(result.current.stream).toBe(null);
    expect(stops(screen)).toEqual([1, 1]);
    expect(onEnd).toHaveBeenCalledTimes(1);
    // A second "ended" for a track that is already gone changes nothing.
    act(() => {
      screen.getVideoTracks()[0]?.dispatchEvent(new Event("ended"));
    });
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("ends nothing when an audio track alone ends", async () => {
    const onEnd = vi.fn();
    const { result } = renderHook(() => useScreenShare({ onEnd }));
    const screen = new FakeStream(["video", "audio"]);
    act(() => {
      void result.current.start();
    });
    await answer(0, screen);
    act(() => {
      screen.getAudioTracks()[0]?.dispatchEvent(new Event("ended"));
    });
    expect(result.current.status).toBe("sharing");
    expect(result.current.stream).toBe(asStream(screen));
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("stops every track on stop() and calls onEnd not", async () => {
    const onEnd = vi.fn();
    const { result } = renderHook(() => useScreenShare({ onEnd }));
    const screen = new FakeStream(["video", "audio"]);
    act(() => {
      void result.current.start();
    });
    await answer(0, screen);
    act(() => result.current.stop());
    expect(stops(screen)).toEqual([1, 1]);
    expect(result.current.status).toBe("idle");
    expect(result.current.stream).toBe(null);
    expect(onEnd).not.toHaveBeenCalled();
    // The browser sends no "ended" for a track that stop() stopped, and nothing is set twice.
    act(() => result.current.stop());
    expect(stops(screen)).toEqual([1, 1]);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("says refused when the person says no or closes the dialog, and may be asked again", async () => {
    const { result } = renderHook(() => useScreenShare());
    act(() => {
      void result.current.start();
    });
    await refuse(0, new DOMException("Permission denied", "NotAllowedError"));
    expect(result.current.status).toBe("refused");
    expect(result.current.stream).toBe(null);
    act(() => {
      void result.current.start();
    });
    expect(ask).toHaveBeenCalledTimes(2);
    await answer(1, new FakeStream(["video"]));
    expect(result.current.status).toBe("sharing");
  });

  it("says failed for any other error", async () => {
    const { result } = renderHook(() => useScreenShare());
    act(() => {
      void result.current.start();
    });
    await refuse(0, new Error("No display"));
    expect(result.current.status).toBe("failed");
    expect(result.current.stream).toBe(null);
  });

  it("says unavailable where there is no getDisplayMedia, such as on a phone", async () => {
    stubDevices({});
    const { result } = renderHook(() => useScreenShare());
    await act(async () => {
      expect(await result.current.start()).toBe(null);
    });
    expect(result.current.status).toBe("unavailable");
    expect(ask).not.toHaveBeenCalled();
  });

  it("says so before anybody has pressed, and not on a server", () => {
    stubDevices(undefined);
    expect(renderToString(<Share />)).toContain(">idle none<");
    expect(renderHook(() => useScreenShare()).result.current.status).toBe("unavailable");
  });

  it("stops the tracks of a stream that comes after the component is gone", async () => {
    const { result, unmount } = renderHook(() => useScreenShare());
    act(() => {
      void result.current.start();
    });
    const screen = new FakeStream(["video", "audio"]);
    unmount();
    await answer(0, screen);
    expect(stops(screen)).toEqual([1, 1]);
  });

  it("opens no dialog any more once the component is gone", async () => {
    const { result, unmount } = renderHook(() => useScreenShare(), { wrapper: StrictMode });
    const { start } = result.current;
    unmount();
    expect(await start()).toBe(null);
    expect(ask).not.toHaveBeenCalled();
  });

  it("opens one dialog for two starts, and gives the stream that is there", async () => {
    const { result } = renderHook(() => useScreenShare());
    const screen = new FakeStream(["video"]);
    let first: Promise<MediaStream | null> | undefined;
    let second: Promise<MediaStream | null> | undefined;
    act(() => {
      first = result.current.start();
      second = result.current.start();
    });
    expect(ask).toHaveBeenCalledTimes(1);
    await answer(0, screen);
    expect(await first).toBe(asStream(screen));
    expect(await second).toBe(asStream(screen));
    await act(async () => {
      expect(await result.current.start()).toBe(asStream(screen));
    });
    expect(ask).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("sharing");
  });

  it("stops the stream of a dialog that stop() left open, and stays idle", async () => {
    const { result } = renderHook(() => useScreenShare());
    let answerToFirst: Promise<MediaStream | null> | undefined;
    act(() => {
      answerToFirst = result.current.start();
    });
    expect(result.current.status).toBe("asking");
    act(() => result.current.stop());
    expect(result.current.status).toBe("idle");
    const screen = new FakeStream(["video", "audio"]);
    await answer(0, screen);
    expect(await answerToFirst).toBe(null);
    expect(stops(screen)).toEqual([1, 1]);
    expect(result.current.status).toBe("idle");
    expect(result.current.stream).toBe(null);
  });

  it("lets an answer to an old question stand for nothing", async () => {
    const { result } = renderHook(() => useScreenShare());
    act(() => {
      void result.current.start();
    });
    act(() => result.current.stop());
    act(() => {
      void result.current.start();
    });
    expect(ask).toHaveBeenCalledTimes(2);
    const old = new FakeStream(["video"]);
    await answer(0, old);
    // The second dialog is still open, so the sharing is still being asked for.
    expect(result.current.status).toBe("asking");
    expect(stops(old)).toEqual([1]);
    const fresh = new FakeStream(["video"]);
    await answer(1, fresh);
    expect(result.current.status).toBe("sharing");
    expect(result.current.stream).toBe(asStream(fresh));
  });

  it("keeps the same functions and the same sharing in StrictMode", async () => {
    const { result, rerender } = renderHook(() => useScreenShare(), {
      wrapper: StrictMode,
    });
    const before = { start: result.current.start, stop: result.current.stop };
    rerender();
    expect(result.current.start).toBe(before.start);
    expect(result.current.stop).toBe(before.stop);
    const screen = new FakeStream(["video"]);
    act(() => {
      void result.current.start();
    });
    await answer(0, screen);
    expect(result.current.status).toBe("sharing");
    act(() => result.current.stop());
    expect(stops(screen)).toEqual([1]);
    expect(result.current.status).toBe("idle");
  });

  it("leaves nothing listening after the component goes", async () => {
    const onEnd = vi.fn();
    const { result, unmount } = renderHook(() => useScreenShare({ onEnd }));
    const screen = new FakeStream(["video"]);
    act(() => {
      void result.current.start();
    });
    await answer(0, screen);
    unmount();
    act(() => {
      screen.getVideoTracks()[0]?.dispatchEvent(new Event("ended"));
    });
    expect(onEnd).not.toHaveBeenCalled();
    expect(stops(screen)).toEqual([1]);
  });

  it("says where the sharing stands in a status region of its own", async () => {
    const { unmount } = render(<Share />);
    expect(document.querySelector("output")?.textContent).toBe("idle none");
    act(() => {
      void api.start();
    });
    expect(document.querySelector("output")?.textContent).toBe("asking none");
    await answer(0, new FakeStream(["video"]));
    expect(document.querySelector("output")?.textContent).toBe("sharing stream");
    unmount();
  });
});

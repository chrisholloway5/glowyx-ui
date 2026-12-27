import { act, cleanup, renderHook } from "@testing-library/react";
import * as React from "react";
import { type ComponentType, type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useVideoStills } from "./use-video-stills.js";

/** React 18 has none. */
const Activity = (
  React as { Activity?: ComponentType<{ mode: "visible" | "hidden"; children: ReactNode }> }
).Activity;

const videos: HTMLVideoElement[] = [];
const canvases: HTMLCanvasElement[] = [];
/** How large each was when its picture was asked for. */
const sizes: string[] = [];
/** Every `currentTime` the hook sets, in order. */
const seeks: number[] = [];
/** Every video the hook lets go of at the end. */
const released: HTMLVideoElement[] = [];
/** Every address the browser was given, and every one it was given back. */
const made: string[] = [];
const given: string[] = [];

/** The nth thing the hook made, or a fault of the test. */
function at<T>(list: T[], index = 0): T {
  const item = list[index];
  if (!item) throw new Error("The hook made nothing where this test expected one.");
  return item;
}

/** What each picture does: a file, no file, a refusal, or one held for `letGo`. */
type Answer = "picture" | "nothing" | "refused" | "held";
let plan: Answer[] = [];
let calls = 0;
const waiting: (() => void)[] = [];

function letGo() {
  for (const give of waiting.splice(0)) give();
}

const saved: [Record<string, unknown>, string, PropertyDescriptor | undefined][] = [];

function stub(target: object, name: string, descriptor: PropertyDescriptor) {
  saved.push([
    target as Record<string, unknown>,
    name,
    Object.getOwnPropertyDescriptor(target, name),
  ]);
  Object.defineProperty(target, name, descriptor);
}

interface Film {
  duration?: number;
  /** What the film says its length is once the browser has seeked past its end. */
  measured?: number;
  /** The seek with this number never answers: a film that hangs. */
  silent?: number;
  width?: number;
  height?: number;
  /** The browser can't play it at all. */
  broken?: boolean;
}

/** jsdom plays nothing: the film is a set of numbers and the events a test fires. */
function stubFilm(film: Film = {}) {
  const { duration = 10, measured, silent, width = 320, height = 180, broken = false } = film;
  let length = measured === undefined ? duration : Infinity;
  let time = 0;
  stub(HTMLVideoElement.prototype, "duration", { configurable: true, get: () => length });
  stub(HTMLVideoElement.prototype, "videoWidth", {
    configurable: true,
    get: () => (broken ? 0 : width),
  });
  stub(HTMLVideoElement.prototype, "videoHeight", {
    configurable: true,
    get: () => (broken ? 0 : height),
  });
  stub(HTMLVideoElement.prototype, "error", {
    configurable: true,
    get: () =>
      broken ? { code: 4, codeName: "SRC_NOT_SUPPORTED", message: "", msrp: null } : null,
  });
  stub(HTMLVideoElement.prototype, "load", {
    configurable: true,
    value: function (this: HTMLVideoElement) {
      released.push(this);
    },
  });
  stub(HTMLVideoElement.prototype, "currentTime", {
    configurable: true,
    get: () => time,
    set(this: HTMLVideoElement, value: number) {
      time = value;
      seeks.push(value);
      if (broken) return;
      if (measured !== undefined && value > 1e15) {
        length = measured;
        queueMicrotask(() => this.dispatchEvent(new Event("durationchange")));
        return;
      }
      if (silent === seeks.length - 1) return;
      // A browser answers a seek a moment later, not inside the setting.
      queueMicrotask(() => {
        this.dispatchEvent(new Event("seeked"));
      });
    },
  });
}

function stubCanvas(answers: Answer[] = []) {
  plan = answers;
  calls = 0;
  stub(HTMLCanvasElement.prototype, "getContext", {
    configurable: true,
    value: () => ({ drawImage: () => {} }),
  });
  stub(HTMLCanvasElement.prototype, "toBlob", {
    configurable: true,
    value: function (
      this: HTMLCanvasElement,
      ...[callback]: Parameters<HTMLCanvasElement["toBlob"]>
    ) {
      sizes.push(`${this.width}x${this.height}`);
      const answer = plan[calls++] ?? "picture";
      if (answer === "refused") {
        throw new DOMException("The canvas is not clean.", "SecurityError");
      }
      const give = () =>
        callback?.(answer === "nothing" ? null : new Blob(["a picture"], { type: "image/jpeg" }));
      if (answer === "held") waiting.push(give);
      else queueMicrotask(give);
    },
  });
}

function stubUrls() {
  let next = 0;
  stub(URL, "createObjectURL", {
    configurable: true,
    writable: true,
    value: () => {
      const url = `blob:still-${++next}`;
      made.push(url);
      return url;
    },
  });
  stub(URL, "revokeObjectURL", {
    configurable: true,
    writable: true,
    value: (url: string) => {
      given.push(url);
    },
  });
}

function Film({ source }: { source: string | undefined }) {
  const { stills, status, duration } = useVideoStills(source);
  return <p>{`${status} ${stills.length} ${duration}`}</p>;
}

beforeEach(() => {
  videos.length = 0;
  canvases.length = 0;
  sizes.length = 0;
  seeks.length = 0;
  released.length = 0;
  made.length = 0;
  given.length = 0;
  waiting.length = 0;
  plan = [];
  calls = 0;
  const real = document.createElement.bind(document);
  vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
    const element = real(tag);
    if (element instanceof HTMLVideoElement) videos.push(element);
    if (element instanceof HTMLCanvasElement) canvases.push(element);
    return element;
  }) as typeof document.createElement);
  stubUrls();
});

afterEach(() => {
  // Before the stand-ins go.
  cleanup();
  for (const [target, name, before] of saved.reverse()) {
    if (before) Object.defineProperty(target, name, before);
    else delete target[name];
  }
  saved.length = 0;
  vi.restoreAllMocks();
});

describe("useVideoStills", () => {
  it("gives its first value on a server, and nothing in the console", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(renderToString(<Film source="/a.mp4" />)).toContain("loading 0 null");
    expect(renderToString(<Film source={undefined} />)).toContain("idle 0 null");
    expect(error).not.toHaveBeenCalled();
  });

  it("takes a picture from the middle of each of eight equal parts, one after the other", async () => {
    stubFilm({ duration: 8 });
    stubCanvas();
    const { result } = renderHook(() => useVideoStills("/a.mp4"));
    expect(result.current.status).toBe("loading");
    expect(result.current.stills).toEqual([]);
    expect(result.current.duration).toBeNull();

    const video = at(videos);
    expect(video.muted).toBe(true);
    expect(video.playsInline).toBe(true);
    expect(video.preload).toBe("auto");
    expect(video.crossOrigin).toBe("anonymous");
    expect(video.getAttribute("src")).toBe("/a.mp4");

    await act(async () => {
      video.dispatchEvent(new Event("loadedmetadata"));
    });

    expect(result.current.status).toBe("done");
    expect(result.current.duration).toBe(8);
    expect(seeks).toEqual([0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5]);
    expect(result.current.stills.map((still) => still.time)).toEqual(seeks);
    expect(result.current.stills.map((still) => still.url)).toEqual(made);
    expect(sizes).toEqual(Array(8).fill("160x90"));
  });

  it("takes the times of its own and holds each inside the film", async () => {
    stubFilm({ duration: 4 });
    stubCanvas();
    const { result, rerender } = renderHook(
      ({ times }: { times: number[] }) => useVideoStills("/a.mp4", { times }),
      { initialProps: { times: [1, -2, 3.9, 99] } },
    );
    await act(async () => {
      at(videos).dispatchEvent(new Event("loadedmetadata"));
    });
    expect(result.current.stills.map((still) => still.time)).toEqual([1, 0, 3.9, 3.95]);

    // A new array with the same numbers is the same answer, and does not begin anew.
    rerender({ times: [1, -2, 3.9, 99] });
    expect(result.current.status).toBe("done");
    expect(result.current.stills).toHaveLength(4);
  });

  it("finds the length of a recording that says it has none", async () => {
    stubFilm({ measured: 10 });
    stubCanvas();
    const { result } = renderHook(() => useVideoStills("/a.mp4", { count: 2 }));
    await act(async () => {
      at(videos).dispatchEvent(new Event("loadedmetadata"));
    });
    // Past the end first, so that the browser tells its length, and back to the start.
    expect(at(seeks)).toBe(Number.MAX_SAFE_INTEGER);
    expect(result.current.duration).toBe(10);
    expect(result.current.stills.map((still) => still.time)).toEqual([2.5, 7.5]);
    expect(result.current.status).toBe("done");
  });

  it("says error for a film the browser can't play", async () => {
    stubFilm({ broken: true });
    stubCanvas();
    const { result } = renderHook(() => useVideoStills("/a.mp4"));
    await act(async () => {
      at(videos).dispatchEvent(new Event("error"));
    });
    expect(result.current.status).toBe("error");
    expect(result.current.stills).toEqual([]);
    expect(canvases).toHaveLength(0);
  });

  it("says error for a film it may draw but not read, and keeps the pictures it has", async () => {
    stubFilm({ duration: 8 });
    stubCanvas(["picture", "picture", "refused"]);
    const { result } = renderHook(() => useVideoStills("/a.mp4", { count: 4 }));
    await act(async () => {
      at(videos).dispatchEvent(new Event("loadedmetadata"));
    });
    expect(result.current.status).toBe("error");
    expect(result.current.stills.map((still) => still.time)).toEqual([1, 3]);
  });

  it("says error for a film that hangs on a seek", async () => {
    vi.useFakeTimers();
    stubFilm({ duration: 8, silent: 2 });
    stubCanvas();
    const { result } = renderHook(() => useVideoStills("/a.mp4", { count: 4 }));
    await act(async () => {
      at(videos).dispatchEvent(new Event("loadedmetadata"));
    });
    expect(result.current.stills).toHaveLength(2);
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect(result.current.status).toBe("error");
    expect(result.current.stills).toHaveLength(2);
    vi.useRealTimers();
  });

  it("waits for a long film as long as something of it comes", async () => {
    vi.useFakeTimers();
    stubFilm({ duration: 8 });
    stubCanvas();
    const { result } = renderHook(() => useVideoStills("/a.mp4", { count: 1 }));
    for (let i = 0; i < 4; i++) {
      await act(async () => vi.advanceTimersByTime(20_000));
      at(videos).dispatchEvent(new Event("progress"));
    }
    expect(result.current.status).toBe("loading");
    await act(async () => vi.advanceTimersByTime(30_000));
    expect(result.current.status).toBe("error");
    vi.useRealTimers();
  });

  it("gives no film up in a tab that nobody sees, where the browser loads nothing", async () => {
    vi.useFakeTimers();
    let isHidden = true;
    stub(document, "hidden", { configurable: true, get: () => isHidden });
    stubFilm({ duration: 8 });
    stubCanvas();
    const { result } = renderHook(() => useVideoStills("/a.mp4", { count: 1 }));
    await act(async () => vi.advanceTimersByTime(80_000));
    expect(result.current.status).toBe("loading");
    // From here on it has its whole time again.
    isHidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
    await act(async () => vi.advanceTimersByTime(29_000));
    expect(result.current.status).toBe("loading");
    await act(async () => at(videos).dispatchEvent(new Event("loadedmetadata")));
    expect(result.current.status).toBe("done");
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });

  it("gives up a broadcast, which has no end to come to", async () => {
    vi.useFakeTimers();
    stubFilm({ duration: Number.POSITIVE_INFINITY });
    stubCanvas();
    const { result } = renderHook(() => useVideoStills("/live"));
    await act(async () => at(videos).dispatchEvent(new Event("loadedmetadata")));
    for (let i = 0; i < 3; i++) {
      await act(async () => vi.advanceTimersByTime(10_000));
      at(videos).dispatchEvent(new Event("progress"));
    }
    await act(async () => {});
    expect(result.current.status).toBe("error");
    vi.useRealTimers();
  });

  it("gives the memory of each picture back, of which an iPhone has little", async () => {
    stubFilm({ duration: 8 });
    stubCanvas();
    renderHook(() => useVideoStills("/a.mp4", { count: 3 }));
    await act(async () => at(videos).dispatchEvent(new Event("loadedmetadata")));
    expect(canvases.map(({ width, height }) => width * height)).toEqual([0, 0, 0]);
    expect(sizes).toEqual(["160x90", "160x90", "160x90"]);
  });

  it("says error when the browser has no memory to draw in, and hands out no black picture", async () => {
    stubFilm({ duration: 8 });
    stubCanvas();
    stub(HTMLCanvasElement.prototype, "getContext", { configurable: true, value: () => null });
    const { result } = renderHook(() => useVideoStills("/a.mp4"));
    await act(async () => at(videos).dispatchEvent(new Event("loadedmetadata")));
    expect(result.current).toMatchObject({ status: "error", stills: [] });
  });

  it("begins anew with another source and takes no late picture of the old one", async () => {
    stubFilm({ duration: 8 });
    stubCanvas(["held"]);
    const { result, rerender } = renderHook(
      ({ source }: { source: string }) => useVideoStills(source),
      { initialProps: { source: "/a.mp4" } },
    );
    const first = at(videos);
    await act(async () => {
      first.dispatchEvent(new Event("loadedmetadata"));
    });
    expect(result.current.stills).toEqual([]);

    rerender({ source: "/b.mp4" });
    expect(result.current.stills).toEqual([]);
    expect(result.current.status).toBe("loading");
    expect(result.current.duration).toBeNull();

    // The picture of the old film comes late, and changes nothing.
    await act(async () => {
      letGo();
    });
    expect(result.current.stills).toEqual([]);

    const second = at(videos, 1);
    expect(second).not.toBe(first);
    await act(async () => {
      second.dispatchEvent(new Event("loadedmetadata"));
    });
    expect(result.current.stills).toHaveLength(8);
    expect(result.current.status).toBe("done");
  });

  it("begins anew when the count changes", async () => {
    stubFilm({ duration: 8 });
    stubCanvas();
    const { result, rerender } = renderHook(
      ({ count }: { count: number }) => useVideoStills("/a.mp4", { count }),
      { initialProps: { count: 4 } },
    );
    await act(async () => {
      at(videos).dispatchEvent(new Event("loadedmetadata"));
    });
    expect(result.current.stills).toHaveLength(4);
    rerender({ count: 2 });
    expect(result.current.stills).toEqual([]);
    expect(result.current.status).toBe("loading");
    await act(async () => {
      at(videos, 1).dispatchEvent(new Event("loadedmetadata"));
    });
    expect(result.current.stills.map((still) => still.time)).toEqual([2, 6]);
  });

  it("gives every address back when it goes", async () => {
    stubFilm({ duration: 8 });
    stubCanvas();
    const { result, unmount } = renderHook(() => useVideoStills("/a.mp4"));
    const video = at(videos);
    await act(async () => {
      video.dispatchEvent(new Event("loadedmetadata"));
    });
    const urls = result.current.stills.map((still) => still.url);
    expect(urls).toHaveLength(8);
    unmount();
    expect(given).toEqual(urls);
    expect(video.getAttribute("src")).toBeNull();
    expect(released).toContain(video);
  });

  it("gives back the address of a file too", async () => {
    stubFilm({ duration: 8 });
    stubCanvas();
    const file = new Blob(["a film"], { type: "video/mp4" });
    const { unmount } = renderHook(() => useVideoStills(file));
    const video = at(videos);
    expect(video.getAttribute("src")).toBe(at(made));
    expect(video.hasAttribute("crossorigin")).toBe(false);
    await act(async () => {
      video.dispatchEvent(new Event("loadedmetadata"));
    });
    unmount();
    expect(given).toContain(at(made));
  });

  it("works when React runs its effects twice", async () => {
    stubFilm({ duration: 8 });
    stubCanvas();
    const { result } = renderHook(() => useVideoStills("/a.mp4"), { wrapper: StrictMode });
    expect(videos).toHaveLength(2);
    await act(async () => {
      at(videos, 1).dispatchEvent(new Event("loadedmetadata"));
    });
    expect(result.current.stills).toHaveLength(8);
    expect(result.current.status).toBe("done");
  });

  it.skipIf(!Activity)("begins anew when React has hidden the component for a while", async () => {
    if (!Activity) return;
    stubFilm({ duration: 8 });
    stubCanvas();
    let isHidden = false;
    // As React hides a component: its effects end, and its state stays.
    const { result, rerender } = renderHook(() => useVideoStills("/a.mp4", { count: 2 }), {
      wrapper: ({ children }) => (
        <Activity mode={isHidden ? "hidden" : "visible"}>{children}</Activity>
      ),
    });
    await act(async () => {
      at(videos).dispatchEvent(new Event("loadedmetadata"));
    });
    const before = result.current.stills.map((still) => still.url);
    isHidden = true;
    rerender();
    expect(given).toEqual(before);
    isHidden = false;
    rerender();
    expect(result.current).toEqual({ stills: [], status: "loading", duration: null });
    await act(async () => {
      at(videos, 1).dispatchEvent(new Event("loadedmetadata"));
    });
    expect(result.current.stills).toHaveLength(2);
    expect(result.current.status).toBe("done");
  });

  it("doesn't take the end of an older jump for its own", async () => {
    stubFilm({ duration: 8 });
    stubCanvas();
    let isSeeking = true;
    stub(HTMLVideoElement.prototype, "seeking", { configurable: true, get: () => isSeeking });
    const { result } = renderHook(() => useVideoStills("/a.mp4", { times: [3] }));
    await act(async () => {
      at(videos).dispatchEvent(new Event("loadedmetadata"));
    });
    expect(canvases).toHaveLength(0);
    isSeeking = false;
    await act(async () => {
      at(videos).dispatchEvent(new Event("seeked"));
    });
    expect(result.current.stills).toHaveLength(1);
  });

  it("takes none for an empty list of times", async () => {
    stubFilm({ duration: 8 });
    stubCanvas();
    const { result } = renderHook(() => useVideoStills("/a.mp4", { times: [] }));
    await act(async () => {
      at(videos).dispatchEvent(new Event("loadedmetadata"));
    });
    expect(result.current).toEqual({ stills: [], status: "done", duration: 8 });
  });
});

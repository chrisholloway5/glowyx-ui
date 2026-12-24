import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UseSoundOptions } from "./use-sound.js";

let useSound: typeof import("./use-sound.js").useSound;
let sources: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[];
let gains: { value: number; setTargetAtTime: ReturnType<typeof vi.fn> }[];
let duration: number;
let state: string;
const fetchFile = vi.fn();
const activation = { hasBeenActive: false };

class TestContext {
  currentTime = 0;
  destination = {};
  get state() {
    return state;
  }
  resume = vi.fn(async () => {});
  createBufferSource() {
    const source = { start: vi.fn(), stop: vi.fn(), connect: (next: object) => next };
    sources.push(source);
    return source;
  }
  createGain() {
    const gain = { value: 1, setTargetAtTime: vi.fn() };
    gains.push(gain);
    return { gain, connect: (next: object) => next, disconnect() {} };
  }
}

class TestOfflineContext {
  async decodeAudioData(data: ArrayBuffer) {
    if (data.byteLength === 0) throw new Error("not a sound");
    return { duration };
  }
}

function Quiet() {
  useSound("/chime.mp3");
  return <p>Quiet</p>;
}

const file = (bytes = 8) => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(bytes) });

beforeEach(async () => {
  vi.useFakeTimers();
  // It keeps one context and its files for the page, so each test begins with a new page.
  vi.resetModules();
  ({ useSound } = await import("./use-sound.js"));
  sources = [];
  gains = [];
  duration = 0.4;
  state = "running";
  activation.hasBeenActive = true;
  fetchFile.mockReset().mockImplementation(async () => file());
  vi.stubGlobal("AudioContext", TestContext);
  vi.stubGlobal("OfflineAudioContext", TestOfflineContext);
  vi.stubGlobal("fetch", fetchFile);
  Object.defineProperty(navigator, "userActivation", { value: activation, configurable: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, "userActivation");
});

const sound = (src: string | string[] = "/chime.mp3", options?: UseSoundOptions) =>
  renderHook((props: UseSoundOptions | undefined) => useSound(src, props), {
    initialProps: options,
  });
const idle = () => act(() => vi.advanceTimersByTimeAsync(2500));

describe("useSound", () => {
  it("gives false before the first press, and saves nothing up", async () => {
    activation.hasBeenActive = false;
    const { result } = sound();
    expect(await result.current.play()).toBe(false);
    activation.hasBeenActive = true;
    await idle();
    expect(sources).toHaveLength(0);
    expect(await result.current.play()).toBe(true);
    expect(sources[0]?.start).toHaveBeenCalledTimes(1);
    expect(gains[0]?.value).toBe(0.5);
  });

  it("gives false where the browser keeps the page silent all the same", async () => {
    state = "suspended";
    const { result } = sound();
    await idle();
    const heard = result.current.play();
    await idle();
    expect(await heard).toBe(false);
    expect(sources).toHaveLength(0);
  });

  it("loads a file once for many hooks, before it is needed", async () => {
    const { result } = sound();
    sound();
    expect(fetchFile).not.toHaveBeenCalled();
    await idle();
    await result.current.play();
    expect(fetchFile).toHaveBeenCalledExactlyOnceWith("/chime.mp3");
  });

  it("makes one sound of a burst, also from several components", async () => {
    const one = sound().result;
    const other = sound().result;
    await idle();
    const heard = await Promise.all([one, one, other].map(({ current }) => current.play()));
    expect(heard).toEqual([true, false, false]);
    vi.advanceTimersByTime(150);
    expect(await other.current.play()).toBe(true);
  });

  it("cuts the first off, unless they may overlap", async () => {
    const { result, rerender } = sound("/chime.mp3", { gap: 0 });
    await result.current.play();
    await result.current.play();
    expect(sources[0]?.stop).toHaveBeenCalled();
    rerender({ gap: 0, overlap: true });
    await result.current.play();
    expect(sources[1]?.stop).not.toHaveBeenCalled();
  });

  it("loads nothing while it is off, and stops what sounds when it is turned off", async () => {
    const { result, rerender } = sound("/chime.mp3", { enabled: false });
    await idle();
    expect(fetchFile).not.toHaveBeenCalled();
    expect(await result.current.play()).toBe(false);
    rerender({});
    expect(await result.current.play()).toBe(true);
    rerender({ enabled: false });
    expect(sources[0]?.stop).toHaveBeenCalled();
  });

  it("drops a sound that is stopped on its way, or comes too late", async () => {
    const { result } = sound();
    const stopped = result.current.play();
    result.current.stop();
    expect(await stopped).toBe(false);
    fetchFile.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(file()), 3000)),
    );
    const { result: slow } = sound("/slow.mp3");
    const late = slow.current.play();
    await act(() => vi.advanceTimersByTimeAsync(3500));
    expect(await late).toBe(false);
    expect(sources).toHaveLength(0);
    // It is there for the next time.
    expect(await slow.current.play()).toBe(true);
  });

  it("takes the first form that can be read", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchFile.mockImplementation(async (address) => file(address === "/a.ogg" ? 0 : 8));
    const { result } = sound(["/a.ogg", "/a.mp3"]);
    expect(await result.current.play()).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("gives false for a file that can't be read, says why once, and tries again", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchFile.mockRejectedValueOnce(new Error("Failed to fetch"));
    const { result } = sound();
    expect(await result.current.play()).toBe(false);
    expect(warn.mock.calls[0]?.[0]).toContain("/chime.mp3");
    expect(await result.current.play()).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("lets a short sound end when its component goes, and cuts a long one", async () => {
    const short = sound();
    await short.result.current.play();
    short.unmount();
    expect(sources[0]?.stop).not.toHaveBeenCalled();
    duration = 5;
    const long = sound("/long.mp3");
    await long.result.current.play();
    long.unmount();
    expect(sources[1]?.stop).toHaveBeenCalled();
  });

  it("follows the volume, and keeps its functions", async () => {
    const { result, rerender } = sound();
    const first = result.current;
    await first.play();
    rerender({ volume: 0.2 });
    expect(gains[0]?.value).toBe(0.2);
    expect(result.current).toBe(first);
    vi.advanceTimersByTime(200);
    rerender({ volume: 0 });
    expect(await first.play()).toBe(false);
  });

  it("works in StrictMode, and on a server", async () => {
    const { result } = renderHook(() => useSound("/chime.mp3"), { wrapper: StrictMode });
    expect(await result.current.play()).toBe(true);
    expect(renderToString(<Quiet />)).toContain("Quiet");
  });
});

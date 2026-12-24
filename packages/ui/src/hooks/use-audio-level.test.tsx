import { act, fireEvent, render, renderHook } from "@testing-library/react";
import { type RefObject, StrictMode, useEffect, useLayoutEffect, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AudioLevel, UseAudioLevelOptions } from "./use-audio-level.js";

/** What the sound is: the size of every sample, and of every frequency in decibels. */
let sound = { sample: 0, power: Number.NEGATIVE_INFINITY };
/** Whether a new context runs at once, as after a press. */
let allowed = true;
/** How many samples a second the device gives. */
let rate = 48_000;

class FakeNode {
  outputs = new Set<unknown>();
  constructor(readonly context: FakeContext) {}
  connect(to: unknown) {
    this.outputs.add(to);
  }
  disconnect(to?: unknown) {
    if (to) this.outputs.delete(to);
    else this.outputs.clear();
  }
}

class FakeAnalyser extends FakeNode {
  fftSize = 2048;
  get frequencyBinCount() {
    return this.fftSize / 2;
  }
  getFloatTimeDomainData = (into: Float32Array) => into.fill(sound.sample);
  getFloatFrequencyData = (into: Float32Array) => into.fill(sound.power);
}

const connected = new WeakSet<HTMLMediaElement>();
let contexts: FakeContext[] = [];
let sources: FakeNode[] = [];

class FakeContext {
  state = allowed ? "running" : "suspended";
  sampleRate = rate;
  destination = {};
  onstatechange: (() => void) | null = null;
  constructor() {
    contexts.push(this);
  }
  resume = async () => {
    if (!allowed || this.state === "running") return;
    this.state = "running";
    this.onstatechange?.();
  };
  close = async () => {
    this.state = "closed";
  };
  createAnalyser = () => new FakeAnalyser(this);
  createMediaStreamSource(stream: FakeStream) {
    if (stream.getAudioTracks().length === 0) throw new Error("InvalidStateError");
    return this.source();
  }
  createMediaElementSource(player: HTMLMediaElement) {
    if (connected.has(player)) throw new Error("InvalidStateError");
    connected.add(player);
    return this.source();
  }
  private source() {
    const node = new FakeNode(this);
    sources.push(node);
    return node;
  }
}

class FakeTrack extends EventTarget {
  readyState = "live";
  stop = vi.fn();
  end() {
    this.readyState = "ended";
    this.dispatchEvent(new Event("ended"));
  }
}

class FakeStream extends EventTarget {
  constructor(readonly tracks: FakeTrack[] = [new FakeTrack()]) {
    super();
  }
  getTracks = () => this.tracks;
  getAudioTracks = () => this.tracks;
}

const asSource = (stream: FakeStream) => stream as unknown as MediaStream;

function player({
  src = "/voice.mp3",
  paused = false,
  crossOrigin = null as string | null,
  srcObject = null as object | null,
} = {}) {
  const element = document.createElement("audio");
  let stopped = paused;
  let currentSrc = src && new URL(src, location.href).href;
  Object.defineProperties(element, {
    paused: { get: () => stopped },
    currentSrc: { get: () => currentSrc },
    crossOrigin: { value: crossOrigin },
    srcObject: { value: srcObject },
  });
  return {
    ref: { current: element } as RefObject<HTMLMediaElement | null>,
    element,
    choose(next: string) {
      currentSrc = next;
    },
    play() {
      stopped = false;
      fireEvent(element, new Event("playing"));
    },
    pause() {
      stopped = true;
      fireEvent(element, new Event("pause"));
    },
  };
}

type Source = MediaStream | RefObject<HTMLMediaElement | null> | null;

let useAudioLevel: typeof import("./use-audio-level.js").useAudioLevel;

function setup(source: Source, options: UseAudioLevelOptions = {}) {
  let renders = 0;
  const hook = renderHook(
    (props: { source: Source; options: UseAudioLevelOptions }) => {
      renders++;
      return useAudioLevel(props.source, props.options);
    },
    { initialProps: { source, options } },
  );
  return { ...hook, renders: () => renders };
}

interface MeterProps {
  source: Source;
  listener: (level: number) => void;
}

function Meter({ source, listener }: MeterProps) {
  const level = useAudioLevel(source);
  useEffect(() => level.subscribe(listener), [level, listener]);
  return null;
}

/** Its player gets into the ref with a later render, as one that is shown on a press does. */
function Late({ element, listener }: { element?: HTMLMediaElement; listener: () => void }) {
  const ref = useRef<HTMLMediaElement | null>(null);
  useLayoutEffect(() => {
    ref.current = element ?? null;
  });
  return <Meter source={ref} listener={listener} />;
}

function Probe() {
  const level = useAudioLevel(null, { bands: 2 });
  return <i>{[level.get(), ...level.bands()].join()}</i>;
}

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

/** The level when it has had time to follow. */
function settled(level: AudioLevel): number {
  level.get();
  wait(3000);
  return level.get();
}

beforeEach(async () => {
  vi.useFakeTimers();
  sound = { sample: 0.1, power: -40 };
  allowed = true;
  rate = 48_000;
  contexts = [];
  sources = [];
  vi.stubGlobal("AudioContext", FakeContext);
  vi.stubGlobal("MediaStream", FakeStream);
  // The page has one context for everybody. Each test is a page of its own.
  vi.resetModules();
  ({ useAudioLevel } = await import("./use-audio-level.js"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "userActivation");
});

describe("useAudioLevel", () => {
  it("is 0 without a source, and makes nothing", () => {
    const { result } = setup(null, { bands: 3 });
    expect(settled(result.current)).toBe(0);
    expect(result.current.bands()).toEqual([0, 0, 0]);
    expect(setup({ current: null }).result.current.get()).toBe(0);
    expect(contexts).toEqual([]);
  });

  it("measures from silence to as loud as it gets, in decibels", () => {
    const { result } = setup(asSource(new FakeStream()));
    // A tenth is -20 dB, three quarters of the way from -50 to -10.
    expect(settled(result.current)).toBeCloseTo(0.75);
    expect(result.current.bands()).toEqual([result.current.get()]);
    sound.sample = 0.9;
    expect(settled(result.current)).toBe(1);
    sound.sample = 0.001;
    expect(settled(result.current)).toBe(0);
  });

  it("rises quickly and falls slowly", () => {
    sound.sample = 0;
    const { result } = setup(asSource(new FakeStream()));
    settled(result.current);
    sound.sample = 0.9;
    wait(60);
    const risen = result.current.get();
    expect(risen).toBeGreaterThan(0.8);
    sound.sample = 0;
    wait(60);
    expect(result.current.get()).toBeGreaterThan(risen * 0.7);
  });

  it("gives as many bands as asked for, also when that changes", () => {
    const { result, rerender } = setup(asSource(new FakeStream()), { bands: 5 });
    settled(result.current);
    const five = result.current.bands();
    expect(five).toHaveLength(5);
    for (const band of five) {
      expect(band).toBeGreaterThan(0);
      expect(band).toBeLessThanOrEqual(1);
    }
    for (const [bands, length] of [
      [2, 2],
      [0, 1],
      [Number.NaN, 1],
      [1000, 128],
    ] as const) {
      rerender({ source: asSource(new FakeStream()), options: { bands } });
      expect(result.current.bands()).toHaveLength(length);
    }
  });

  it.each([8000, 44_100, 48_000, 192_000])("tells low from high at %i samples a second", (each) => {
    rate = each;
    const { result } = setup(asSource(new FakeStream()), { bands: 8 });
    const [analyser] = [...(sources[0]?.outputs ?? [])] as FakeAnalyser[];
    if (!analyser) throw new Error("Nothing is measured");
    // A tone of 150 Hz.
    analyser.getFloatFrequencyData = (into) => {
      into.fill(Number.NEGATIVE_INFINITY);
      into[Math.round((150 * analyser.fftSize) / each)] = -30;
      return into;
    };
    settled(result.current);
    expect(result.current.bands().map((band) => band > 0.5)).toEqual([
      false,
      true,
      ...Array(6).fill(false),
    ]);
  });

  it("calls on every frame, and renders nothing", () => {
    const { result, renders } = setup(asSource(new FakeStream()), { bands: 2 });
    const before = renders();
    const listener = vi.fn();
    const end = result.current.subscribe(listener);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenLastCalledWith(0, [0, 0]);
    wait(160);
    expect(listener.mock.calls.length).toBeGreaterThan(8);
    expect(listener.mock.lastCall?.[0]).toBeGreaterThan(0.6);
    expect(listener.mock.lastCall?.[1]).toHaveLength(2);
    expect(renders()).toBe(before);
    end();
    listener.mockClear();
    wait(160);
    expect(listener).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("comes down to 0 when the source goes, says so, and rests", () => {
    const { result, rerender } = setup(asSource(new FakeStream()));
    const first = result.current;
    const listener = vi.fn();
    result.current.subscribe(listener);
    wait(500);
    rerender({ source: null, options: {} });
    expect(result.current).toBe(first);
    wait(3000);
    expect(listener).toHaveBeenLastCalledWith(0, [0]);
    expect(vi.getTimerCount()).toBe(0);
    rerender({ source: asSource(new FakeStream()), options: {} });
    wait(500);
    expect(listener.mock.lastCall?.[0]).toBeGreaterThan(0.6);
  });

  it("takes the graph apart when it goes, and leaves the microphone on", () => {
    const stream = new FakeStream();
    const one = setup(asSource(stream));
    const two = setup(asSource(stream));
    expect(contexts).toHaveLength(1);
    one.unmount();
    expect(contexts[0]?.state).toBe("running");
    expect(settled(two.result.current)).toBeGreaterThan(0.6);
    two.unmount();
    expect(contexts[0]?.state).toBe("closed");
    expect(sources.every((node) => node.outputs.size === 0)).toBe(true);
    expect(stream.tracks[0]?.stop).not.toHaveBeenCalled();
  });

  it("measures nothing while it isn't active", () => {
    const source = asSource(new FakeStream());
    const { result, rerender } = setup(source, { active: false });
    expect(settled(result.current)).toBe(0);
    expect(contexts).toEqual([]);
    rerender({ source, options: { active: true } });
    expect(settled(result.current)).toBeGreaterThan(0.6);
    rerender({ source, options: { active: false } });
    expect(settled(result.current)).toBe(0);
    expect(contexts[0]?.state).toBe("closed");
  });

  it("notices a track that ends and one that comes", () => {
    const stream = new FakeStream();
    const { result } = setup(asSource(stream));
    expect(settled(result.current)).toBeGreaterThan(0.6);
    stream.tracks[0]?.end();
    expect(settled(result.current)).toBe(0);
    stream.tracks.push(new FakeTrack());
    stream.dispatchEvent(new Event("addtrack"));
    expect(settled(result.current)).toBeGreaterThan(0.6);
    expect(setup(asSource(new FakeStream([]))).result.current.get()).toBe(0);
  });

  it("works in StrictMode", () => {
    const heard = vi.fn();
    const source = asSource(new FakeStream());
    const { unmount } = render(<Meter source={source} listener={heard} />, { wrapper: StrictMode });
    wait(500);
    expect(heard.mock.lastCall?.[0]).toBeGreaterThan(0.6);
    unmount();
    expect(contexts.every(({ state }) => state === "closed")).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("waits for a press before it starts the sound", async () => {
    allowed = false;
    const activation = { hasBeenActive: false };
    Object.defineProperty(navigator, "userActivation", { value: activation, configurable: true });
    const { result, unmount } = setup(asSource(new FakeStream()));
    expect(settled(result.current)).toBe(0);
    // Chrome complains in the console about one that is made too early.
    expect(contexts).toEqual([]);
    activation.hasBeenActive = true;
    allowed = true;
    fireEvent.pointerUp(document.body);
    expect(settled(result.current)).toBeGreaterThan(0.6);
    unmount();
    fireEvent.pointerUp(document.body);
    expect(contexts).toHaveLength(1);
  });

  it("wakes a context that the browser put to sleep", async () => {
    allowed = false;
    const { result } = setup(asSource(new FakeStream()));
    expect(settled(result.current)).toBe(0);
    allowed = true;
    fireEvent.keyDown(document.body, { key: "a" });
    await act(async () => {});
    expect(settled(result.current)).toBeGreaterThan(0.6);
  });

  it("is 0 where there is no Web Audio, and on a server", () => {
    vi.stubGlobal("AudioContext", undefined);
    expect(settled(setup(asSource(new FakeStream())).result.current)).toBe(0);
    expect(renderToString(<Probe />)).toBe("<i>0,0,0</i>");
  });

  describe("with a player", () => {
    it("measures it while it plays", () => {
      const voice = player({ paused: true });
      const { result } = setup(voice.ref);
      expect(settled(result.current)).toBe(0);
      voice.play();
      expect(settled(result.current)).toBeGreaterThan(0.6);
      voice.pause();
      expect(settled(result.current)).toBe(0);
    });

    it("connects it once for all, and it is heard after they have gone", () => {
      const voice = player();
      const one = setup(voice.ref);
      const two = setup(voice.ref);
      expect(settled(one.result.current)).toBeGreaterThan(0.6);
      expect(settled(two.result.current)).toBeGreaterThan(0.6);
      one.unmount();
      two.unmount();
      expect(sources).toHaveLength(1);
      expect(contexts[0]?.state).toBe("running");
      expect([...(sources[0]?.outputs ?? [])]).toEqual([contexts[0]?.destination]);
      expect(settled(setup(voice.ref).result.current)).toBeGreaterThan(0.6);
      expect(sources).toHaveLength(1);
    });

    it("leaves one alone that it would silence: a file from another site", () => {
      const src = "https://cdn.example/voice.mp3";
      expect(settled(setup(player({ src }).ref).result.current)).toBe(0);
      expect(sources).toEqual([]);
      const permitted = player({ src, crossOrigin: "anonymous" });
      expect(settled(setup(permitted.ref).result.current)).toBeGreaterThan(0.6);
    });

    it("waits until it is known where the file comes from", () => {
      // play() in the press that shows the player: the browser reads its address a moment later.
      const voice = player({ src: "" });
      const { result } = setup(voice.ref);
      expect(sources).toEqual([]);
      voice.choose("https://cdn.example/voice.mp3");
      voice.play();
      expect(sources).toEqual([]);
      voice.choose(new URL("/voice.mp3", location.href).href);
      voice.play();
      expect(settled(result.current)).toBeGreaterThan(0.6);
    });

    it("measures one that plays what the page itself puts together, without an address", () => {
      const { ref } = player({ src: "", srcObject: {} });
      expect(settled(setup(ref).result.current)).toBeGreaterThan(0.6);
    });

    it("gives 0 for one that the app has connected itself", () => {
      const voice = player();
      connected.add(voice.element);
      expect(settled(setup(voice.ref).result.current)).toBe(0);
    });

    it("finds one that comes later", () => {
      const { element } = player();
      const heard = vi.fn();
      const { rerender } = render(<Late listener={heard} />);
      wait(500);
      expect(heard).toHaveBeenLastCalledWith(0, [0]);
      rerender(<Late element={element} listener={heard} />);
      wait(500);
      expect(heard.mock.lastCall?.[0]).toBeGreaterThan(0.6);
    });
  });
});

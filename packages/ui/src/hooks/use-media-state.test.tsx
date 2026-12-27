import { act, render, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMediaStore,
  type MediaState,
  type MediaStore,
  useMediaState,
  useMediaTime,
} from "./use-media-state.js";

const ranges = (...list: [number, number][]) =>
  ({
    length: list.length,
    start: (i: number) => list[i]?.[0] ?? 0,
    end: (i: number) => list[i]?.[1] ?? 0,
  }) as TimeRanges;

/** jsdom plays nothing, so each test says what the element reports. */
function media(facts: Partial<Record<keyof HTMLMediaElement, unknown>> = {}): HTMLMediaElement {
  const element = document.createElement("video");
  set(element, {
    paused: true,
    ended: false,
    readyState: 4,
    networkState: 1,
    duration: 60,
    currentTime: 0,
    seekable: ranges([0, 60]),
    buffered: ranges(),
    play: vi.fn(() => {
      set(element, { paused: false });
      return Promise.resolve();
    }),
    pause: vi.fn(() => set(element, { paused: true })),
    load: vi.fn(),
    ...facts,
  });
  return element;
}

function set(element: HTMLMediaElement, facts: Partial<Record<keyof HTMLMediaElement, unknown>>) {
  for (const [name, value] of Object.entries(facts)) {
    Object.defineProperty(element, name, { value, configurable: true, writable: true });
  }
}

function tell(element: HTMLMediaElement, type: string, facts = {}) {
  set(element, facts);
  element.dispatchEvent(new Event(type));
}

function attached(facts?: Parameters<typeof media>[0]) {
  const store = createMediaStore();
  const element = media(facts);
  store.attach(element);
  return { store, element, actions: store.actions };
}

const refusal = (name: string) => () => Promise.reject(new DOMException("No", name));
/** Lets promises settle and timers of no length run. */
const settle = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("createMediaStore", () => {
  it("is paused at 0 without an element, and its actions do nothing", () => {
    const { getState, actions } = createMediaStore();
    expect(getState()).toMatchObject({ paused: true, time: 0, duration: null, error: null });
    for (const act of [actions.play, actions.pause, actions.toggle, actions.retry]) act();
    actions.seek(3);
    actions.setVolume(0.5);
    actions.setRate(2);
    expect(getState().paused).toBe(true);
  });

  it("reads what was there before it came", () => {
    const { store } = attached({ paused: false, currentTime: 12.5, buffered: ranges([0, 20]) });
    expect(store.getState()).toMatchObject({
      paused: false,
      time: 12.5,
      duration: 60,
      seekable: { start: 0, end: 60 },
      buffered: [{ start: 0, end: 20 }],
    });
  });

  it("follows what others do to the element", () => {
    const { store, element } = attached();
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    tell(element, "play", { paused: false });
    tell(element, "volumechange", { volume: 0.4, muted: true });
    tell(element, "ratechange", { playbackRate: 1.5 });
    expect(store.getState()).toMatchObject({ paused: false, volume: 0.4, muted: true, rate: 1.5 });
    expect(listener).toHaveBeenCalledTimes(3);
    tell(element, "progress");
    expect(listener).toHaveBeenCalledTimes(3);
    stop();
    tell(element, "pause", { paused: true });
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it("hears that enough has come to play through", () => {
    const { store, element } = attached({ readyState: 3 });
    tell(element, "canplaythrough", { readyState: 4 });
    expect(store.getState().readyState).toBe(4);
  });

  it("knows a live stream, and a length that isn't known yet", () => {
    const { store, element } = attached({ duration: Number.NaN, seekable: ranges() });
    expect(store.getState()).toMatchObject({ duration: null, live: false, seekable: null });
    tell(element, "durationchange", { duration: Number.POSITIVE_INFINITY });
    expect(store.getState()).toMatchObject({ duration: null, live: true });
  });

  it("doesn't ask where it can go before anything is known: WebKit on Linux would keep a length of 0", () => {
    const { store, element } = attached({ duration: Number.NaN, readyState: 0 });
    const asked = vi.fn(() => ranges([0, 60]));
    Object.defineProperty(element, "seekable", { get: asked, configurable: true });
    tell(element, "loadstart");
    expect(asked).not.toHaveBeenCalled();
    expect(store.getState().seekable).toBeNull();
    tell(element, "loadedmetadata", { duration: 60, readyState: 1 });
    expect(store.getState().seekable).toEqual({ start: 0, end: 60 });
  });

  it("says that the browser refused to start, until it plays", async () => {
    const { store, element, actions } = attached({ play: refusal("NotAllowedError") });
    actions.play();
    await settle();
    expect(store.getState()).toMatchObject({ autoplayBlocked: true, error: null });
    tell(element, "playing", { paused: false });
    expect(store.getState().autoplayBlocked).toBe(false);
  });

  it("says nothing when a pause follows at once", async () => {
    const { store, actions } = attached({ play: refusal("AbortError") });
    actions.play();
    actions.pause();
    await settle();
    expect(store.getState()).toMatchObject({ autoplayBlocked: false, error: null });
  });

  it("waits 300 ms before it says that it waits", () => {
    const { store, element } = attached({ paused: false });
    tell(element, "waiting", { readyState: 2 });
    vi.advanceTimersByTime(299);
    expect(store.getState().waiting).toBe(false);
    vi.advanceTimersByTime(1);
    expect(store.getState().waiting).toBe(true);
    tell(element, "canplay", { readyState: 3 });
    expect(store.getState().waiting).toBe(false);
    // A short gap, and one that ends in a pause.
    tell(element, "waiting", { readyState: 2 });
    vi.advanceTimersByTime(200);
    tell(element, "pause", { paused: true });
    vi.advanceTimersByTime(500);
    expect(store.getState().waiting).toBe(false);
  });

  it("names an error, and one of its sources", async () => {
    const broken = attached();
    tell(broken.element, "error", { error: { code: 3 } });
    expect(broken.store.getState().error).toBe("decode");

    const { store, element } = attached({ networkState: 2 });
    const source = element.appendChild(document.createElement("source"));
    source.dispatchEvent(new Event("error"));
    await settle();
    expect(store.getState().error).toBeNull();
    source.dispatchEvent(new Event("error"));
    set(element, { networkState: 3 });
    await settle();
    expect(store.getState().error).toBe("unsupported");
    tell(element, "loadstart", { networkState: 2 });
    expect(store.getState().error).toBeNull();
  });

  it("keeps a time within what can be reached", () => {
    const { element, actions } = attached({ currentTime: 50 });
    actions.seekBy(30);
    expect(element.currentTime).toBe(60);
    actions.seekBy(-90);
    expect(element.currentTime).toBe(0);
    actions.seek(Number.NaN);
    expect(element.currentTime).toBe(0);
    set(element, { duration: Number.NaN, seekable: ranges() });
    actions.seek(500);
    expect(element.currentTime).toBe(500);
    // jsdom takes any number; a browser throws at one without an end.
    actions.seek(Number.POSITIVE_INFINITY);
    expect(element.currentTime).toBe(500);
  });

  it("is heard again when the volume goes up, and keeps its speed", () => {
    const { store, element, actions } = attached();
    actions.setMuted(true);
    actions.setVolume(0);
    expect(store.getState()).toMatchObject({ muted: true, volume: 0 });
    actions.setVolume(7);
    expect(store.getState()).toMatchObject({ muted: false, volume: 1 });
    actions.setRate(1.5);
    expect(element.defaultPlaybackRate).toBe(1.5);
    Object.defineProperty(element, "playbackRate", {
      get: () => 1.5,
      set: () => {
        throw new DOMException("Too fast", "NotSupportedError");
      },
    });
    actions.setRate(1000);
    expect(store.getState().rate).toBe(1.5);
  });

  it("loads again after an error and goes on where it stopped", () => {
    const { element, actions } = attached({ currentTime: 31 });
    (element.load as ReturnType<typeof vi.fn>).mockImplementation(() =>
      set(element, { currentTime: 0 }),
    );
    actions.retry();
    expect(element.currentTime).toBe(31);
    expect(element.play).toHaveBeenCalled();
  });

  it("lets go of the element without leaving a listener or a timer", async () => {
    const { store, element } = attached({ paused: false, readyState: 1 });
    await settle();
    const remove = vi.spyOn(element, "removeEventListener");
    const add = vi.spyOn(element, "addEventListener");
    store.attach(null);
    const removed = remove.mock.calls.map(([type]) => type);
    expect(vi.getTimerCount()).toBe(0);
    expect(store.getState().paused).toBe(true);
    store.attach(element);
    expect(add.mock.calls.map(([type]) => type)).toEqual(removed);
    store.attach(null);
    tell(element, "volumechange", { volume: 0.1 });
    expect(store.getState().volume).toBe(1);
  });
});

function Show<T>({
  store,
  selector,
  onRender,
}: {
  store: MediaStore;
  selector: (state: MediaState) => T;
  onRender?: () => void;
}) {
  const value = useMediaState(store, selector);
  onRender?.();
  return <output>{JSON.stringify(value)}</output>;
}
function Time({ store, times, every }: { store: MediaStore; times: number[]; every?: number }) {
  times.push(useMediaTime(store, { every }));
  return null;
}

function Player({ give, gone = false }: { give: (store: MediaStore) => void; gone?: boolean }) {
  const [store] = useState(createMediaStore);
  give(store);
  return (
    <>
      {gone || (
        <audio ref={store.attach}>
          <track kind="captions" />
        </audio>
      )}
      <Show store={store} selector={({ muted }) => muted} />
    </>
  );
}

describe("the hooks", () => {
  const shown = () => screen.getByRole("status").textContent;

  it("renders only when what was selected changes", () => {
    const { store, element } = attached();
    const onRender = vi.fn();
    render(<Show store={store} selector={({ paused }) => ({ paused })} onRender={onRender} />);
    expect(onRender).toHaveBeenCalledTimes(1);
    act(() => tell(element, "timeupdate", { currentTime: 1 }));
    expect(onRender).toHaveBeenCalledTimes(1);
    act(() => tell(element, "play", { paused: false }));
    expect(onRender).toHaveBeenCalledTimes(2);
    expect(shown()).toBe('{"paused":false}');
  });

  it("gives the time in whole seconds, or in steps of its own", () => {
    const { store, element } = attached({ currentTime: 3.3 });
    const times: number[] = [];
    const { rerender } = render(<Time store={store} times={times} />);
    act(() => tell(element, "timeupdate", { currentTime: 3.9 }));
    act(() => tell(element, "timeupdate", { currentTime: 4.1 }));
    expect(times).toEqual([3, 4]);
    rerender(<Time store={store} times={times} every={0} />);
    expect(times.at(-1)).toBe(4.1);
    rerender(<Time store={store} times={times} every={2.5} />);
    expect(times.at(-1)).toBe(2.5);
  });

  it("is paused at 0 on a server, whatever the store holds", () => {
    const { store } = attached({ paused: false, currentTime: 9 });
    const html = renderToString(
      <Show store={store} selector={({ paused, time }) => [paused, time]} />,
    );
    expect(html).toContain("[true,0]");
  });

  it("works as a ref, in StrictMode too, and lets go when the element leaves", () => {
    let store: MediaStore | undefined;
    const give = (own: MediaStore) => {
      store = own;
    };
    const { rerender, container } = render(<Player give={give} />, { wrapper: StrictMode });
    const element = container.querySelector("audio") as HTMLAudioElement;
    act(() => store?.actions.setMuted(true));
    expect(shown()).toBe("true");
    rerender(<Player give={give} gone />);
    expect(shown()).toBe("false");
    act(() => tell(element, "volumechange"));
    expect(shown()).toBe("false");
  });
});

describe("the volume", () => {
  it("can't be set where the browser takes it back", async () => {
    vi.resetModules();
    const { createMediaStore } = await import("./use-media-state.js");
    const volume = vi.spyOn(HTMLMediaElement.prototype, "volume", "get").mockReturnValue(1);
    const store = createMediaStore();
    store.attach(media());
    expect(store.getState().canSetVolume).toBe(true);
    await settle();
    expect(store.getState().canSetVolume).toBe(false);
    volume.mockRestore();
  });
});

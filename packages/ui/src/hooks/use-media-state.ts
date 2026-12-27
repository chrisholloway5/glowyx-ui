"use client";

import { useRef, useSyncExternalStore } from "react";

/** A stretch of a recording, in seconds. */
export interface MediaRange {
  start: number;
  end: number;
}

export interface MediaState {
  paused: boolean;
  /** Whether it has played to its end. */
  ended: boolean;
  /** Whether it should play but has had no data for 300 ms. */
  waiting: boolean;
  seeking: boolean;
  /** Where it is, in seconds. Changes about four times a second: `useMediaTime` renders less. */
  time: number;
  /** In seconds. `null` until it is known, and for a live stream. */
  duration: number | null;
  /** Where one can go. `null` until it is known. */
  seekable: MediaRange | null;
  /** What has been loaded. */
  buffered: readonly MediaRange[];
  /** From 0 to 1. */
  volume: number;
  muted: boolean;
  /** `1` is the usual speed. */
  rate: number;
  /** The element's own `readyState`, from 0 (nothing) to 4 (plays through). */
  readyState: number;
  /** Whether it is a stream without an end. */
  live: boolean;
  error: "network" | "decode" | "unsupported" | "aborted" | null;
  /** Whether the browser refused to start it because nobody had pressed anything yet. */
  autoplayBlocked: boolean;
  /** `false` on an iPhone, where only its own buttons change the volume. */
  canSetVolume: boolean;
}

export interface MediaStore {
  /** Give it to the element as its `ref`. `null` lets go of it. */
  attach: (element: HTMLMediaElement | null) => void;
  getState: () => MediaState;
  /** Calls the listener after each change. Returns the function that ends it. */
  subscribe: (listener: () => void) => () => void;
  /** What people do. Without an element they do nothing, and none of them throws. */
  actions: {
    play: () => void;
    pause: () => void;
    /** Plays or pauses. */
    toggle: () => void;
    /** Goes to a time, in seconds, or as near to it as it can. */
    seek: (time: number) => void;
    /** Goes on by so many seconds, or back with a number below 0. */
    seekBy: (seconds: number) => void;
    /** From 0 to 1. Above 0 it can be heard again if it was muted. */
    setVolume: (volume: number) => void;
    setMuted: (muted: boolean) => void;
    /** Also for the next recording in the same element. */
    setRate: (rate: number) => void;
    /** Loads it again after an error, and goes on where it stopped. */
    retry: () => void;
  };
}

/** What a server says, and a store without an element. */
const initial: MediaState = {
  paused: true,
  ended: false,
  waiting: false,
  seeking: false,
  time: 0,
  duration: null,
  seekable: null,
  buffered: [],
  volume: 1,
  muted: false,
  rate: 1,
  readyState: 0,
  live: false,
  error: null,
  autoplayBlocked: false,
  canSetVolume: true,
};

const errors = [null, "aborted", "network", "decode", "unsupported"] as const;

const events =
  "play playing pause ended waiting seeking seeked timeupdate durationchange loadstart loadedmetadata loadeddata canplay canplaythrough progress emptied volumechange ratechange error".split(
    " ",
  );

/** Shorter gaps are common, and a spinner for them would only flicker. */
const WAIT = 300;

/** Equal, or lists or objects that hold the same. */
function same(a: unknown, b: unknown, deep = 2): boolean {
  if (Object.is(a, b)) return true;
  if (!deep || !a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => same(a[key as keyof typeof a], b[key as keyof typeof b], deep - 1))
  );
}

const rangesOf = (ranges: TimeRanges): MediaRange[] =>
  Array.from({ length: ranges.length }, (_, i) => ({ start: ranges.start(i), end: ranges.end(i) }));

let volumeProbe: Promise<boolean> | undefined;

/** An iPhone ignores a new volume. Lately it says yes at first and takes it back a moment later. */
function canSetVolume(): Promise<boolean> {
  volumeProbe ??= new Promise((resolve) => {
    const probe = document.createElement("audio");
    probe.volume = 0.5;
    setTimeout(() => resolve(probe.volume === 0.5));
  });
  return volumeProbe;
}

/**
 * Follows one `<video>` or `<audio>`, for any number of components. The element is the truth: whatever
 * changes it, a headset's button or another script, the state says so. Make it once, with
 * `useState(createMediaStore)` or outside your components.
 */
export function createMediaStore(): MediaStore {
  const listeners = new Set<() => void>();
  let element: HTMLMediaElement | null = null;
  let state = initial;
  let blocked = false;
  let volumeWorks = true;
  /** Whether each `<source>` was tried in vain: the element itself reports no error then. */
  let noSource = false;
  let waiting = false;
  let waitTimer: ReturnType<typeof setTimeout> | undefined;
  let sourceTimer: ReturnType<typeof setTimeout> | undefined;

  function read(media: HTMLMediaElement): MediaState {
    const { paused, ended, readyState, duration } = media;
    // 3: the browser found nothing that it can play.
    const failed = noSource && media.networkState === 3;
    const error = errors[media.error?.code ?? 0] ?? (failed ? "unsupported" : null);
    // Less than 3: there is nothing for the next moment.
    if (paused || ended || error || readyState >= 3) {
      clearTimeout(waitTimer);
      waitTimer = undefined;
      waiting = false;
    } else {
      waitTimer ??= setTimeout(() => {
        waiting = true;
        refresh();
      }, WAIT);
    }
    // Before the length is known there is nowhere to go, and WebKit on Linux, once asked, takes the length for 0.
    const seekable = readyState > 0 ? rangesOf(media.seekable) : [];
    const [first] = seekable;
    const last = seekable[seekable.length - 1];
    return {
      paused,
      ended,
      waiting,
      seeking: media.seeking,
      time: media.currentTime,
      duration: Number.isFinite(duration) ? duration : null,
      seekable: first && last ? { start: first.start, end: last.end } : null,
      buffered: rangesOf(media.buffered),
      volume: media.volume,
      muted: media.muted,
      rate: media.playbackRate,
      readyState,
      live: duration === Number.POSITIVE_INFINITY,
      error,
      autoplayBlocked: blocked,
      canSetVolume: volumeWorks,
    };
  }

  function refresh(): void {
    const next = element ? read(element) : initial;
    const before = state;
    if (same(before, next, 3)) return;
    // Lists that hold the same stay the same, so that who asks for them doesn't render.
    state = {
      ...next,
      seekable: same(before.seekable, next.seekable) ? before.seekable : next.seekable,
      buffered: same(before.buffered, next.buffered) ? before.buffered : next.buffered,
    };
    for (const listener of [...listeners]) listener();
  }

  /** A moment later, as the browser looks at the next `<source>` only after it has told of the last. */
  function checkSources(): void {
    clearTimeout(sourceTimer);
    sourceTimer = setTimeout(() => {
      noSource = element?.networkState === 3 && element.querySelector("source") !== null;
      refresh();
    });
  }

  function onEvent({ type }: Event): void {
    if (type === "playing" || type === "emptied") blocked = false;
    if (type === "loadstart") noSource = false;
    if (type === "error") checkSources();
    refresh();
  }

  function attach(next: HTMLMediaElement | null): void {
    if (next === element) return;
    // Capture: the error of a `<source>` doesn't bubble.
    for (const type of events) element?.removeEventListener(type, onEvent, true);
    clearTimeout(waitTimer);
    clearTimeout(sourceTimer);
    waitTimer = undefined;
    waiting = false;
    blocked = false;
    noSource = false;
    element = next;
    if (next) {
      for (const type of events) next.addEventListener(type, onEvent, true);
      // It may have failed before React came.
      checkSources();
      canSetVolume().then((works) => {
        volumeWorks = works;
        refresh();
      });
    }
    refresh();
  }

  function play(): void {
    const media = element;
    if (!media) return;
    blocked = false;
    // It rejects when nobody has pressed anything yet, when pause() follows at once and when nothing
    // can be played. The second is no fault, and the third is in the element's own error.
    Promise.resolve(media.play()).catch((reason: unknown) => {
      if (media !== element) return;
      blocked = (reason as Error | undefined)?.name === "NotAllowedError";
      checkSources();
      refresh();
    });
    refresh();
  }

  function pause(): void {
    element?.pause();
    refresh();
  }

  function seek(time: number): void {
    if (!element || Number.isNaN(time)) return;
    const { seekable, duration } = element;
    const start = seekable.length ? seekable.start(0) : 0;
    const end = seekable.length ? seekable.end(seekable.length - 1) : duration;
    // Before its length is known the browser keeps the time, and begins there.
    const target = Math.max(start, Math.min(time, Number.isFinite(end) ? end : time));
    // The end of something without a known end: a browser throws at that.
    if (Number.isFinite(target)) element.currentTime = target;
    refresh();
  }

  return {
    attach,
    getState: () => state,
    subscribe(listener) {
      // Its own function each time, so that one listener given twice is called twice, and ends twice.
      const call = () => listener();
      listeners.add(call);
      return () => {
        listeners.delete(call);
      };
    },
    actions: {
      play,
      pause,
      toggle: () => (element?.paused ? play() : pause()),
      seek,
      seekBy: (seconds) => seek((element?.currentTime ?? 0) + seconds),
      setVolume(volume) {
        if (!element || Number.isNaN(volume)) return;
        element.volume = Math.max(0, Math.min(1, volume));
        if (volume > 0) element.muted = false;
        refresh();
      },
      setMuted(muted) {
        if (element) element.muted = muted;
        refresh();
      },
      setRate(rate) {
        try {
          if (element) {
            element.playbackRate = rate;
            // Or the next recording would begin at the old speed.
            element.defaultPlaybackRate = rate;
          }
        } catch {
          // Every browser has a fastest and a slowest speed. It keeps the one it had.
        }
        refresh();
      },
      retry() {
        if (!element) return;
        const { currentTime } = element;
        element.load();
        element.currentTime = currentTime;
        play();
      },
    },
  };
}

/**
 * One thing about a video or a sound: `useMediaState(store, (state) => state.paused)`. The component
 * renders only when the selected value changes. A selector may also return an object or a list of
 * several: then what is in it is compared.
 */
export function useMediaState<T>(store: MediaStore, selector: (state: MediaState) => T): T {
  const last = useRef<{ value: T } | null>(null);
  const select = (state: MediaState): T => {
    const value = selector(state);
    // The same object for the same answer, or React would never come to rest.
    if (!last.current || !same(last.current.value, value, 1)) last.current = { value };
    return last.current.value;
  };
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.getState()),
    () => select(initial),
  );
}

export interface UseMediaTimeOptions {
  /**
   * In steps of how many seconds. Default `1`. With `0` it follows as closely as the browser tells,
   * which is about four times a second.
   */
  every?: number | undefined;
}

/** Where a video or a sound is, in seconds. By default it renders once a second. */
export function useMediaTime(store: MediaStore, { every = 1 }: UseMediaTimeOptions = {}): number {
  return useMediaState(store, ({ time }) =>
    // A little more, as 0.3 / 0.1 is just under 3.
    every > 0 ? Math.floor(time / every + 1e-6) * every : time,
  );
}

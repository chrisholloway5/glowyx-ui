import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type MediaSessionTrack,
  type UseMediaSessionOptions,
  useMediaSession,
} from "./use-media-session.js";

class FakeMetadata {
  constructor(readonly init: MediaMetadataInit) {
    for (const { src } of init.artwork ?? []) new URL(src, "https://example.com");
  }
}

/** The browser's one lock screen, as strict as a real one. */
class FakeSession {
  shown: MediaMetadataInit | null = null;
  /** How often the track was written. */
  writes = 0;
  playbackState = "none";
  place: MediaPositionState | undefined;
  handlers = new Map<string, MediaSessionActionHandler>();
  unknown = new Set<string>();

  private now: FakeMetadata | null = null;
  get metadata() {
    return this.now;
  }
  set metadata(value: FakeMetadata | null) {
    this.writes++;
    this.now = value;
    this.shown = value?.init ?? null;
  }
  setPositionState(state?: MediaPositionState) {
    const { duration = 0, position = 0, playbackRate = 1 } = state ?? {};
    if (!(duration >= 0) || !(position >= 0 && position <= duration) || !playbackRate)
      throw new TypeError("Not a place");
    this.place = state;
  }
  setActionHandler(action: string, handler: MediaSessionActionHandler | null) {
    if (this.unknown.has(action)) throw new TypeError(`Unknown: ${action}`);
    if (handler) this.handlers.set(action, handler);
    else this.handlers.delete(action);
  }
  press(action: MediaSessionAction, details: Omit<MediaSessionActionDetails, "action"> = {}) {
    act(() => this.handlers.get(action)?.({ action, ...details }));
  }
}

let session: FakeSession;
const track: MediaSessionTrack = {
  title: "Night Bus",
  artist: "Osei & Daughters",
  artwork: [{ src: "/cover.png", sizes: "512x512" }],
};

const play = (options: Partial<UseMediaSessionOptions> = {}, wrapper?: typeof StrictMode) =>
  renderHook(
    (props: Partial<UseMediaSessionOptions>) => useMediaSession({ track, playing: true, ...props }),
    { initialProps: options, ...(wrapper && { wrapper }) },
  );

function Player() {
  useMediaSession({ track, playing: true });
  return <p>Player</p>;
}

beforeEach(() => {
  session = new FakeSession();
  Object.defineProperty(navigator, "mediaSession", { value: session, configurable: true });
  vi.stubGlobal("MediaMetadata", FakeMetadata);
});
afterEach(() => vi.unstubAllGlobals());

describe("useMediaSession", () => {
  it("shows the track, and whether it plays", () => {
    const { rerender } = play();
    expect(session.shown).toEqual(track);
    expect(session.playbackState).toBe("playing");
    rerender({ playing: false });
    expect(session.playbackState).toBe("paused");
    rerender({ track: null });
    expect(session.shown).toBeNull();
    expect(session.playbackState).toBe("none");
  });

  it("writes nothing again for a track that says the same", () => {
    const { rerender } = play();
    rerender({ track: { ...track, album: undefined } });
    expect(session.writes).toBe(1);
    rerender({ track: { ...track, title: "Low Tide" } });
    expect(session.writes).toBe(2);
  });

  it("has a button for each function that is there, and calls the newest", () => {
    const onPlay = vi.fn();
    const { rerender } = play({ onPlay: () => {}, onNext: () => {} });
    expect([...session.handlers.keys()]).toEqual(["play", "nexttrack"]);
    rerender({ onPlay });
    expect([...session.handlers.keys()]).toEqual(["play"]);
    session.press("play");
    expect(onPlay).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["pause", "onPause"],
    ["stop", "onStop"],
    ["nexttrack", "onNext"],
    ["previoustrack", "onPrevious"],
  ] as const)("calls the function of the button %s", (action, name) => {
    const press = vi.fn();
    play({ [name]: press });
    session.press(action);
    expect(press).toHaveBeenCalledTimes(1);
  });

  it("goes on where the browser doesn't know a button", () => {
    session.unknown.add("stop");
    play({ onStop: () => {}, onNext: () => {} });
    expect([...session.handlers.keys()]).toEqual(["nexttrack"]);
  });

  it("goes to a place, and stays between the beginning and the end", () => {
    const onSeek = vi.fn();
    const { rerender } = play({ onSeek, position: 4, duration: 30 });
    const seconds = () => onSeek.mock.lastCall?.[0];
    session.press("seekto", { seekTime: 12 });
    expect(seconds()).toBe(12);
    session.press("seekbackward");
    expect(seconds()).toBe(0);
    session.press("seekforward");
    expect(seconds()).toBe(14);
    rerender({ onSeek, position: 28, duration: 30 });
    session.press("seekforward", { seekOffset: 5 });
    expect(seconds()).toBe(30);
    session.press("seekbackward", { seekOffset: 5 });
    expect(seconds()).toBe(23);
  });

  it("writes only places that the browser takes", () => {
    const { rerender } = play({ position: 5, duration: 60, rate: 2 });
    expect(session.place).toEqual({ position: 5, duration: 60, playbackRate: 2 });
    rerender({ position: 70, duration: 60, rate: 0 });
    expect(session.place).toEqual({ position: 60, duration: 60, playbackRate: 1 });
    rerender({ position: Number.NaN, duration: 60 });
    expect(session.place).toEqual({ position: 0, duration: 60, playbackRate: 1 });
    // A stream has no end, and a file that is still loading gives NaN.
    rerender({ position: 5, duration: Number.POSITIVE_INFINITY });
    expect(session.place).toBeUndefined();
    rerender({ position: 5, duration: Number.NaN });
    expect(session.place).toBeUndefined();
    rerender({ position: 5, duration: 60, track: null });
    expect(session.place).toBeUndefined();
  });

  it("belongs to the one that began to play last", () => {
    const first = play({ playing: false, onPlay: () => {} });
    const second = play({ track: { title: "Low Tide" }, playing: false, onPause: () => {} });
    expect(session.shown?.title).toBe("Low Tide");
    first.rerender({ playing: true, onPlay: () => {} });
    expect(session.shown?.title).toBe("Night Bus");
    expect([...session.handlers.keys()]).toEqual(["play"]);
    // One that comes and is silent takes nothing away.
    const third = play({ track: { title: "Paper Forest" }, playing: false });
    expect(session.shown?.title).toBe("Night Bus");
    first.unmount();
    expect(session.shown?.title).toBe("Paper Forest");
    third.unmount();
    expect(session.shown?.title).toBe("Low Tide");
    second.unmount();
    expect(session.shown).toBeNull();
  });

  it("leaves it to something else on the page that has taken it, until it plays again", () => {
    const { rerender, unmount } = play({ position: 1, duration: 9 });
    rerender({ playing: false, position: 1, duration: 9 });
    const theirs = new FakeMetadata({ title: "Theirs" });
    session.metadata = theirs;
    session.playbackState = "playing";
    rerender({ playing: false, position: 2, duration: 9 });
    expect(session.playbackState).toBe("playing");
    expect(session.place?.position).toBe(1);
    rerender({ playing: true, position: 2, duration: 9 });
    expect(session.shown).toEqual(track);
    expect(session.place?.position).toBe(2);
    session.metadata = theirs;
    unmount();
    expect(session.metadata).toBe(theirs);
  });

  it("shows the rest when the browser can't read the address of a picture", () => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    play({ track: { title: "Low Tide", artwork: [{ src: "https://[" }] } });
    expect(session.shown).toEqual({ title: "Low Tide", artwork: [] });
    expect(report).toHaveBeenCalledTimes(1);
  });

  it("does without the place in a browser that shows none", () => {
    Object.assign(session, { setPositionState: undefined });
    play({ position: 1, duration: 9 });
    expect(session.shown).toEqual(track);
  });

  it("belongs to the last player, and goes back to the one before it", () => {
    const first = play({ onNext: () => {} });
    const second = play({ track: { title: "Low Tide" }, onPause: () => {} });
    expect(session.shown?.title).toBe("Low Tide");
    expect([...session.handlers.keys()]).toEqual(["pause"]);
    first.rerender({ track: { title: "Paper Forest" }, onNext: () => {} });
    expect(session.shown?.title).toBe("Low Tide");
    second.unmount();
    expect(session.shown?.title).toBe("Paper Forest");
    expect([...session.handlers.keys()]).toEqual(["nexttrack"]);
  });

  it("leaves the lock screen alone when a player goes that hasn't got it", () => {
    const first = play();
    play({ track: { title: "Low Tide" } });
    first.unmount();
    expect(session.shown?.title).toBe("Low Tide");
  });

  it("clears everything after the last player, also in StrictMode", () => {
    const { unmount } = play({ onPlay: () => {}, position: 1, duration: 2 }, StrictMode);
    expect(session.shown).toEqual(track);
    unmount();
    expect(session.shown).toBeNull();
    expect(session.playbackState).toBe("none");
    expect(session.place).toBeUndefined();
    expect(session.handlers.size).toBe(0);
  });

  it("comes and goes with enabled", () => {
    const { rerender } = play({ enabled: false });
    expect(session.writes).toBe(0);
    rerender({ enabled: true });
    expect(session.shown).toEqual(track);
    rerender({ enabled: false });
    expect(session.shown).toBeNull();
  });

  it("does nothing on a server, nor in a browser without a lock screen", () => {
    Reflect.deleteProperty(navigator, "mediaSession");
    play().unmount();
    expect(renderToString(<Player />)).toBe("<p>Player</p>");
  });
});

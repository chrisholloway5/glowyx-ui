import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMediaStore } from "../../hooks/use-media-state.js";
import { AudioPlayer, type AudioPlayerProps } from "./audio-player.js";

const ranges = (...list: [number, number][]) =>
  ({
    length: list.length,
    start: (i: number) => list[i]?.[0] ?? 0,
    end: (i: number) => list[i]?.[1] ?? 0,
  }) as TimeRanges;

type Facts = Partial<Record<keyof HTMLMediaElement, unknown>>;

/** jsdom plays nothing, so each test says what the element reports. */
function tell(element: HTMLMediaElement, facts: Facts, type = "timeupdate") {
  for (const [name, value] of Object.entries(facts)) {
    Object.defineProperty(element, name, { value, configurable: true, writable: true });
  }
  act(() => {
    element.dispatchEvent(new Event(type));
  });
}

const media = (at = 0) => document.querySelectorAll("audio")[at] as HTMLMediaElement;
const ready = (facts: Facts = {}, at = 0) =>
  tell(media(at), { duration: 240, readyState: 4, seekable: ranges([0, 240]), ...facts });
const root = () => document.querySelector("[data-slot=media-player]") as HTMLElement;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const play = vi.fn();

beforeEach(() => {
  const { prototype } = HTMLMediaElement;
  vi.spyOn(prototype, "play").mockImplementation(async function (this: HTMLMediaElement) {
    play(this);
    tell(this, { paused: false, ended: false }, "play");
  });
  vi.spyOn(prototype, "pause").mockImplementation(function (this: HTMLMediaElement) {
    tell(this, { paused: true }, "pause");
  });
  vi.spyOn(prototype, "load").mockImplementation(() => {});
});
afterEach(() => {
  play.mockReset();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const Song = (props: Partial<AudioPlayerProps>) => (
  <AudioPlayer label="Morning Walk" src="/walk.mp3" locale="en-US" {...props} />
);

describe("AudioPlayer", () => {
  it("asks for nothing before play when its length is given, and shows it", () => {
    const { rerender } = render(<Song duration={245} />);
    expect(media()).toHaveAttribute("preload", "none");
    expect(root()).toHaveTextContent("0:00 / 4:05");
    rerender(<Song />);
    expect(media()).toHaveAttribute("preload", "metadata");
    rerender(<Song duration={245} preload="auto" />);
    expect(media()).toHaveAttribute("preload", "auto");
  });

  it("has the title in the name of its button, through all that it does", () => {
    render(<Song />);
    ready();
    fireEvent.click(button("Play, Morning Walk"));
    fireEvent.click(button("Pause, Morning Walk"));
    tell(media(), { ended: true, currentTime: 240 }, "ended");
    expect(button("Play again, Morning Walk")).toBeInTheDocument();
  });

  it("is a group, and a region only as a bar", () => {
    const { rerender } = render(<Song />);
    expect(screen.getByRole("group", { name: "Morning Walk" })).toBe(root());
    rerender(<Song layout="bar" />);
    expect(screen.getByRole("region", { name: "Morning Walk" })).toBe(root());
  });

  it("starting one pauses the others of its group, and only them", () => {
    render(
      <>
        <Song label="One" />
        <Song label="Two" />
        <Song label="Other" group="effects" />
      </>,
    );
    for (const at of [0, 1, 2]) ready({}, at);
    fireEvent.click(button("Play, One"));
    fireEvent.click(button("Play, Other"));
    fireEvent.click(button("Play, Two"));
    expect([0, 1, 2].map((at) => media(at).paused)).toEqual([true, false, false]);
  });

  it("finds the end of a recording that says it has none, and nobody sees the way", () => {
    const store = createMediaStore();
    render(<Song store={store} />);
    tell(media(), { duration: Infinity, readyState: 1, seekable: ranges([0, Infinity]) });
    tell(media(), {}, "loadedmetadata");
    expect(media().currentTime).toBeGreaterThan(1e9);
    expect(root()).not.toHaveTextContent("Live");
    tell(media(), { duration: 12, currentTime: 12, seekable: ranges([0, 12]) }, "durationchange");
    expect(root()).not.toHaveTextContent("0:12 / 0:12");
    tell(media(), {}, "seeked");
    tell(media(), {}, "timeupdate");
    expect(media().currentTime).toBe(0);
    expect(root()).toHaveTextContent("0:00 / 0:12");
  });

  it("looks for the end once, and plays on if it was asked to play meanwhile", () => {
    render(<Song />);
    tell(media(), { paused: false, readyState: 1, currentTime: 3 }, "play");
    tell(
      media(),
      { duration: Infinity, readyState: 1, seekable: ranges([0, Infinity]) },
      "loadedmetadata",
    );
    tell(media(), { currentTime: 900 }, "seeked");
    expect(media().currentTime).toBe(3);
    expect(play).toHaveBeenCalledTimes(1);
    // It never said how long it is, so it is taken at its word.
    tell(media(), {}, "durationchange");
    expect(media().currentTime).toBe(3);
    expect(root()).toHaveTextContent("Live");
  });

  it("takes the length that is given, and leaves a real stream alone", () => {
    const { unmount } = render(<Song duration={12} />);
    ready({ duration: Infinity, seekable: ranges([0, Infinity]), currentTime: 0 });
    tell(media(), {}, "loadedmetadata");
    expect(root()).toHaveTextContent("0:00 / 0:12");
    expect(media().currentTime).toBe(0);
    unmount();
    render(<Song />);
    ready({ duration: Infinity, seekable: ranges(), currentTime: 0 });
    tell(media(), {}, "loadedmetadata");
    expect(media().currentTime).toBe(0);
    expect(root()).toHaveTextContent("Live");
  });

  it("says why it doesn't play in the room of the seek bar, and its button tries again", () => {
    render(<Song />);
    ready({ currentTime: 30 });
    const start = button("Play, Morning Walk");
    start.focus();
    tell(media(), { error: { code: 2 } }, "error");
    expect(screen.getByRole("alert")).toHaveTextContent("The connection was lost.");
    expect(screen.queryByRole("slider")).toBeNull();
    expect(root()).toHaveTextContent("Morning Walk");
    // The same button: the focus is still there.
    expect(button("Try again, Morning Walk")).toHaveFocus();
    tell(media(), { error: null }, "loadstart");
    fireEvent.click(button("Play, Morning Walk"));
    expect(screen.getByRole("slider", { name: "Seek" })).toBeInTheDocument();
  });

  it("tries again at the same second", () => {
    render(<Song />);
    ready({ currentTime: 30 });
    tell(media(), { error: { code: 2 } }, "error");
    fireEvent.click(button("Try again, Morning Walk"));
    expect(media().currentTime).toBe(30);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("finds the end of a recording that was loaded before React came, and again after a retry", () => {
    const infinite = { duration: Infinity, readyState: 4, seekable: ranges([0, Infinity]) };
    vi.spyOn(HTMLMediaElement.prototype, "duration", "get").mockReturnValue(Infinity);
    vi.spyOn(HTMLMediaElement.prototype, "readyState", "get").mockReturnValue(4);
    vi.spyOn(HTMLMediaElement.prototype, "seekable", "get").mockReturnValue(infinite.seekable);
    render(<Song />, { reactStrictMode: true });
    expect(media().currentTime).toBeGreaterThan(1e9);
    expect(root()).not.toHaveTextContent("Live");
    tell(media(), { duration: 12, currentTime: 12, seekable: ranges([0, 12]) }, "seeked");
    expect(media().currentTime).toBe(0);
    expect(root()).toHaveTextContent("0:00 / 0:12");
    // Loaded anew, it doesn't know its length any more.
    tell(media(), { duration: Number.NaN, readyState: 0 }, "emptied");
    tell(media(), infinite, "loadedmetadata");
    expect(media().currentTime).toBeGreaterThan(1e9);
  });

  it("shows that it waits only after a moment, on the button", () => {
    vi.useFakeTimers();
    render(<Song />);
    fireEvent.click(button("Play, Morning Walk"));
    tell(media(), { readyState: 0 }, "waiting");
    expect(button("Pause, Morning Walk")).not.toHaveAttribute("aria-busy");
    act(() => vi.advanceTimersByTime(350));
    expect(button("Pause, Morning Walk")).toHaveAttribute("aria-busy", "true");
  });

  it.each(["bar", "waveform"] as const)("the %s has the same keys and says the same", (seek) => {
    render(<Song seek={seek} peaks={[0.2, 0.9, 0.4]} />);
    ready({ currentTime: 0 });
    const slider = screen.getByRole("slider", { name: "Seek" });
    act(() => slider.focus());
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(media().currentTime).toBe(5);
    expect(slider).toHaveAttribute("aria-valuetext", "5 seconds of 4 minutes");
    fireEvent.keyDown(slider, { key: "PageUp" });
    expect(media().currentTime).toBe(29);
    fireEvent.keyDown(slider, { key: "End" });
    expect(media().currentTime).toBe(240);
  });

  it("a waveform can be sought before anything is loaded when the length is given", () => {
    render(<Song layout="bubble" duration={9} />);
    expect(screen.getByRole("slider")).toBeEnabled();
    // How long it is, until it plays.
    expect(root()).toHaveTextContent("0:09");
    ready({ duration: 9, seekable: ranges([0, 9]), currentTime: 2, paused: false });
    expect(root()).toHaveTextContent("0:02");
  });

  it("has a button for the speed in a card and a bubble, and elsewhere when asked", () => {
    const { rerender } = render(<Song />);
    expect(screen.queryByRole("button", { name: /Speed/ })).toBeNull();
    rerender(<Song layout="card" />);
    fireEvent.click(button("Speed 1×"));
    expect(media().playbackRate).toBe(1.5);
    expect(button("Speed 1.5×")).toBeInTheDocument();
    rerender(<Song layout="card" speeds={[]} />);
    expect(screen.queryByRole("button", { name: /Speed/ })).toBeNull();
    rerender(<Song speeds={[1, 2]} />);
    expect(screen.getByRole("button", { name: /Speed/ })).toBeInTheDocument();
  });

  it("skips, goes to its neighbours, downloads and takes your own buttons", () => {
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    render(
      <Song skip={15} onPrevious={onPrevious} onNext={onNext} download="walk.mp3">
        <button type="button">Like</button>
      </Song>,
    );
    ready({ currentTime: 60 });
    fireEvent.click(button("Back 15 seconds"));
    expect(media().currentTime).toBe(45);
    fireEvent.click(button("Forward 15 seconds"));
    expect(media().currentTime).toBe(60);
    fireEvent.click(button("Previous"));
    fireEvent.click(button("Next"));
    expect(onPrevious).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
    const link = screen.getByRole("link", { name: "Download" });
    expect(link).toHaveAttribute("href", "/walk.mp3");
    expect(link).toHaveAttribute("download", "walk.mp3");
    expect(button("Like")).toBeInTheDocument();
  });

  it("writes nothing for a skip of 0 seconds", () => {
    const { rerender } = render(<Song />);
    const before = root().textContent;
    rerender(<Song skip={0} />);
    expect(root().textContent).toBe(before);
  });

  it("shows a cover whose colours it may not read", async () => {
    // Its site doesn't let this one read it, so asked for like that it doesn't come at all.
    vi.stubGlobal(
      "Image",
      class {
        decode = () => Promise.reject(new Error("No leave."));
      },
    );
    const picture = () => document.querySelector("[data-slot=image-picture]") as HTMLImageElement;
    render(<Song tint cover={{ src: "https://covers.test/walk.jpg", alt: "" }} />);
    expect(picture()).toHaveAttribute("crossorigin", "anonymous");
    await act(async () => {});
    expect(picture()).not.toHaveAttribute("crossorigin");
    expect(picture()).toHaveAttribute("src", "https://covers.test/walk.jpg");
  });

  it("keeps the whole of a title that is cut, and shows the chapter it is in", () => {
    render(
      <Song
        subtitle="Harbour Radio"
        chapters={[
          { start: 0, text: "Welcome" },
          { start: 90, text: "The nets" },
        ]}
      />,
    );
    ready({ currentTime: 89.9999 });
    expect(screen.getByTitle("Morning Walk")).toHaveTextContent("Morning Walk");
    expect(root()).toHaveTextContent("The nets");
    tell(media(), { currentTime: 12 });
    expect(root()).toHaveTextContent("Welcome");
    expect(root()).toHaveTextContent("Harbour Radio");
  });

  it("plays on with another address, but only if it played", () => {
    const { rerender } = render(<Song />);
    ready();
    rerender(<Song src="/evening.mp3" />);
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(button("Play, Morning Walk"));
    play.mockClear();
    rerender(<Song src="/night.mp3" />);
    expect(play).toHaveBeenCalledTimes(1);
    tell(media(), { ended: true, paused: true }, "ended");
    play.mockClear();
    rerender(<Song src="/dawn.mp3" duration={99} />);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("hands the element, its box and its end to you", () => {
    const element = createRef<HTMLMediaElement>();
    const box = createRef<HTMLDivElement>();
    const onEnded = vi.fn();
    render(
      <AudioPlayer
        label="Morning Walk"
        mediaRef={element}
        ref={box}
        onEnded={onEnded}
        className="mt-4"
      />,
    );
    expect(element.current).toBe(media());
    expect(box.current).toBe(root());
    expect(root()).toHaveClass("mt-4");
    tell(media(), {}, "ended");
    expect(onEnded).toHaveBeenCalledTimes(1);
  });

  it("takes your words", () => {
    render(
      <Song
        skip={15}
        labels={{ play: (label) => `${label} abspielen`, back: (s) => `${s} Sekunden zurück` }}
      />,
    );
    expect(button("Morning Walk abspielen")).toBeInTheDocument();
    expect(button("15 Sekunden zurück")).toBeInTheDocument();
    expect(button("Forward 15 seconds")).toBeInTheDocument();
  });

  it("draws its title on a server", () => {
    const html = renderToString(<Song layout="card" subtitle="Harbour Radio" duration={245} />);
    expect(html).toContain("Morning Walk");
    expect(html).toContain("Harbour Radio");
    expect(html).toContain('preload="none"');
  });
});

describe("the system's media panel", () => {
  class Metadata {
    constructor(readonly init: MediaMetadataInit) {}
  }
  function panel() {
    const handlers = new Map<string, MediaSessionActionHandler | null>();
    const session = {
      metadata: null as Metadata | null,
      setActionHandler: vi.fn((name: string, handler: MediaSessionActionHandler | null) => {
        if (name === "seekto") throw new TypeError("This browser doesn't know it.");
        handlers.set(name, handler);
      }),
      setPositionState: vi.fn(),
    };
    vi.stubGlobal("MediaMetadata", Metadata);
    Object.defineProperty(navigator, "mediaSession", { value: session, configurable: true });
    return { session, handlers };
  }
  afterEach(() => {
    Reflect.deleteProperty(navigator, "mediaSession");
  });

  it("gets the title and the cover at play, and gives them back at the end", () => {
    const { session, handlers } = panel();
    const onNext = vi.fn();
    const { unmount } = render(
      <Song subtitle="Mara" cover={{ src: "/walk.jpg", alt: "" }} onNext={onNext} />,
    );
    ready({ currentTime: 10 });
    expect(session.metadata).toBeNull();
    fireEvent.click(button("Play, Morning Walk"));
    expect(session.metadata?.init).toEqual({
      title: "Morning Walk",
      artist: "Mara",
      artwork: [{ src: "/walk.jpg" }],
    });
    expect(session.setPositionState).toHaveBeenLastCalledWith({
      duration: 240,
      position: 10,
      playbackRate: 1,
    });
    handlers.get("nexttrack")?.({ action: "nexttrack" });
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(handlers.get("previoustrack")).toBeNull();
    act(() => handlers.get("seekforward")?.({ action: "seekforward" }));
    expect(media().currentTime).toBe(20);
    unmount();
    expect(session.metadata).toBeNull();
    expect(handlers.get("nexttrack")).toBeNull();
  });

  it("leaves what somebody else has put there", () => {
    const { session, handlers } = panel();
    const { unmount } = render(<Song />);
    ready();
    fireEvent.click(button("Play, Morning Walk"));
    const theirs = new Metadata({ title: "A call" });
    session.metadata = theirs;
    unmount();
    expect(session.metadata).toBe(theirs);
    expect(handlers.get("seekforward")).not.toBeNull();
  });
});

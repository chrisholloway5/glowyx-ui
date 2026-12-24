import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMediaStore } from "../../hooks/use-media-state.js";
import {
  MediaButton,
  MediaControls,
  MediaElement,
  type MediaElementProps,
  MediaError,
  MediaFullscreen,
  MediaPlay,
  MediaPlayer,
  type MediaPlayerProps,
  MediaSeek,
  MediaSeekBy,
  MediaSpinner,
  MediaTime,
  MediaTitle,
  MediaVolume,
  useMediaPlayer,
} from "./media-player.js";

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

const media = (at = 0) => document.querySelectorAll("video,audio")[at] as HTMLMediaElement;
const ready = (facts: Facts = {}, at = 0) =>
  tell(media(at), { duration: 240, readyState: 4, seekable: ranges([0, 240]), ...facts });
const root = () => document.querySelector("[data-slot=media-player]") as HTMLElement;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const press = (target: Element, key: string, more = {}) =>
  fireEvent.keyDown(target, { key, code: `Key${key.toUpperCase()}`, ...more });

beforeEach(() => {
  vi.useFakeTimers();
  const { prototype } = HTMLMediaElement;
  vi.spyOn(prototype, "play").mockImplementation(async function (this: HTMLMediaElement) {
    tell(this, { paused: false }, "play");
  });
  vi.spyOn(prototype, "pause").mockImplementation(function (this: HTMLMediaElement) {
    tell(this, { paused: true }, "pause");
  });
  vi.spyOn(prototype, "load").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

type Options = Partial<MediaPlayerProps> & { element?: MediaElementProps; parts?: ReactNode };

function Film({ element, parts, ...props }: Options) {
  return (
    <MediaPlayer label="The harbour" {...props}>
      <MediaElement src="/harbour.mp4" {...element} />
      {parts ?? (
        <MediaControls>
          <MediaPlay />
          <MediaSeekBy />
          <MediaSeek />
          <MediaTime />
          <MediaVolume />
        </MediaControls>
      )}
    </MediaPlayer>
  );
}

const Song = (props: Options) => (
  <Film surface="card" {...props} element={{ kind: "audio", ...props.element }} />
);

describe("MediaPlayer", () => {
  it("has the browser's own controls until React is there", () => {
    const film = <Film />;
    const html = renderToString(film);
    expect(html).toMatch(/<video[^>]* controls=""/);
    expect(html).toContain('data-native=""');
    const page = document.body.appendChild(document.createElement("div"));
    page.innerHTML = html;
    let mounted: ReturnType<typeof hydrateRoot> | undefined;
    act(() => {
      mounted = hydrateRoot(page, film);
    });
    expect(media()).not.toHaveAttribute("controls");
    expect(root()).not.toHaveAttribute("data-native");
    act(() => mounted?.unmount());
    page.remove();
  });

  it("is a region for a video and a group for a sound, with its name", () => {
    const { unmount } = render(<Film />);
    expect(screen.getByRole("region", { name: "The harbour" })).toBe(root());
    unmount();
    render(<Song />);
    expect(screen.getByRole("group", { name: "The harbour" })).toBe(root());
  });

  it("plays, pauses and plays again, and its button says which", () => {
    render(<Film />);
    ready();
    fireEvent.click(button("Play"));
    expect(root()).toHaveAttribute("data-playing");
    fireEvent.click(button("Pause"));
    expect(button("Play")).toBeInTheDocument();
    tell(media(), { ended: true, currentTime: 240 }, "ended");
    expect(button("Play again")).toBeInTheDocument();
  });

  it("shows that it is paused when the browser refuses to play", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(
      new DOMException("No", "NotAllowedError"),
    );
    render(<Film />);
    ready();
    await act(async () => fireEvent.click(button("Play")));
    expect(button("Play")).toBeInTheDocument();
  });

  it("plays and pauses by a press on the picture", () => {
    render(<Film />);
    ready();
    fireEvent.click(media());
    expect(button("Pause")).toBeInTheDocument();
  });

  it("says where it is in words, and as a clock", () => {
    const chapters = [
      { start: 0, text: "Dawn" },
      { start: 60, text: "The boats" },
    ];
    render(<Film chapters={chapters} locale="en-US" />);
    expect(screen.getByRole("slider", { name: "Seek" })).toBeDisabled();
    expect(root()).toHaveTextContent("0:00 / -:--");
    ready({ currentTime: 65 });
    expect(screen.getByRole("slider", { name: "Seek" })).toHaveAttribute(
      "aria-valuetext",
      "1 minute 5 seconds of 4 minutes, The boats",
    );
    expect(root()).toHaveTextContent("1:05 / 4:00");
  });

  it("shows a length that is known before the file is", () => {
    render(<Song duration={3700} parts={<MediaTime show="duration" />} />);
    expect(root()).toHaveTextContent("1:01:40");
  });

  it("says Live in place of a length", () => {
    render(
      <Film
        parts={
          <>
            <MediaTime />
            <MediaSeek />
          </>
        }
      />,
    );
    tell(media(), { duration: Number.POSITIVE_INFINITY, readyState: 4 }, "durationchange");
    expect(root()).toHaveTextContent(/^Live$/);
    expect(screen.getByRole("slider")).toBeDisabled();
  });

  it("goes back and forward by the seconds given", () => {
    render(
      <Film
        parts={
          <>
            <MediaSeekBy seconds={-15} />
            <MediaSeekBy seconds={30} />
          </>
        }
      />,
    );
    ready({ currentTime: 60 });
    fireEvent.click(button("Back 15 seconds"));
    expect(media().currentTime).toBe(45);
    fireEvent.click(button("Forward 30 seconds"));
    expect(media().currentTime).toBe(75);
  });

  it("mutes, and is heard again when it was turned down to nothing", () => {
    render(<Film />);
    ready({ volume: 1, muted: false });
    fireEvent.click(button("Mute"));
    expect(media().muted).toBe(true);
    expect(screen.getByRole("slider", { name: "Volume" })).toHaveAttribute("aria-valuenow", "0");
    fireEvent.click(button("Unmute"));
    expect(media().muted).toBe(false);
    tell(media(), { volume: 0 }, "volumechange");
    fireEvent.click(button("Unmute"));
    expect(media().volume).toBe(0.5);
  });

  it("says how much is left in words of its own", () => {
    render(<Film parts={<MediaTime show="remaining" />} locale="en-US" />);
    ready({ currentTime: 175 });
    expect(root()).toHaveTextContent("-1:05");
    expect(document.querySelector("[data-slot=media-time-spoken]")).toHaveTextContent(
      /^1 minute 5 seconds left$/,
    );
  });

  it("speaks of one second", () => {
    render(<Film parts={<MediaSeekBy seconds={-1} />} />);
    expect(button("Back 1 second")).toBeInTheDocument();
  });

  it("draws nothing for a full screen that can't be had", () => {
    render(<Film parts={<MediaFullscreen />} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("the keys", () => {
  it("work while the focus is in the player", () => {
    render(<Film />);
    ready({ currentTime: 60, muted: false });
    press(root(), "k");
    expect(button("Pause")).toBeInTheDocument();
    press(button("Mute"), "j");
    expect(media().currentTime).toBe(50);
    press(root(), "l");
    expect(media().currentTime).toBe(60);
    press(root(), "m");
    expect(media().muted).toBe(true);
    press(root(), "m", { ctrlKey: true });
    expect(media().muted).toBe(true);
    fireEvent.keyDown(root(), { key: " ", code: "Space" });
    expect(button("Play")).toBeInTheDocument();
  });

  it("turn a sound of no volume on, as its button does", () => {
    render(<Film />);
    ready({ volume: 0, muted: false });
    press(button("Unmute"), "m");
    expect(media().muted).toBe(false);
    expect(media().volume).toBe(0.5);
  });

  it("do nothing outside, while somebody types, in a menu, or when they are off", () => {
    const parts = (
      <>
        <MediaPlay />
        <input aria-label="Note" />
        <div role="menu" tabIndex={-1}>
          <button type="button" role="menuitem">
            Medium
          </button>
        </div>
      </>
    );
    const { rerender } = render(<Film parts={parts} />);
    ready({ muted: false });
    press(document.body, "m");
    press(screen.getByRole("textbox"), "m");
    press(screen.getByRole("menuitem"), "m");
    expect(media().muted).toBe(false);
    rerender(<Film parts={parts} shortcuts={false} />);
    press(root(), "m");
    expect(media().muted).toBe(false);
    expect(button("Play")).not.toHaveAttribute("aria-keyshortcuts");
  });

  it("leave Space to the button that has the focus", () => {
    render(<Film />);
    ready({ muted: false });
    fireEvent.keyDown(button("Mute"), { key: " ", code: "Space" });
    expect(button("Play")).toBeInTheDocument();
  });

  it("work in a player that is in a dialog", () => {
    render(
      <div role="dialog" aria-label="Preview">
        <Film />
      </div>,
    );
    ready({ muted: false });
    press(root(), "m");
    expect(media().muted).toBe(true);
  });

  it("switch once however long they are held", () => {
    render(<Film />);
    ready();
    press(root(), "k");
    press(root(), "k", { repeat: true });
    expect(button("Pause")).toBeInTheDocument();
  });
});

describe("several players", () => {
  it("pauses the others of its group only", () => {
    render(
      <>
        <Song label="One" group="songs" />
        <Song label="Two" group="songs" />
        <Song label="Three" />
      </>,
    );
    for (const at of [0, 1, 2]) ready({}, at);
    act(() => void media(0).play());
    act(() => void media(2).play());
    act(() => void media(1).play());
    expect([0, 1, 2].map((at) => media(at).paused)).toEqual([true, false, false]);
  });
});

describe("storageKey", () => {
  const stored = () => JSON.parse(localStorage.getItem("player") ?? "null");

  it("keeps the volume and the speed for the next visit, and leaves a mute alone", () => {
    const { unmount } = render(<Song storageKey="player" />);
    ready();
    tell(media(), { volume: 0.3, playbackRate: 1.5 }, "volumechange");
    act(() => vi.advanceTimersByTime(300));
    expect(JSON.stringify(stored())).toContain("0.3");
    unmount();
    render(<Song storageKey="player" element={{ muted: true }} />);
    act(() => vi.advanceTimersByTime(300));
    expect(media().volume).toBe(0.3);
    expect(media().playbackRate).toBe(1.5);
    expect(media().muted).toBe(true);
  });

  it("takes up what another name holds, and doesn't write over it", () => {
    for (const [key, volume, playbackRate] of [
      ["player", 0.3, 1],
      ["other", 0.8, 2],
    ] as const) {
      const { unmount } = render(<Song storageKey={key} />);
      tell(media(), { volume, playbackRate }, "volumechange");
      act(() => vi.advanceTimersByTime(300));
      unmount();
    }
    const { rerender } = render(<Song storageKey="player" />);
    expect(media().volume).toBe(0.3);
    rerender(<Song storageKey="other" />);
    act(() => vi.advanceTimersByTime(300));
    expect(media().volume).toBe(0.8);
    expect(media().playbackRate).toBe(2);
    expect(localStorage.getItem("other")).toContain("0.8");
  });

  it("raises nothing when storage is blocked or holds something else", () => {
    localStorage.setItem("player", '{"volume":7}');
    const { unmount } = render(<Song storageKey="player" />);
    expect(media().volume).toBe(1);
    unmount();
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("No", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("No", "SecurityError");
    });
    render(<Song storageKey="other" />);
    tell(media(), { volume: 0.3 }, "volumechange");
    act(() => vi.advanceTimersByTime(300));
    expect(get).toHaveBeenCalled();
  });
});

describe("the bar", () => {
  const bar = () => document.querySelector("[data-slot=media-controls]") as HTMLElement;
  const rest = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000));

  it("hides over a video that plays, and comes back for a movement or the focus", () => {
    render(<Film />);
    ready();
    rest(5);
    expect(bar()).not.toHaveAttribute("data-hidden");
    act(() => void media().play());
    rest(2);
    expect(bar()).not.toHaveAttribute("data-hidden");
    rest(2);
    expect(bar()).toHaveAttribute("data-hidden");
    expect(root()).toHaveAttribute("data-controls", "hidden");
    fireEvent.pointerMove(root());
    expect(bar()).not.toHaveAttribute("data-hidden");
    rest(4);
    act(() => button("Mute").focus());
    expect(bar()).not.toHaveAttribute("data-hidden");
    act(() => media().pause());
    rest(10);
    expect(bar()).not.toHaveAttribute("data-hidden");
  });

  it("stays on a card, and when it is told to", () => {
    const { unmount } = render(<Song />);
    act(() => void media().play());
    rest(5);
    expect(bar()).not.toHaveAttribute("data-hidden");
    unmount();
    render(<Film parts={<MediaControls autoHide={false} />} />);
    act(() => void media().play());
    rest(5);
    expect(bar()).not.toHaveAttribute("data-hidden");
  });
});

describe("what goes wrong", () => {
  it("tells the reason, and tries again without losing the focus", () => {
    const onError = vi.fn();
    render(<Film onError={onError} parts={<MediaError />} />);
    expect(screen.queryByRole("alert")).toBeNull();
    tell(media(), { error: { code: 2 } }, "error");
    expect(screen.getByRole("alert")).toHaveTextContent("The connection was lost");
    expect(onError.mock.calls).toEqual([["network"]]);
    fireEvent.click(button("Try again"));
    expect(HTMLMediaElement.prototype.load).toHaveBeenCalled();
    expect(root()).toHaveFocus();
  });

  it("keeps the focus in the player when the bar makes room for the reason", () => {
    render(
      <Film
        parts={
          <>
            <MediaPlay />
            <MediaError />
          </>
        }
      />,
    );
    act(() => button("Play").focus());
    tell(media(), { error: { code: 3 } }, "error");
    expect(root()).toHaveFocus();
  });

  it("turns a spinner only after a while without data", () => {
    render(<Film parts={<MediaSpinner />} />);
    ready({ readyState: 1 });
    act(() => void media().play());
    expect(screen.queryByRole("status")).toBeNull();
    act(() => vi.advanceTimersByTime(400));
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
  });
});

describe("MediaElement", () => {
  it("has sources and tracks, and loads again when the sources change", () => {
    const element = (name: string): MediaElementProps => ({
      src: undefined,
      sources: [{ src: `/${name}.webm`, type: "video/webm" }, { src: `/${name}.mp4` }],
      tracks: [{ src: `/${name}.vtt`, srcLang: "en", label: "English", default: true }],
    });
    const { rerender } = render(<Film element={element("one")} />);
    expect(media().querySelectorAll("source")).toHaveLength(2);
    expect(media().querySelector("track")).toHaveAttribute("kind", "captions");
    expect(media().load).not.toHaveBeenCalled();
    rerender(<Film element={element("one")} />);
    expect(media().load).not.toHaveBeenCalled();
    rerender(<Film element={element("two")} />);
    expect(media().load).toHaveBeenCalledOnce();
  });

  it("gives its element to a ref, and can be drawn by another component", () => {
    const ref = createRef<HTMLVideoElement>();
    render(
      <MediaPlayer label="The harbour">
        <MediaElement ref={ref} render={<video data-stream="" muted />} playsInline={false} />
        <MediaPlay />
      </MediaPlayer>,
    );
    expect(ref.current).toHaveAttribute("data-stream");
    fireEvent.click(button("Play"));
    expect(ref.current?.play).toHaveBeenCalled();
  });
});

function Speed() {
  const { store, labels } = useMediaPlayer();
  return (
    <MediaButton label="Double speed" shortcut="d" onClick={() => store.actions.setRate(2)}>
      {labels.play}
    </MediaButton>
  );
}

describe("parts of your own", () => {
  it("reach the player, in your words, and a store from outside too", () => {
    const store = createMediaStore();
    render(
      <Film
        store={store}
        labels={{ play: "Abspielen" }}
        parts={
          <>
            <MediaPlay />
            <Speed />
            <MediaTitle />
          </>
        }
      />,
    );
    expect(button("Abspielen")).toHaveAttribute("aria-keyshortcuts", "K");
    fireEvent.click(button("Double speed"));
    expect(media().playbackRate).toBe(2);
    expect(store.getState().rate).toBe(2);
    expect(root()).toHaveTextContent("The harbour");
  });

  it("say so when there is no player around them", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<MediaPlay />)).toThrow("must be inside MediaPlayer");
  });
});

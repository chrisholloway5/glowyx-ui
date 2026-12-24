import { DirectionProvider } from "@base-ui/react/direction-provider";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VideoPlayer, type VideoPlayerProps } from "./video-player.js";

const ranges = (...list: [number, number][]) =>
  ({
    length: list.length,
    start: (i: number) => list[i]?.[0] ?? 0,
    end: (i: number) => list[i]?.[1] ?? 0,
  }) as TimeRanges;

type Facts = Partial<Record<keyof HTMLMediaElement, unknown>>;

/** jsdom plays nothing, so each test says what the element reports. */
function tell(facts: Facts, type = "timeupdate", element: HTMLElement = media()) {
  for (const [name, value] of Object.entries(facts)) {
    Object.defineProperty(element, name, { value, configurable: true, writable: true });
  }
  act(() => {
    element.dispatchEvent(new Event(type));
  });
}

const media = () => document.querySelector("video") as HTMLVideoElement;
const ready = (facts: Facts = {}) =>
  tell({ duration: 200, readyState: 4, seekable: ranges([0, 200]), ...facts });
const root = () => document.querySelector("[data-slot=media-player]") as HTMLElement;
const poster = () => document.querySelector("[data-slot=image]");
const sign = () => document.querySelector("[data-slot=video-player-sign]");
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const enter = vi.fn(async () => {});

beforeEach(() => {
  vi.useFakeTimers();
  const { prototype } = HTMLMediaElement;
  vi.spyOn(prototype, "play").mockImplementation(async function (this: HTMLMediaElement) {
    tell({ paused: false, ended: false }, "play", this);
  });
  vi.spyOn(prototype, "pause").mockImplementation(function (this: HTMLMediaElement) {
    tell({ paused: true }, "pause", this);
  });
  vi.spyOn(prototype, "load").mockImplementation(() => {});
  Object.defineProperty(document, "fullscreenEnabled", { value: true, configurable: true });
  Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
    value: enter,
    configurable: true,
  });
});
afterEach(() => {
  enter.mockClear();
  Reflect.deleteProperty(document, "fullscreenEnabled");
  Reflect.deleteProperty(HTMLElement.prototype, "requestFullscreen");
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

const Film = (props: Partial<VideoPlayerProps>) => (
  <VideoPlayer label="The harbour" src="/harbour.mp4" poster="/harbour.jpg" {...props} />
);

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("VideoPlayer", () => {
  it("has its ratio before anything is loaded, on a server too", () => {
    const html = renderToString(<Film ratio={9 / 16} />);
    expect(html).toContain("--glowyx-video-player-ratio:0.5625");
    expect(html).toMatch(/<video[^>]* controls=""/);
    render(<Film />);
    expect(root()).toHaveStyle({ "--glowyx-video-player-ratio": String(16 / 9) });
    expect(screen.getByRole("region", { name: "The harbour" })).toBe(root());
  });

  it("shows the poster and a large sign until it plays, and not again at a pause", () => {
    render(<Film />);
    ready();
    expect(poster()).not.toHaveClass("hidden");
    expect(sign()).toBeInTheDocument();
    // A sign, and no second stop for the keyboard.
    expect(screen.getAllByRole("button", { name: "Play" })).toHaveLength(1);
    fireEvent.click(button("Play"));
    expect(poster()).toHaveClass("hidden");
    expect(sign()).toBeNull();
    fireEvent.click(button("Pause"));
    tell({ currentTime: 0 });
    expect(poster()).toHaveClass("hidden");
  });

  it("shows the poster of the next film", () => {
    const { rerender } = render(<Film />);
    ready();
    fireEvent.click(button("Play"));
    tell({ currentTime: 90 });
    rerender(<Film src="/pier.mp4" poster="/pier.jpg" />);
    tell({ currentTime: 0, readyState: 0, paused: true }, "emptied");
    expect(poster()).not.toHaveClass("hidden");
    expect(sign()).toBeInTheDocument();
  });

  it("begins where it is told, and the poster stays until then", () => {
    render(<Film startAt={42} />);
    expect(media().currentTime).toBe(42);
    ready();
    expect(poster()).not.toHaveClass("hidden");
  });

  it("has the poster from the first moment, also when it begins later", () => {
    const page = document.createElement("div");
    page.innerHTML = renderToString(<Film startAt={42} />);
    expect(page.querySelector("[data-slot=image]")).not.toHaveClass("hidden");
    // The film was loaded before React came.
    vi.spyOn(HTMLMediaElement.prototype, "readyState", "get").mockReturnValue(4);
    render(<Film startAt={42} />);
    tell({}, "seeking");
    expect(poster()).not.toHaveClass("hidden");
    expect(sign()).toBeInTheDocument();
  });

  it("a press plays and pauses, and two go to full screen without a pause between", () => {
    render(<Film />);
    ready();
    // The first one at once.
    fireEvent.click(media(), { detail: 1 });
    expect(root()).toHaveAttribute("data-playing");
    wait(1000);
    fireEvent.click(media(), { detail: 1 });
    expect(root()).toHaveAttribute("data-playing");
    wait(300);
    expect(root()).not.toHaveAttribute("data-playing");
    fireEvent.click(button("Play"));

    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();
    fireEvent.click(media(), { detail: 1 });
    fireEvent.click(media(), { detail: 2 });
    fireEvent.doubleClick(media());
    wait(1000);
    expect(enter).toHaveBeenCalledTimes(1);
    expect(pause).not.toHaveBeenCalled();
    // Slowly: the first has paused it, and the second takes that back.
    fireEvent.click(media(), { detail: 1 });
    wait(300);
    fireEvent.click(media(), { detail: 2 });
    fireEvent.doubleClick(media());
    expect(root()).toHaveAttribute("data-playing");
  });

  /** jsdom has no width, so the picture gets one. */
  function finger(x: number) {
    media().getBoundingClientRect = () => ({ left: 0, width: 300 }) as DOMRect;
    fireEvent.pointerDown(media(), { pointerType: "touch" });
    fireEvent.click(media(), { clientX: x, detail: 1 });
  }

  it("a finger starts it, then calls the bar, and twice at a side goes 10 seconds", () => {
    render(<Film />);
    ready({ currentTime: 0 });
    finger(150);
    expect(root()).toHaveAttribute("data-playing");
    tell({ currentTime: 60 });
    wait(1000);
    finger(150);
    wait(1000);
    expect(root()).toHaveAttribute("data-playing");
    finger(280);
    finger(280);
    expect(media().currentTime).toBe(70);
    finger(10);
    expect(media().currentTime).toBe(70);
    finger(10);
    expect(media().currentTime).toBe(60);
  });

  it("a finger on the large sign at the end plays it again, and at a side still goes back", () => {
    render(<Film />);
    ready({ ended: true, paused: true, currentTime: 200 });
    finger(10);
    finger(10);
    expect(media().currentTime).toBe(190);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    finger(150);
    expect(root()).toHaveAttribute("data-playing");
  });

  it("goes back at the right side in a page from right to left, as the seek bar does", () => {
    render(
      <DirectionProvider direction="rtl">
        <Film />
      </DirectionProvider>,
    );
    ready({ currentTime: 60, paused: false });
    finger(280);
    finger(280);
    expect(media().currentTime).toBe(50);
  });

  it("starts by itself without sound, but not with reduced motion", () => {
    const { unmount } = render(<Film autoPlay />);
    expect(media().muted).toBe(true);
    expect(media()).not.toHaveAttribute("autoplay");
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    unmount();
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      addEventListener() {},
      removeEventListener() {},
    }));
    render(<Film autoPlay />);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    expect(button("Play")).toBeInTheDocument();
  });

  it("is silent only where it starts by itself, and keeps the sound that somebody turned on", () => {
    const { rerender, unmount } = render(<Film autoPlay />);
    ready();
    fireEvent.click(button("Unmute"));
    rerender(<Film src="/pier.mp4" autoPlay />);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
    expect(media().muted).toBe(false);
    unmount();
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      addEventListener() {},
      removeEventListener() {},
    }));
    render(<Film autoPlay />);
    expect(media().muted).toBe(false);
  });

  it("shows play when the browser refuses to start", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(
      new DOMException("No", "NotAllowedError"),
    );
    render(<Film autoPlay />);
    await act(async () => {});
    ready();
    expect(button("Play")).toBeInTheDocument();
    expect(sign()).toBeInTheDocument();
  });

  it("tells of each point once, also after a jump back, and not while it stands still", () => {
    const onProgressPoint = vi.fn();
    const { rerender } = render(<Film onProgressPoint={onProgressPoint} />);
    ready({ currentTime: 0 });
    tell({ currentTime: 120 });
    expect(onProgressPoint).not.toHaveBeenCalled();
    tell({ currentTime: 0 });
    fireEvent.click(button("Play"));
    for (const time of [49, 50, 60, 20, 70, 151, 198]) tell({ currentTime: time });
    expect(onProgressPoint.mock.calls).toEqual([[25], [50], [75], [95]]);
    rerender(<Film src="/pier.mp4" onProgressPoint={onProgressPoint} />);
    tell({ currentTime: 0 }, "emptied");
    tell({ currentTime: 50 });
    expect(onProgressPoint).toHaveBeenCalledTimes(5);
  });

  it("shows what comes next at the end, in place of the bar", () => {
    const onEnded = vi.fn();
    render(<Film onEnded={onEnded} endContent={<a href="/pier">The pier</a>} />);
    ready();
    fireEvent.click(button("Play"));
    button("Pause").focus();
    expect(screen.queryByRole("link", { name: "The pier" })).toBeNull();
    tell({ ended: true, paused: true, currentTime: 200 }, "ended");
    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "The pier" })).toBeInTheDocument();
    expect(document.querySelector("[data-slot=media-controls]")).toHaveClass("invisible");
    expect(root()).toHaveFocus();
    const again = document.querySelector("[data-slot=video-player-end] button") as HTMLElement;
    expect(again).toHaveTextContent("Play again");
    fireEvent.click(again);
    expect(screen.queryByRole("link", { name: "The pier" })).toBeNull();
    expect(root()).toHaveFocus();
  });

  it("without something to show the bar and a large sign say that it is over", () => {
    render(<Film />);
    ready({ ended: true, currentTime: 200 });
    expect(button("Play again")).toBeInTheDocument();
    expect(sign()).toBeInTheDocument();
    expect(document.querySelector("[data-slot=media-controls]")).not.toHaveClass("invisible");
  });

  it("names the reason of an error, and goes on at the same second", () => {
    render(<Film />);
    ready({ currentTime: 80, paused: false });
    tell({ error: { code: 2 } }, "error");
    expect(screen.getByRole("alert")).toHaveTextContent("The connection was lost");
    fireEvent.click(button("Try again"));
    expect(HTMLMediaElement.prototype.load).toHaveBeenCalledTimes(1);
    expect(media().currentTime).toBe(80);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
  });

  it("without a bar has one button, which the keyboard still finds while it plays", () => {
    render(<Film controls="none" />);
    ready();
    expect(screen.queryByRole("slider")).toBeNull();
    fireEvent.click(button("Play"));
    expect(button("Pause")).toHaveClass("opacity-0");
    fireEvent.click(button("Pause"));
    expect(button("Play")).not.toHaveClass("opacity-0");
    // Without a bar to call a finger pauses it.
    fireEvent.click(button("Play"));
    wait(1000);
    finger(150);
    expect(root()).not.toHaveAttribute("data-playing");
  });

  it("without a bar your buttons stand on the picture, until the end has its own", () => {
    render(
      <Film controls="none" endContent={<p>The pier</p>}>
        <button type="button">Share</button>
      </Film>,
    );
    ready();
    expect(button("Share").parentElement).toHaveClass("absolute");
    tell({ ended: true, paused: true, currentTime: 200 }, "ended");
    expect(button("Share").parentElement).toHaveClass("invisible");
  });

  it("a short bar has play, the seek bar, the sound and full screen", () => {
    render(<Film controls="minimal" />);
    ready();
    expect(screen.getAllByRole("button").map((each) => each.getAttribute("aria-label"))).toEqual([
      "Play",
      "Mute",
      "Full screen",
    ]);
    expect(screen.getByRole("slider", { name: "Seek" })).toBeInTheDocument();
  });

  it("shows the time and the settings, or that it is live", () => {
    render(<Film />);
    ready();
    expect(root()).toHaveTextContent("0:00 / 3:20");
    expect(button("Settings")).toBeInTheDocument();
    tell({ duration: Infinity, seekable: ranges(), paused: false }, "durationchange");
    expect(button("Live")).toBeInTheDocument();
    expect(root()).not.toHaveTextContent("3:20");
  });

  it("hands on captions, words, buttons, the element and the box", () => {
    const element = createRef<HTMLMediaElement>();
    const box = createRef<HTMLDivElement>();
    render(
      <VideoPlayer
        ref={box}
        mediaRef={element}
        label="The harbour"
        src="/harbour.mp4"
        captions={[{ src: "/en.vtt", srcLang: "en", label: "English", default: true }]}
        labels={{ play: "Abspielen", settings: "Einstellungen" }}
        className="max-w-lg"
        style={{ marginTop: 4 }}
        loop
      >
        <button type="button">Share</button>
      </VideoPlayer>,
    );
    expect(element.current).toBe(media());
    expect(box.current).toBe(root());
    expect(root()).toHaveClass("max-w-lg");
    expect(root()).toHaveStyle({ marginTop: "4px" });
    expect(media()).toHaveAttribute("loop");
    expect(document.querySelector("track")).toHaveAttribute("kind", "captions");
    expect(button("Abspielen")).toBeInTheDocument();
    expect(button("Einstellungen")).toBeInTheDocument();
    expect(button("Mute")).toBeInTheDocument();
    expect(button("Share")).toBeInTheDocument();
  });

  it("on a narrow player has picture in picture in the menu", async () => {
    const float = vi.fn(async () => {});
    Object.defineProperty(document, "pictureInPictureEnabled", { value: true, configurable: true });
    Object.defineProperty(HTMLVideoElement.prototype, "requestPictureInPicture", {
      value: float,
      configurable: true,
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 300, 100),
    );
    vi.stubGlobal("ResizeObserver", undefined);
    try {
      render(<Film />);
      ready();
      tell({ videoWidth: 640 } as Facts, "resize");
      // The width is told a moment later.
      await act(async () => {});
      fireEvent.click(button("Settings"));
      wait(50);
      fireEvent.click(screen.getByRole("menuitem", { name: "Picture in picture" }));
      expect(float).toHaveBeenCalledTimes(1);
    } finally {
      Reflect.deleteProperty(document, "pictureInPictureEnabled");
      Reflect.deleteProperty(HTMLVideoElement.prototype, "requestPictureInPicture");
    }
  });
});

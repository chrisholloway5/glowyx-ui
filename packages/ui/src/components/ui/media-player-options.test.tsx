import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMediaStore } from "../../hooks/use-media-state.js";
import {
  MediaControls,
  MediaElement,
  MediaPlayer,
  type MediaPlayerProps,
  MediaVolume,
} from "./media-player.js";
import {
  MediaCaptions,
  MediaCaptionsToggle,
  MediaChapters,
  MediaDownload,
  MediaFeedback,
  MediaLive,
  MediaLoop,
  MediaPictureInPicture,
  MediaRemote,
  MediaSettings,
  MediaSpeed,
} from "./media-player-options.js";
import { MenuItem } from "./menu.js";

/** jsdom has no tracks and no cues, so these say what a browser would. */
class Track extends EventTarget {
  mode = "disabled";
  kind = "captions";
  activeCues: unknown[] = [];
  constructor(
    readonly language: string,
    readonly label = "",
  ) {
    super();
  }
  say(...cues: unknown[]) {
    this.activeCues = cues;
    act(() => void this.dispatchEvent(new Event("cuechange")));
  }
}

const cue = (html: string, more = {}) => ({
  text: html,
  getCueAsHTML: () => document.createRange().createContextualFragment(html),
  ...more,
});

let tracks: Track[] = [];

const ranges = (start: number, end: number) =>
  ({ length: 1, start: () => start, end: () => end }) as TimeRanges;

const media = () => document.querySelector("video,audio") as HTMLVideoElement;
const root = () => document.querySelector("[data-slot=media-player]") as HTMLElement;
const captions = () => document.querySelector("[data-slot=media-captions]");
const button = (name: string | RegExp) => screen.getByRole("button", { name });

function tell(facts: Record<string, unknown>, type = "timeupdate") {
  for (const [name, value] of Object.entries(facts))
    Object.defineProperty(media(), name, { value, configurable: true, writable: true });
  act(() => void media().dispatchEvent(new Event(type)));
}

type Options = Partial<MediaPlayerProps> & { children?: ReactNode; kind?: "video" | "audio" };

const Film = ({ children, kind = "video", ...props }: Options) => (
  <MediaPlayer label="The harbour" locale="en-US" {...props}>
    <MediaElement kind={kind} src="/harbour.mp4" />
    {children}
  </MediaPlayer>
);

beforeEach(() => {
  tracks = [];
  const { prototype } = HTMLMediaElement;
  vi.spyOn(prototype, "play").mockImplementation(async () => tell({ paused: false }, "play"));
  vi.spyOn(prototype, "pause").mockImplementation(() => tell({ paused: true }, "pause"));
  vi.spyOn(prototype, "textTracks", "get").mockImplementation(
    () =>
      Object.assign(new EventTarget(), {
        [Symbol.iterator]: () => tracks[Symbol.iterator](),
      }) as unknown as TextTrackList,
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("a part without anything to do", () => {
  it.each([
    ["MediaCaptions", <MediaCaptions key="0" />],
    ["MediaCaptionsToggle", <MediaCaptionsToggle key="0" />],
    ["MediaSettings", <MediaSettings key="0" speeds={[1]} />],
    ["MediaSpeed", <MediaSpeed key="0" speeds={[1]} />],
    ["MediaChapters", <MediaChapters key="0" />],
    ["MediaLive", <MediaLive key="0" />],
    ["MediaPictureInPicture", <MediaPictureInPicture key="0" />],
    ["MediaRemote", <MediaRemote key="0" />],
  ])("%s draws nothing", (_, part) => {
    render(<Film>{part}</Film>);
    expect(root().querySelectorAll("*")).toHaveLength(1);
  });
});

describe("MediaCaptions", () => {
  it("draws the cues that are to be seen, below each other and hidden from screen readers", () => {
    const track = new Track("en");
    tracks = [track];
    render(
      <Film>
        <MediaCaptions />
        <MediaCaptionsToggle />
      </Film>,
    );
    fireEvent.click(button("Captions"));
    expect(track.mode).toBe("hidden");
    track.say(cue("Hold the line."), cue("I have it."));
    expect(captions()).toHaveAttribute("aria-hidden", "true");
    const lines = captions()?.querySelectorAll("[data-slot=media-captions-cue]");
    expect(Array.from(lines ?? [], (line) => line.textContent)).toEqual([
      "Hold the line.",
      "I have it.",
    ]);
    track.say();
    expect(captions()).toHaveTextContent("");
  });

  it("reads italics and speakers, and nothing else, out of the markup", () => {
    const track = new Track("en");
    tracks = [track];
    track.mode = "showing";
    render(
      <Film>
        <MediaCaptions />
      </Film>,
    );
    track.say(
      cue(
        '<span title="Mara">Is that <i class="x" onclick="alert(1)">the bell</i>?</span><img src="x" onerror="alert(1)"><script>alert(1)</script>',
      ),
    );
    expect(captions()).toHaveTextContent("Mara: Is that the bell?");
    expect(captions()?.querySelector("i")?.outerHTML).toBe("<i>the bell</i>");
    expect(captions()?.querySelector("img,script")).toBeNull();
    // What a browser without the call for markup has is shown as it is.
    track.say({ text: "<b>Now</b>" });
    expect(captions()).toHaveTextContent("<b>Now</b>");
  });

  it("puts a cue that asks for it at the top", () => {
    const track = new Track("en");
    tracks = [track];
    track.mode = "showing";
    render(
      <Film>
        <MediaCaptions />
      </Film>,
    );
    track.say(cue("Up", { line: 0, snapToLines: true }), cue("Down", { line: "auto" }));
    expect(document.querySelector("[data-slot=media-captions-top]")).toHaveTextContent("Up");
    expect(document.querySelector("[data-slot=media-captions-bottom]")).toHaveTextContent("Down");
  });

  it("shows words from elsewhere, also in the server's HTML", () => {
    expect(
      renderToString(
        <Film>
          <MediaCaptions size="lg">Good morning.</MediaCaptions>
        </Film>,
      ),
    ).toContain("Good morning.");
  });

  it("remembers the language, the size and the backdrop", () => {
    vi.useFakeTimers();
    const player = (
      <Film storageKey="film">
        <MediaCaptions storageKey="film" />
        <MediaCaptionsToggle />
        <MediaSettings speeds={[]} />
      </Film>
    );
    tracks = [new Track("en", "English"), new Track("de", "Deutsch")];
    const { unmount } = render(player);
    fireEvent.click(button("Settings"));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Deutsch" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Large" }));
    act(() => void vi.advanceTimersByTime(1000));
    unmount();
    tracks = [new Track("en", "English"), new Track("de", "Deutsch")];
    render(player);
    expect(tracks.map(({ mode }) => mode)).toEqual(["disabled", "hidden"]);
    expect(captions()).toHaveAttribute("data-size", "lg");
  });

  it("takes up what is stored under another name, and leaves that alone", () => {
    vi.useFakeTimers();
    const german = JSON.stringify({ value: { language: "de", size: "lg" }, at: Date.now() });
    localStorage.setItem("joren:captions", german);
    tracks = [new Track("en"), new Track("de")];
    const player = (name: string) => (
      <Film>
        <MediaCaptions storageKey={name} />
        <MediaCaptionsToggle />
      </Film>
    );
    const { rerender } = render(player("mara"));
    fireEvent.keyDown(root(), { key: "c", code: "KeyC" });
    expect(tracks.map(({ mode }) => mode)).toEqual(["hidden", "disabled"]);
    rerender(player("joren"));
    expect(tracks.map(({ mode }) => mode)).toEqual(["disabled", "hidden"]);
    expect(captions()).toHaveAttribute("data-size", "lg");
    act(() => void vi.advanceTimersByTime(1000));
    expect(localStorage.getItem("joren:captions")).toBe(german);
  });

  it("doesn't fall over what else is stored", () => {
    const value = { size: "huge", backdrop: "text", language: 7 };
    localStorage.setItem("film:captions", JSON.stringify({ value, at: Date.now() }));
    tracks = [new Track("en")];
    render(
      <Film>
        <MediaCaptions storageKey="film" />
        <MediaCaptionsToggle />
      </Film>,
    );
    fireEvent.click(button("Captions"));
    expect(captions()).toHaveAttribute("data-size", "md");
  });
});

describe("MediaCaptionsToggle", () => {
  it("is one button for one language", () => {
    tracks = [new Track("en")];
    render(
      <Film>
        <MediaCaptionsToggle />
      </Film>,
    );
    expect(button("Captions")).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(button("Captions"));
    expect(button("Captions")).toHaveAttribute("aria-pressed", "true");
    // Nothing in the page draws them.
    expect(tracks[0]?.mode).toBe("showing");
  });

  it("is a menu for several, in the player, with a name for a track that has none", () => {
    tracks = [new Track("en", "English"), new Track("de")];
    render(
      <Film>
        <MediaCaptionsToggle />
      </Film>,
    );
    expect(button("Captions")).not.toHaveAttribute("aria-pressed");
    fireEvent.click(button("Captions"));
    const menu = screen.getByRole("menu");
    expect(root()).toContainElement(menu);
    const names = within(menu).getAllByRole("menuitemradio");
    expect(names.map((item) => item.textContent)).toEqual(["Off", "English", "German"]);
    expect(names[0]).toHaveAttribute("aria-checked", "true");
    // The file's own name is in its language, "German" is in the reader's.
    expect(names.map((item) => item.querySelector("[lang]")?.getAttribute("lang"))).toEqual([
      undefined,
      "en",
      undefined,
    ]);
    fireEvent.click(names[2] as HTMLElement);
    expect(tracks.map(({ mode }) => mode)).toEqual(["disabled", "showing"]);
  });

  it("answers to C in the player, unless the shortcuts are off or somebody writes", () => {
    tracks = [new Track("en")];
    const parts = (
      <>
        <MediaCaptionsToggle />
        <input aria-label="Note" />
      </>
    );
    const { rerender } = render(<Film>{parts}</Film>);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "c", code: "KeyC" });
    expect(button("Captions")).toHaveAttribute("aria-pressed", "false");
    fireEvent.keyDown(root(), { key: "c", code: "KeyC" });
    expect(button("Captions")).toHaveAttribute("aria-pressed", "true");
    rerender(<Film shortcuts={false}>{parts}</Film>);
    fireEvent.keyDown(root(), { key: "c", code: "KeyC" });
    expect(button("Captions")).toHaveAttribute("aria-pressed", "true");
  });
});

describe("MediaSettings", () => {
  it("shows a single kind of choice at once", () => {
    render(
      <Film>
        <MediaSettings speeds={[1, 1.5]} />
      </Film>,
    );
    fireEvent.click(button("Settings"));
    expect(screen.getByRole("menuitemradio", { name: "1×" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    fireEvent.click(screen.getByRole("menuitemradio", { name: "1.5×" }));
    expect(media().playbackRate).toBe(1.5);
  });

  it("has an entry for each of several, with what is chosen", () => {
    const onQualityChange = vi.fn();
    tracks = [new Track("en", "English")];
    render(
      <Film>
        <MediaSettings
          qualities={[
            { value: "auto", label: "Automatic", detail: "720p" },
            { value: "1080", label: "1080p" },
          ]}
          quality="auto"
          onQualityChange={onQualityChange}
        >
          <MenuItem>Report a problem</MenuItem>
        </MediaSettings>
      </Film>,
    );
    fireEvent.click(button("Settings"));
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "Speed1×",
      "QualityAutomatic (720p)",
      "CaptionsOff",
      "Report a problem",
    ]);
    fireEvent.click(screen.getByRole("menuitem", { name: /Quality/ }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "1080p" }));
    expect(onQualityChange).toHaveBeenCalledWith("1080");
  });

  it("offers no speed for a live stream", () => {
    render(
      <Film>
        <MediaSettings />
        <MediaSpeed />
        <MediaLoop />
      </Film>,
    );
    expect(button("Settings")).toBeInTheDocument();
    tell({ duration: Number.POSITIVE_INFINITY });
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("MediaSpeed", () => {
  it("goes round, and its name says the speed", () => {
    render(
      <Film>
        <MediaSpeed />
      </Film>,
    );
    for (const [from, to] of [
      ["1×", 1.5],
      ["1.5×", 2],
      ["2×", 1],
    ] as const) {
      fireEvent.click(button(`Speed ${from}`));
      expect(media().playbackRate).toBe(to);
    }
  });

  it("goes on to the next faster one from a speed that isn't among them", () => {
    render(
      <Film>
        <MediaSpeed />
      </Film>,
    );
    media().playbackRate = 1.25;
    tell({}, "ratechange");
    fireEvent.click(button("Speed 1.25×"));
    expect(media().playbackRate).toBe(1.5);
  });
});

describe("MediaChapters", () => {
  const chapters = [
    { start: 0, text: "Before dawn" },
    { start: 65, text: "The first cut" },
  ];

  it("is a list of buttons that say where they lead, and marks the present one", () => {
    render(
      <Film chapters={chapters}>
        <MediaChapters />
      </Film>,
    );
    const second = button(/^Chapter 2, ?The first cut, from 1 minute 5 seconds$/);
    expect(screen.getByRole("list", { name: "Chapters" })).toContainElement(second);
    expect(second).not.toHaveAttribute("aria-current");
    tell({ currentTime: 70 });
    expect(second).toHaveAttribute("aria-current", "true");
    expect(screen.getAllByRole("button").filter((each) => each.ariaCurrent)).toHaveLength(1);
    // What a browser may say after it was sent to 65.
    tell({ currentTime: 0 });
    tell({ currentTime: 64.999999 });
    expect(second).toHaveAttribute("aria-current", "true");
  });

  it("moves its row along, also after a press, but not under the keyboard", () => {
    const scrollBy = vi.fn();
    Object.assign(HTMLElement.prototype, { scrollBy });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      const place = this.parentElement ? Array.from(this.parentElement.children).indexOf(this) : 0;
      return this.localName === "li"
        ? new DOMRect(place * 160, 0, 160, 80)
        : new DOMRect(0, 0, 200, 80);
    });
    render(
      <Film chapters={chapters}>
        <MediaChapters layout="row" />
      </Film>,
    );
    const first = button(/Before dawn/);
    first.focus();
    let byKey = true;
    const query = Element.prototype.querySelector;
    vi.spyOn(Element.prototype, "querySelector").mockImplementation(function (
      this: Element,
      selector: string,
    ) {
      return selector === ":focus-visible" ? (byKey ? first : null) : query.call(this, selector);
    });
    tell({ currentTime: 70 });
    expect(scrollBy).not.toHaveBeenCalled();
    byKey = false;
    tell({ currentTime: 0 });
    tell({ currentTime: 70 });
    expect(scrollBy).toHaveBeenCalledWith({ left: 120, behavior: "smooth" });
    Reflect.deleteProperty(HTMLElement.prototype, "scrollBy");
  });

  it("jumps and stays paused", () => {
    render(
      <Film chapters={chapters}>
        <MediaChapters />
      </Film>,
    );
    tell({ duration: 240, seekable: ranges(0, 240) });
    fireEvent.click(button(/The first cut/));
    expect(media().currentTime).toBe(65);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });

  it("stands outside of the player with its store", () => {
    const store = createMediaStore();
    render(
      <>
        <Film store={store} />
        <MediaChapters store={store} chapters={chapters} locale="en-US" />
      </>,
    );
    fireEvent.click(button(/The first cut/));
    expect(media().currentTime).toBe(65);
  });

  it("cuts its picture out of the large one", () => {
    render(
      <Film chapters={chapters}>
        <MediaChapters
          thumbnails={[{ id: "1", start: 0, end: 60, text: "sheet.jpg#xywh=160,90,160,90" }]}
          thumbnailsUrl="/film/pictures.vtt"
        />
      </Film>,
    );
    const parts = document.querySelectorAll<HTMLElement>("[data-slot=media-chapters-part]");
    expect(parts).toHaveLength(1);
    expect(parts[0]?.style.backgroundImage).toContain("/film/sheet.jpg");
    expect(parts[0]?.style.backgroundPosition).toBe("-160px -90px");
  });
});

describe("MediaLive", () => {
  it("counts the last ten seconds as now, and leads back from before", () => {
    render(
      <Film>
        <MediaLive />
      </Film>,
    );
    const live = { duration: Number.POSITIVE_INFINITY, readyState: 4, seekable: ranges(0, 600) };
    tell({ ...live, currentTime: 591 });
    expect(button("Live")).toBeInTheDocument();
    tell({ ...live, currentTime: 580 });
    fireEvent.click(button("Go to live"));
    expect(media().currentTime).toBe(600);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    expect(button("Live")).toBeInTheDocument();
  });

  it("is behind while a camera stands still, which can't be sought", () => {
    render(
      <Film>
        <MediaLive />
      </Film>,
    );
    tell({ duration: Number.POSITIVE_INFINITY });
    expect(button("Go to live")).toBeInTheDocument();
    fireEvent.click(button("Go to live"));
    expect(button("Live")).toBeInTheDocument();
  });
});

describe("MediaPictureInPicture", () => {
  it("waits for the picture and then says whether it floats", async () => {
    Object.assign(document, { pictureInPictureEnabled: true });
    const open = vi.fn(async () => {});
    Object.assign(HTMLVideoElement.prototype, { requestPictureInPicture: open });
    try {
      render(
        <Film>
          <MediaPictureInPicture />
        </Film>,
      );
      const float = button("Picture in picture");
      expect(float).toHaveAttribute("aria-disabled", "true");
      tell({ readyState: 1, videoWidth: 640 }, "loadedmetadata");
      fireEvent.click(float);
      expect(open).toHaveBeenCalled();
      Object.assign(document, { pictureInPictureElement: media() });
      tell({}, "enterpictureinpicture");
      expect(float).toHaveAttribute("aria-pressed", "true");
      // A sound in a video element has nothing to show.
      tell({ videoWidth: 0 }, "resize");
      expect(float).not.toBeInTheDocument();
    } finally {
      for (const name of ["pictureInPictureEnabled", "pictureInPictureElement"])
        Reflect.deleteProperty(document, name);
      Reflect.deleteProperty(HTMLVideoElement.prototype, "requestPictureInPicture");
    }
  });
});

describe("MediaRemote", () => {
  afterEach(() => {
    for (const name of ["remote", "webkitShowPlaybackTargetPicker"])
      Reflect.deleteProperty(HTMLMediaElement.prototype, name);
  });

  it("comes with the first screen in reach and goes with the last", async () => {
    let onScreens: (available: boolean) => void = () => {};
    const remote = Object.assign(new EventTarget(), {
      state: "disconnected",
      prompt: vi.fn(async () => {}),
      watchAvailability: async (callback: typeof onScreens) => {
        onScreens = callback;
        return 3;
      },
      cancelWatchAvailability: vi.fn(async () => {}),
    });
    Object.defineProperty(HTMLMediaElement.prototype, "remote", {
      value: remote,
      configurable: true,
    });
    const { unmount } = render(
      <Film>
        <MediaRemote />
      </Film>,
    );
    await act(async () => onScreens(true));
    fireEvent.click(button("Play on another screen"));
    expect(remote.prompt).toHaveBeenCalled();
    remote.state = "connected";
    act(() => void remote.dispatchEvent(new Event("connect")));
    expect(button("Play on another screen")).toHaveAttribute("aria-pressed", "true");
    remote.state = "disconnected";
    act(() => void remote.dispatchEvent(new Event("disconnect")));
    act(() => onScreens(false));
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    expect(remote.cancelWatchAvailability).toHaveBeenCalledWith(3);
  });

  it("uses Safari's own call", () => {
    const show = vi.fn();
    Object.defineProperty(HTMLMediaElement.prototype, "webkitShowPlaybackTargetPicker", {
      value: show,
      configurable: true,
    });
    render(
      <Film>
        <MediaRemote />
      </Film>,
    );
    expect(screen.queryByRole("button")).toBeNull();
    const event = new Event("webkitplaybacktargetavailabilitychanged");
    act(() => void media().dispatchEvent(Object.assign(event, { availability: "available" })));
    fireEvent.click(button("Play on another screen"));
    expect(show).toHaveBeenCalled();
  });
});

describe("MediaLoop and MediaDownload", () => {
  it("repeats, and hears of it when a script does it", async () => {
    render(
      <Film>
        <MediaLoop />
      </Film>,
    );
    await act(async () => void fireEvent.click(button("Repeat")));
    expect(media().loop).toBe(true);
    expect(button("Repeat")).toHaveAttribute("aria-pressed", "true");
    await act(async () => {
      media().loop = false;
    });
    expect(button("Repeat")).toHaveAttribute("aria-pressed", "false");
  });

  it("is a link to the file", () => {
    render(
      <Film>
        <MediaDownload href="/harbour.mp4" download="harbour.mp4" />
      </Film>,
    );
    const link = screen.getByRole("link", { name: "Download" });
    expect(link).toHaveAttribute("href", "/harbour.mp4");
    expect(link).toHaveAttribute("download", "harbour.mp4");
  });
});

describe("MediaFeedback", () => {
  const sign = () => document.querySelector("[data-slot=media-feedback-sign]");

  it("shows what a key did, for a moment", () => {
    vi.useFakeTimers();
    render(
      <Film>
        <MediaFeedback />
      </Film>,
    );
    tell({ duration: 240, seekable: ranges(0, 240), currentTime: 30 });
    expect(sign()).toBeNull();
    fireEvent.keyDown(root(), { key: "l", code: "KeyL" });
    expect(sign()).toHaveTextContent("10 sec");
    expect(sign()).toHaveAttribute("data-shown");
    act(() => void vi.advanceTimersByTime(600));
    expect(sign()).not.toHaveAttribute("data-shown");
    fireEvent.click(media());
    expect(sign()).toHaveAttribute("data-shown");
    expect(sign()?.querySelector(".lucide-play")).not.toBeNull();
  });

  it("stays away from what a button did, and what happens by itself", () => {
    render(
      <Film>
        <MediaFeedback />
        <MediaControls>
          <MediaVolume />
        </MediaControls>
      </Film>,
    );
    fireEvent.click(button("Mute"));
    tell({ currentTime: 40 });
    expect(sign()).toBeNull();
  });
});

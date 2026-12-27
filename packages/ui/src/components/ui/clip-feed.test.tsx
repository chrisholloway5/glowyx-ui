import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { useMediaState } from "../../hooks/use-media-state.js";
import {
  ClipFeed,
  ClipFeedActions,
  ClipFeedItem,
  type ClipFeedProps,
  useClipFeed,
} from "./clip-feed.js";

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

const HIGH = 800;
/** What the browser says to a film with sound that nobody has asked for. */
let refusesSound = false;
let query = "";

beforeEach(() => {
  vi.useFakeTimers();
  refusesSound = false;
  query = "";
  const { prototype } = HTMLMediaElement;
  vi.spyOn(prototype, "play").mockImplementation(async function (this: HTMLMediaElement) {
    if (refusesSound && !this.muted) throw new DOMException("No.", "NotAllowedError");
    tell(this, { paused: false, readyState: 4 }, "play");
  });
  vi.spyOn(prototype, "pause").mockImplementation(function (this: HTMLMediaElement) {
    tell(this, { paused: true }, "pause");
  });
  vi.spyOn(prototype, "load").mockImplementation(() => {});
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(HIGH);
  vi.stubGlobal("matchMedia", (text: string) => ({
    matches: text === query,
    media: text,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  HTMLElement.prototype.scrollTo = function (this: HTMLElement, to?: unknown) {
    this.scrollTop = (to as ScrollToOptions).top ?? 0;
  } as typeof HTMLElement.prototype.scrollTo;
});
afterEach(() => {
  // First, as what goes out of the page pauses its film.
  cleanup();
  Reflect.deleteProperty(HTMLElement.prototype, "scrollTo");
  Reflect.deleteProperty(navigator, "connection");
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const names = ["Pier", "Fog", "Gulls", "Rope", "Rain", "Boats"];
const clip = (name: string, more: ReactNode = null) => (
  <ClipFeedItem
    key={name}
    value={name.toLowerCase()}
    label={name}
    src={`/${name.toLowerCase()}.mp4`}
    poster={`/${name.toLowerCase()}.jpg`}
  >
    {more}
  </ClipFeedItem>
);
const Feed = ({ clips = names, ...props }: Partial<ClipFeedProps> & { clips?: string[] }) => (
  <ClipFeed label="Harbour" {...props}>
    {clips.map((name) => clip(name))}
  </ClipFeed>
);

/** What a page may put into a clip, and a component of its own around one. */
function Way() {
  const { value, next, hasNext } = useClipFeed();
  return hasNext ? (
    <button type="button" onClick={next}>
      On from {value}
    </button>
  ) : null;
}
const Mine = ({ name }: { name: string }) => clip(name, <Way />);
function Time() {
  const { store } = useClipFeed();
  return <span data-testid="time">{useMediaState(store, ({ time }) => time)}</span>;
}
function Later() {
  const [src, setSrc] = useState<string>();
  return (
    <>
      <button type="button" onClick={() => setSrc("/pier.mp4")}>
        Come
      </button>
      <ClipFeed label="Harbour">
        <ClipFeedItem value="pier" label="Pier" src={src} poster="/pier.jpg" />
      </ClipFeed>
    </>
  );
}

const article = (name: string) => screen.getByRole("article", { name });
const film = (name: string) => article(name).querySelector("video");
const films = () =>
  [...document.querySelectorAll("video")].map((video) =>
    video.closest("[role=article]")?.getAttribute("aria-label"),
  );
const plays = () =>
  [...document.querySelectorAll("video")]
    .filter((video) => !video.paused)
    .map((video) => video.closest("[role=article]")?.getAttribute("aria-label"));
const inView = () => document.querySelector("[data-current]")?.getAttribute("aria-label");
const button = (name: string) => screen.getByRole("button", { name });
const scroller = () => document.querySelector("[data-slot=clip-feed-scroller]") as HTMLElement;
/** A film that has been asked to play and has no data yet. */
const startsSlowly = () =>
  vi.mocked(HTMLMediaElement.prototype.play).mockImplementation(async function (
    this: HTMLMediaElement,
  ) {
    tell(this, { paused: false, readyState: 1 }, "play");
  });
/** As a swipe does: the scroller stands at another clip. */
function swipeTo(index: number) {
  scroller().scrollTop = index * HIGH;
  fireEvent.scroll(scroller());
}
const press = (element: Element, key: string, more = {}) =>
  fireEvent.keyDown(element, { key, code: key, ...more });

describe("ClipFeed", () => {
  it("is a feed of named articles that say which they are", () => {
    render(<Feed />);
    expect(screen.getByRole("feed", { name: "Harbour" })).toBeInTheDocument();
    const articles = screen.getAllByRole("article");
    expect(articles).toHaveLength(6);
    expect(articles[1]).toHaveAttribute("aria-posinset", "2");
    expect(articles[1]).toHaveAttribute("aria-setsize", "6");
  });

  it("doesn't say how many there are while more may come", () => {
    render(<Feed hasMore />);
    expect(article("Pier")).toHaveAttribute("aria-setsize", "-1");
  });

  it("plays the clip in view without sound, and only that one", () => {
    render(<Feed />);
    expect(plays()).toEqual(["Pier"]);
    expect(film("Pier")?.muted).toBe(true);
    tell(film("Pier") as HTMLVideoElement, { currentTime: 4 });
    swipeTo(1);
    expect(plays()).toEqual(["Fog"]);
    // Back at its start for the next time.
    expect(film("Pier")?.currentTime).toBe(0);
  });

  it("fetches the next film only when the one in view runs, and never holds more than three", () => {
    startsSlowly();
    render(<Feed />);
    expect(films()).toEqual(["Pier"]);
    tell(film("Pier") as HTMLVideoElement, { readyState: 4 }, "playing");
    expect(films()).toEqual(["Pier", "Fog"]);
    swipeTo(1);
    expect(films()).toEqual(["Pier", "Fog"]);
    tell(film("Fog") as HTMLVideoElement, { readyState: 4 }, "playing");
    expect(films()).toEqual(["Pier", "Fog", "Gulls"]);
    swipeTo(2);
    tell(film("Gulls") as HTMLVideoElement, { readyState: 4 }, "playing");
    expect(films()).toEqual(["Fog", "Gulls", "Rope"]);
  });

  it("doesn't fetch the clip before the one where it begins", () => {
    startsSlowly();
    render(<Feed defaultValue="fog" />);
    tell(film("Fog") as HTMLVideoElement, { readyState: 4 }, "playing");
    expect(films()).toEqual(["Fog", "Gulls"]);
  });

  it("stops the loading of a film that it takes away", () => {
    render(<Feed />);
    const first = film("Pier") as HTMLVideoElement;
    swipeTo(3);
    expect(first.isConnected).toBe(false);
    expect(first).not.toHaveAttribute("src");
    expect(HTMLMediaElement.prototype.load).toHaveBeenCalled();
  });

  it("keeps a clip paused that somebody has paused, also after they come back", () => {
    render(<Feed />);
    fireEvent.click(film("Pier") as HTMLVideoElement);
    expect(plays()).toEqual([]);
    expect(button("Play")).toBeInTheDocument();
    swipeTo(1);
    expect(plays()).toEqual(["Fog"]);
    swipeTo(0);
    expect(plays()).toEqual([]);
    fireEvent.click(button("Play"));
    expect(plays()).toEqual(["Pier"]);
    swipeTo(1);
    swipeTo(0);
    expect(plays()).toEqual(["Pier"]);
  });

  it("takes a pause from elsewhere, such as a headset, for a pause", () => {
    render(<Feed />);
    tell(film("Pier") as HTMLVideoElement, { paused: true }, "pause");
    expect(button("Play")).toBeInTheDocument();
  });

  it("stops behind a hidden tab and goes on when it is back", () => {
    render(<Feed />);
    const state = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(plays()).toEqual([]);
    state.mockReturnValue("visible");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(plays()).toEqual(["Pier"]);
  });

  it.each([
    [
      "reduced motion",
      () => {
        query = "(prefers-reduced-motion: reduce)";
      },
    ],
    [
      "saved data",
      () =>
        Object.defineProperty(navigator, "connection", {
          value: { saveData: true },
          configurable: true,
        }),
    ],
  ])("starts nothing by itself with %s, and fetches no film before a press", (_, prepare) => {
    prepare();
    render(<Feed />);
    expect(plays()).toEqual([]);
    expect(film("Pier")).toHaveAttribute("preload", "none");
    fireEvent.click(film("Pier") as HTMLVideoElement);
    expect(plays()).toEqual(["Pier"]);
    expect(films()).toEqual(["Pier"]);
    // The next one waits too, and so does the first when one comes back.
    swipeTo(1);
    expect(plays()).toEqual([]);
    swipeTo(0);
    expect(plays()).toEqual([]);
  });

  it("starts nothing by itself without autoPlay", () => {
    render(<Feed autoPlay={false} />);
    expect(plays()).toEqual([]);
    fireEvent.click(button("Play"));
    expect(plays()).toEqual(["Pier"]);
  });

  it("has one switch for the sound of all clips", () => {
    const onMutedChange = vi.fn();
    render(<Feed onMutedChange={onMutedChange} />);
    fireEvent.click(button("Unmute"));
    expect(onMutedChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(film("Pier")?.muted).toBe(false);
    expect(film("Fog")?.muted).toBe(false);
    swipeTo(2);
    expect(film("Gulls")?.muted).toBe(false);
    fireEvent.click(button("Mute"));
    expect(film("Gulls")?.muted).toBe(true);
  });

  it("plays without sound where the browser refuses the sound, and says so", async () => {
    refusesSound = true;
    const onMutedChange = vi.fn();
    render(<Feed defaultMuted={false} onMutedChange={onMutedChange} />);
    await act(async () => {});
    expect(plays()).toEqual(["Pier"]);
    expect(onMutedChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(button("Unmute")).toBeInTheDocument();
  });

  it("shows the sign to play where the browser refuses even that", async () => {
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValue(
      new DOMException("No.", "NotAllowedError"),
    );
    render(<Feed />);
    expect(document.querySelector("[data-slot=clip-feed-sign]")).toBeNull();
    await act(async () => {});
    expect(article("Pier").querySelector("[data-slot=clip-feed-sign]")).not.toBeNull();
    expect(button("Play")).toBeInTheDocument();
  });

  it("goes on with its buttons, which stay where they are at either end", () => {
    const onValueChange = vi.fn();
    render(<Feed clips={["Pier", "Fog"]} onValueChange={onValueChange} />);
    expect(button("Previous clip")).toHaveAttribute("aria-disabled", "true");
    button("Next clip").focus();
    fireEvent.click(button("Next clip"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("fog");
    expect(scroller().scrollTop).toBe(HIGH);
    expect(button("Next clip")).toHaveAttribute("aria-disabled", "true");
    expect(button("Next clip")).toHaveFocus();
    // Said, as the focus doesn't tell.
    act(() => void vi.advanceTimersByTime(600));
    expect(document.querySelector("[data-slot=announcer]")).toHaveTextContent("Fog");
  });

  it("doesn't take the clips that it passes for the one in view", () => {
    const onValueChange = vi.fn();
    render(<Feed onValueChange={onValueChange} />);
    // A browser glides there step by step.
    HTMLElement.prototype.scrollTo = (() => {}) as typeof HTMLElement.prototype.scrollTo;
    fireEvent.click(button("Next clip"));
    swipeTo(0.2);
    expect(inView()).toBe("Fog");
    swipeTo(1);
    swipeTo(2);
    expect(onValueChange.mock.calls).toEqual([["fog"], ["gulls"]]);
  });

  it("goes one clip further with a turn of the wheel, and leaves it to the page at either end", () => {
    render(<Feed clips={["Pier", "Fog"]} />);
    // No stylesheet is here to say so.
    scroller().style.overflowY = "scroll";
    /** Whether the page may scroll with it. */
    const turn = (more: object) =>
      fireEvent(
        article("Pier"),
        new WheelEvent("wheel", { bubbles: true, cancelable: true, ...more }),
      );
    expect(turn({ deltaY: -100 })).toBe(true);
    // To the side, and to make the page larger.
    expect(turn({ deltaX: 200, deltaY: 100 })).toBe(true);
    expect(turn({ deltaY: 100, ctrlKey: true })).toBe(true);
    expect(inView()).toBe("Pier");
    expect(turn({ deltaY: 1700 })).toBe(false);
    expect(inView()).toBe("Fog");
    // Three lines of text, as Firefox counts a notch.
    expect(turn({ deltaY: -3, deltaMode: 1 })).toBe(false);
    expect(inView()).toBe("Pier");
  });

  it("keeps the first small moves of a trackpad once there is a clip again in their way", () => {
    const { rerender } = render(<Feed clips={["Pier", "Fog"]} />);
    scroller().style.overflowY = "scroll";
    const roll = (deltaY: number) =>
      fireEvent(
        article("Pier"),
        new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY }),
      );
    // At the first clip the page goes on. A browser that is left the first move takes all of a roll.
    expect(roll(-100)).toBe(true);
    expect(roll(4)).toBe(false);
    expect(roll(100)).toBe(false);
    expect(inView()).toBe("Fog");
    vi.advanceTimersByTime(1000);
    expect(roll(-4)).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(roll(100)).toBe(true);
    expect(roll(4)).toBe(true);
    // More clips have come.
    rerender(<Feed clips={["Pier", "Fog", "Gulls"]} />);
    vi.advanceTimersByTime(1000);
    expect(roll(4)).toBe(false);
  });

  it("moves the focus with Page Down and Page Up", () => {
    render(<Feed />);
    article("Pier").focus();
    press(article("Pier"), "PageDown");
    expect(article("Fog")).toHaveFocus();
    expect(inView()).toBe("Fog");
    press(article("Fog"), "PageUp");
    expect(article("Pier")).toHaveFocus();
    // At the end the key is the page's.
    expect(press(article("Pier"), "PageUp")).toBe(true);
  });

  it("leaves the clips with Ctrl and End or Home", () => {
    render(
      <>
        <Feed />
        <a href="#after">After</a>
      </>,
    );
    article("Pier").focus();
    press(article("Pier"), "End", { ctrlKey: true });
    expect(screen.getByRole("link", { name: "After" })).toHaveFocus();
    article("Pier").focus();
    press(article("Pier"), "Home", { ctrlKey: true });
    expect(button("Next clip")).toHaveFocus();
  });

  it("plays, mutes and leaves words alone by its keys", () => {
    render(
      <ClipFeed label="Harbour">
        {clip("Pier", <input aria-label="Comment" />)}
        {clip("Fog")}
      </ClipFeed>,
    );
    press(article("Pier"), " ");
    expect(plays()).toEqual([]);
    press(article("Pier"), "k");
    expect(plays()).toEqual(["Pier"]);
    press(article("Pier"), "m");
    expect(button("Mute")).toBeInTheDocument();
    press(screen.getByRole("textbox"), "k");
    press(screen.getByRole("textbox"), "PageDown");
    expect(plays()).toEqual(["Pier"]);
    expect(inView()).toBe("Pier");
  });

  it("asks once for more when two clips are left", async () => {
    const onLoadMore = vi.fn();
    const { rerender } = render(<Feed hasMore onLoadMore={onLoadMore} />);
    swipeTo(2);
    expect(onLoadMore).not.toHaveBeenCalled();
    swipeTo(3);
    swipeTo(4);
    swipeTo(3);
    await act(async () => {});
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    rerender(<Feed clips={[...names, "Nets", "Buoy"]} hasMore onLoadMore={onLoadMore} />);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    swipeTo(5);
    await act(async () => {});
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });

  it("offers to try again when the next clips didn't come", async () => {
    const onLoadMore = vi.fn<() => Promise<void>>().mockRejectedValueOnce(new Error("offline"));
    onLoadMore.mockResolvedValue();
    render(<Feed clips={["Pier"]} hasMore onLoadMore={onLoadMore} />);
    await act(async () => {});
    expect(screen.getByText("The next clips didn’t load.")).toBeInTheDocument();
    fireEvent.click(button("Try again"));
    await act(async () => {});
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    expect(screen.queryByText("The next clips didn’t load.")).toBeNull();
  });

  it("shows a spinner in place of the first clips", () => {
    render(<Feed clips={[]} loading />);
    expect(screen.getByText("Loading more clips")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("stays at its clip when others come in above, and keeps it playing", () => {
    const { rerender } = render(<Feed defaultValue="fog" />);
    expect(scroller().scrollTop).toBe(HIGH);
    const before = film("Fog");
    rerender(<Feed defaultValue="fog" clips={["Nets", "Buoy", ...names]} />);
    expect(scroller().scrollTop).toBe(3 * HIGH);
    expect(inView()).toBe("Fog");
    expect(film("Fog")).toBe(before);
    expect(plays()).toEqual(["Fog"]);
  });

  it("does so from the start too, before anybody has moved", () => {
    const { rerender } = render(<Feed />);
    rerender(<Feed clips={["Nets", ...names]} />);
    expect(inView()).toBe("Pier");
    expect(scroller().scrollTop).toBe(HIGH);
  });

  it("goes to the next clip when the one in view is taken away, and tells", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Feed value="fog" onValueChange={onValueChange} />);
    const left = names.filter((name) => name !== "Fog");
    rerender(<Feed value="fog" onValueChange={onValueChange} clips={left} />);
    expect(inView()).toBe("Gulls");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("gulls");
  });

  it("gives the focus to the clip that takes the place of one that goes with it", () => {
    const { rerender } = render(<Feed defaultValue="fog" />);
    act(() => article("Fog").focus());
    rerender(<Feed defaultValue="fog" clips={names.filter((name) => name !== "Fog")} />);
    expect(document.activeElement).toBe(article("Gulls"));
    // The last one goes, and the one before it is in view.
    rerender(<Feed defaultValue="fog" clips={["Pier", "Gulls"]} />);
    rerender(<Feed defaultValue="fog" clips={["Pier"]} />);
    expect(document.activeElement).toBe(article("Pier"));
    // Not from elsewhere in the page.
    act(() => article("Pier").blur());
    rerender(<Feed defaultValue="fog" clips={["Rope"]} />);
    expect(document.activeElement).toBe(document.body);
  });

  it("follows a value that is held elsewhere", () => {
    const { rerender } = render(<Feed value="pier" />);
    rerender(<Feed value="rope" />);
    expect(scroller().scrollTop).toBe(3 * HIGH);
    expect(plays()).toEqual(["Rope"]);
  });

  it("draws a clip that a server sent twice only once", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Feed clips={["Pier", "Fog", "Pier"]} />);
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("knows the clips that a component of yours draws", () => {
    const onValueChange = vi.fn();
    render(
      <ClipFeed label="Harbour" onValueChange={onValueChange}>
        <Mine name="Pier" />
        <Mine name="Fog" />
      </ClipFeed>,
    );
    fireEvent.click(within(article("Pier")).getByRole("button", { name: "On from pier" }));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("fog");
    expect(plays()).toEqual(["Fog"]);
  });

  it("gives the store of the clip in view", () => {
    render(<ClipFeed label="Harbour">{clip("Pier", <Time />)}</ClipFeed>);
    tell(film("Pier") as HTMLVideoElement, { currentTime: 7 });
    expect(screen.getByTestId("time")).toHaveTextContent("7");
  });

  it("offers another try for a film that is broken, and the others go on", () => {
    const onError = vi.fn();
    render(
      <ClipFeed label="Harbour">
        <ClipFeedItem value="pier" label="Pier" src="/pier.mp4" onError={onError} />
        {clip("Fog")}
      </ClipFeed>,
    );
    tell(film("Pier") as HTMLVideoElement, { error: { code: 4 } }, "error");
    expect(onError).toHaveBeenCalledExactlyOnceWith("unsupported");
    expect(within(article("Pier")).getByRole("button", { name: "Try again" })).toBeInTheDocument();
    swipeTo(1);
    expect(plays()).toEqual(["Fog"]);
  });

  it("waits with its poster for a film whose address comes later", () => {
    render(<Later />);
    expect(plays()).toEqual([]);
    expect(document.querySelector("[data-slot=clip-feed-sign]")).toBeNull();
    fireEvent.click(button("Come"));
    expect(plays()).toEqual(["Pier"]);
  });

  it("puts the buttons beside the clip or over it", () => {
    const feed = (actions: "over" | "beside") => (
      <ClipFeed label="Harbour" actions={actions}>
        {clip(
          "Pier",
          <ClipFeedActions>
            <button type="button">Like</button>
          </ClipFeedActions>,
        )}
      </ClipFeed>
    );
    const { rerender } = render(feed("over"));
    const buttons = button("Like").parentElement;
    expect(buttons?.className).not.toContain("start-full");
    rerender(feed("beside"));
    expect(buttons?.className).toContain("start-full");
  });

  it("speaks another language", () => {
    render(<Feed labels={{ play: "Abspielen", pause: "Anhalten", next: "Nächster Clip" }} />);
    expect(button("Anhalten")).toBeInTheDocument();
    expect(button("Nächster Clip")).toBeInTheDocument();
    expect(button("Unmute")).toBeInTheDocument();
  });

  it("merges className last and forwards ref", () => {
    const feed = createRef<HTMLDivElement>();
    const item = createRef<HTMLDivElement>();
    const actions = createRef<HTMLDivElement>();
    const { container } = render(
      <ClipFeed ref={feed} label="Harbour" className="h-96">
        <ClipFeedItem ref={item} value="a" label="A" className="rounded-none">
          <ClipFeedActions ref={actions} className="gap-1" />
        </ClipFeedItem>
      </ClipFeed>,
    );
    expect(feed.current).toBe(container.firstElementChild);
    expect(feed.current).toHaveClass("h-96");
    expect(feed.current).not.toHaveClass("h-svh");
    expect(item.current).toBe(article("A"));
    expect(actions.current).toHaveClass("gap-1");
  });

  it("has the first film and all posters in a server's HTML, with the browser's own controls", () => {
    const page = document.createElement("div");
    page.innerHTML = renderToString(<Feed />);
    expect(page.querySelectorAll("[role=article]")).toHaveLength(6);
    expect(page.querySelectorAll("img")).toHaveLength(6);
    expect(page.querySelectorAll("video")).toHaveLength(1);
    expect(page.querySelector("video")).toHaveAttribute("controls");
    expect(page.querySelector("video")).toHaveAttribute("preload", "none");
  });

  it("has no axe violations", async () => {
    vi.useRealTimers();
    render(
      <ClipFeed label="Harbour" loading>
        {clip("Pier", <p>Six in the morning.</p>)}
        {clip("Fog")}
      </ClipFeed>,
    );
    await expectNoA11yViolations(document.body);
  });
});

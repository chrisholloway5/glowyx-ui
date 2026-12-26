import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import { MotionScopeContext, useMotionScope } from "../../hooks/use-motion-scope.js";
import { MediaText, type MediaTextProps } from "./media-text.js";

testEffectContract({
  slug: "media-text",
  render: (props) => (
    <MediaText image="/sea.jpg" motion="drift" {...props}>
      Harbour
    </MediaText>
  ),
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-media-text]") as HTMLElement;
const box = () => root().querySelector<HTMLElement>("[data-media-text-media]") as HTMLElement;
const layer = () => root().querySelector<HTMLElement>("[data-media-text-layer]") as HTMLElement;
const words = () => root().querySelector<HTMLElement>("[data-media-text-words]") as HTMLElement;
const see = (inView = true) => act(() => triggerIntersection(root(), inView));
const show = (props: MediaTextProps = {}) => {
  const view = render(<MediaText {...props}>Harbour</MediaText>);
  see();
  return view;
};
const own = (name: string) => root().style.getPropertyValue(`--glowyx-media-text-${name}`);

function setHidden(hidden: boolean) {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(hidden ? "hidden" : "visible");
  vi.spyOn(document, "hidden", "get").mockReturnValue(hidden);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
}

afterEach(() => {
  vi.restoreAllMocks();
});

/** What stands in `media`, and knows whether the page has been asked to stand still. */
const Light = () => <i data-testid="light">{String(useMotionScope()?.paused)}</i>;
const Ask = () => {
  const scope = useMotionScope();
  return <b data-testid="ask" onClickCapture={() => scope?.setPaused(false)} />;
};

describe("MediaText", () => {
  it("lays a picture behind the letters of ordinary text", () => {
    show({ image: "/sea.jpg" });
    expect(screen.getByText("Harbour")).toBe(words());
    expect(root()).toHaveClass("bg-clip-text", "inline-block");
    expect(root().style.backgroundImage).toContain('url("/sea.jpg")');
    expect(root().style.backgroundPosition).toBe("center center");
    expect(box()).toBeNull();
  });

  it("writes an address so that it can't end the rule it stands in", () => {
    show({ image: 'a").jpg' });
    expect(root().style.backgroundImage).toContain('url("a\\").jpg")');
  });

  it("paints the letters in the text's own colour until the picture is there", () => {
    const { rerender } = show({ image: "/sea.jpg" });
    expect(root().style.backgroundColor.toLowerCase()).toBe("currentcolor");
    rerender(
      <MediaText image="/sea.jpg" fallback="navy">
        Harbour
      </MediaText>,
    );
    expect(root().style.backgroundColor).toBe("navy");
    rerender(
      <MediaText media={<i />} fallback="navy">
        Harbour
      </MediaText>,
    );
    expect(box().style.backgroundColor).toBe("navy");
  });

  it("is plain text with neither a picture nor another element", () => {
    show();
    expect(root()).toHaveClass("glowyx");
    expect(root()).not.toHaveClass("bg-clip-text");
    expect(root()).not.toHaveClass("inline-block");
    expect(root().style.backgroundImage).toBe("");
    expect(root().querySelector("svg")).toBeNull();
  });

  it.each([
    ["a picture", { image: "/sea.jpg" }],
    [
      "an element",
      { media: <video aria-label="The sea" autoPlay muted tabIndex={0} title="Waves" /> },
    ],
    ["nothing", {}],
  ])("gives a heading its text as its name: %s", (_, props: MediaTextProps) => {
    render(
      <MediaText render={<h1 />} {...props}>
        Harbour
      </MediaText>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("Harbour");
  });

  it("cuts the letters out of a panel in the colour of the surface", () => {
    const { rerender } = show({ media: <i data-testid="light" /> });
    expect(layer()).toContainElement(screen.getByTestId("light"));
    expect(box()).toHaveAttribute("aria-hidden", "true");
    expect(box()).toHaveAttribute("inert");
    expect(words()).toHaveTextContent("Harbour");
    const id = root().querySelector("filter")?.id;
    expect(id).toBeTruthy();
    expect(words().style.filter.replace(/"/g, "")).toBe(`url(#${id})`);
    expect(own("panel")).toBe("var(--background, #fff)");
    rerender(
      <MediaText media={<i />} panel="card">
        Harbour
      </MediaText>,
    );
    expect(own("panel")).toBe("var(--card, #fff)");
  });

  it("gives each panel its own shape", () => {
    render(
      <>
        <MediaText media={<i />}>One</MediaText>
        <MediaText media={<i />}>Two</MediaText>
      </>,
    );
    const ids = [...document.querySelectorAll("filter")].map(({ id }) => id);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) expect(id).toMatch(/^[\w-]+$/);
  });

  it("takes `media` rather than `image` when there are both", () => {
    show({ image: "/sea.jpg", media: <i /> });
    expect(box()).not.toBeNull();
    expect(root().style.backgroundImage).toBe("");
  });

  it("stands still unless it is asked to move", () => {
    const { rerender } = show({ image: "/sea.jpg" });
    const drifting = () => document.querySelector("[data-media-text-drift]");
    expect(drifting()).toBeNull();
    rerender(
      <MediaText image="/sea.jpg" motion="drift">
        Harbour
      </MediaText>,
    );
    expect(drifting()).toBe(root());
    expect(own("duration")).toBe("24s");
    rerender(
      <MediaText media={<i />} motion="drift" duration={10}>
        Harbour
      </MediaText>,
    );
    expect(drifting()).toBe(layer());
    expect(own("duration")).toBe("10s");
    for (const duration of [0, -1, Number.NaN]) {
      rerender(
        <MediaText image="/sea.jpg" motion="drift" duration={duration}>
          Harbour
        </MediaText>,
      );
      expect(drifting()).toBeNull();
    }
  });

  it.each([
    ["center", "32% 32%", "68% 68%"],
    ["top", "32% 0%", "68% 18%"],
    ["left", "0% 32%", "18% 68%"],
    ["top left", "0% 0%", "18% 18%"],
    ["center right", "82% 32%", "100% 68%"],
    ["30% 90%", "12% 72%", "48% 100%"],
    ["20px bottom", "20px 82%", "20px 100%"],
    ["", "32% 32%", "68% 68%"],
  ])("drifts round position %j, and never past the edge", (position, from, to) => {
    show({ image: "/sea.jpg", motion: "drift", position });
    const plain = (value: string) => value.replace(/calc\((\S+) \+ -?0\.12em\)/g, "$1");
    expect(plain(own("from"))).toBe(from);
    expect(plain(own("to"))).toBe(to);
  });

  it("holds the drift when it is paused, off screen or in a hidden tab", () => {
    const { rerender } = render(<MediaText image="/sea.jpg" motion="drift" />);
    expect(root()).toHaveAttribute("data-paused", "");
    see();
    expect(root()).not.toHaveAttribute("data-paused");
    see(false);
    expect(root()).toHaveAttribute("data-paused", "");
    see();
    setHidden(true);
    expect(root()).toHaveAttribute("data-paused", "");
    setHidden(false);
    expect(root()).not.toHaveAttribute("data-paused");
    rerender(<MediaText image="/sea.jpg" motion="drift" paused />);
    expect(root()).toHaveAttribute("data-paused", "asked");
  });

  it("stops with the page, and stops the effects in `media` when it is paused itself", () => {
    const { rerender } = show({ media: <Light /> });
    const light = () => screen.getByTestId("light").textContent;
    expect(light()).toBe("false");
    rerender(
      <MediaText media={<Light />} paused>
        Harbour
      </MediaText>,
    );
    expect(light()).toBe("true");

    const setPaused = vi.fn();
    rerender(
      <MotionScopeContext.Provider value={{ paused: true, setPaused }}>
        <MediaText
          media={
            <>
              <Light />
              <Ask />
            </>
          }
        >
          Harbour
        </MediaText>
      </MotionScopeContext.Provider>,
    );
    expect(root()).toHaveAttribute("data-paused", "asked");
    expect(light()).toBe("true");
    // Whoever asks inside asks the page.
    fireEvent.click(screen.getByTestId("ask"));
    expect(setPaused).toHaveBeenCalledWith(false);
  });

  it("sends the finished text from the server, with a script or without", () => {
    const html = renderToString(
      <MediaText media={<video src="/sea.mp4" muted />} render={<h1 />}>
        Harbour
      </MediaText>,
    );
    expect(html).toContain("inert");
    expect(html).toMatch(/filter:url\(#glowyx-media-text-\w+\)/);
    expect(html).toContain("Harbour");
  });
});

describe("MediaText with a video", () => {
  /** Films in jsdom don't play: these two remember what they were told. */
  const playing = new WeakSet<HTMLMediaElement>();
  const calls: string[] = [];
  const film = () => root().querySelector("video") as HTMLVideoElement;
  /** What a browser does when a film begins or is stopped, whoever did it. */
  const begin = (one = film()) => {
    playing.add(one);
    fireEvent.play(one);
  };
  const stop = (one = film()) => {
    playing.delete(one);
    fireEvent.pause(one);
  };

  beforeEach(() => {
    calls.length = 0;
    const { prototype } = window.HTMLMediaElement;
    vi.spyOn(prototype, "paused", "get").mockImplementation(function (this: HTMLMediaElement) {
      return !playing.has(this);
    });
    vi.spyOn(prototype, "play").mockImplementation(function (this: HTMLMediaElement) {
      calls.push("play");
      begin(this as HTMLVideoElement);
      return Promise.resolve();
    });
    vi.spyOn(prototype, "pause").mockImplementation(function (this: HTMLMediaElement) {
      calls.push("pause");
      stop(this as HTMLVideoElement);
    });
    vi.spyOn(prototype, "load").mockImplementation(function (this: HTMLMediaElement) {
      calls.push("load");
      this.currentTime = 0;
      stop(this as HTMLVideoElement);
    });
  });

  it("plays it on screen alone, and in a visible tab", () => {
    render(<MediaText media={<video autoPlay muted />}>Harbour</MediaText>);
    expect(calls).toEqual([]);
    see();
    expect(film().paused).toBe(false);
    see(false);
    expect(film().paused).toBe(true);
    see();
    expect(film().paused).toBe(false);
    setHidden(true);
    expect(film().paused).toBe(true);
    setHidden(false);
    expect(film().paused).toBe(false);
    expect(calls).toEqual(["play", "pause", "play", "pause", "play"]);
  });

  it("holds it while it is paused", () => {
    const film1 = <video autoPlay muted />;
    const { rerender } = show({ media: film1 });
    rerender(
      <MediaText media={film1} paused>
        Harbour
      </MediaText>,
    );
    expect(film().paused).toBe(true);
    // Even when a script of the page starts it.
    begin();
    expect(film().paused).toBe(true);
    rerender(<MediaText media={film1}>Harbour</MediaText>);
    expect(film().paused).toBe(false);
  });

  it("starts nothing that didn't run", () => {
    show({ media: <video muted /> });
    see(false);
    see();
    expect(calls).toEqual([]);
    // Its owner starts it, and stops it again.
    begin();
    see(false);
    see();
    expect(film().paused).toBe(false);
    stop();
    see(false);
    see();
    expect(film().paused).toBe(true);
  });

  it("holds a film that begins by itself while nobody sees it", () => {
    render(<MediaText media={<video autoPlay muted />}>Harbour</MediaText>);
    begin();
    expect(film().paused).toBe(true);
    see();
    expect(film().paused).toBe(false);
  });

  it("isn't misled by news that comes late", () => {
    show({ media: <video autoPlay muted /> });
    see(false);
    see();
    // The browser tells of the stop when the film is on its way again.
    fireEvent.pause(film());
    see(false);
    see();
    expect(film().paused).toBe(false);
  });

  it("never lets it be heard, or fill the screen of a phone", () => {
    // biome-ignore lint/a11y/useMediaCaption: it is about the sound of a film that has one
    show({ media: <video autoPlay /> });
    expect(film().muted).toBe(true);
    expect(film().playsInline).toBe(true);
  });

  it("looks after a film that comes later", () => {
    const { rerender } = show({ media: <i /> });
    rerender(<MediaText media={<video autoPlay muted />}>Harbour</MediaText>);
    expect(film().paused).toBe(false);
  });

  it("survives a browser that refuses to play", async () => {
    vi.spyOn(window.HTMLMediaElement.prototype, "play").mockRejectedValue(new Error("no"));
    show({ media: <video autoPlay muted /> });
    await act(async () => {});
    expect(film().paused).toBe(true);
  });

  it("never plays it with reduced motion, and shows its poster", () => {
    setReducedMotion(true);
    render(<MediaText media={<video autoPlay muted poster="/sea.jpg" />}>Harbour</MediaText>);
    see();
    expect(calls).not.toContain("play");
    expect(film().autoplay).toBe(false);
    expect(calls.filter((call) => call === "load")).toHaveLength(1);
    act(() => setReducedMotion(false));
    expect(film().paused).toBe(false);

    // From somewhere in the film, back to the poster, once.
    film().currentTime = 4;
    calls.length = 0;
    act(() => setReducedMotion(true));
    see(false);
    see();
    expect(film().paused).toBe(true);
    expect(calls).toEqual(["pause", "load"]);
    act(() => setReducedMotion(false));
  });
});

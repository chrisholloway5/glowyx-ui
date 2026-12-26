import { act, fireEvent, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import { MotionScopeContext } from "../../hooks/use-motion-scope.js";
import { MediaBackdrop, type MediaBackdropProps } from "./media-backdrop.js";

testEffectContract({
  slug: "media-backdrop",
  decorative: true,
  render: (props) => <MediaBackdrop src="/sea.mp4" poster="/sea.jpg" {...props} />,
});

const root = () =>
  document.querySelector<HTMLElement>("[data-glowyx-media-backdrop]") as HTMLElement;
const film = () => root().querySelector("video");
const media = () => root().querySelector<HTMLElement>("[data-media-backdrop-media]") as HTMLElement;
const veil = () => root().querySelector<HTMLElement>("[data-media-backdrop-scrim]");
const see = (inView = true) => act(() => triggerIntersection(root(), inView));
const isShown = () => film()?.dataset.mediaBackdropFilm === "shown";

/** What each call of play() and pause() found. */
let calls: { name: "play" | "pause"; muted: boolean }[] = [];
let answer: () => Promise<void> | undefined;
const last = () => calls.at(-1)?.name;

beforeEach(() => {
  calls = [];
  answer = () => Promise.resolve();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    calls.push({ name: "play", muted: this.muted });
    return answer() as Promise<void>;
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    calls.push({ name: "pause", muted: this.muted });
  });
});
afterEach(() => vi.restoreAllMocks());

function show(props: MediaBackdropProps = {}) {
  const view = render(<MediaBackdrop src="/sea.mp4" poster="/sea.jpg" {...props} />);
  see();
  return view;
}

describe("MediaBackdrop", () => {
  it("sends the picture from the server, and says nothing of the film", () => {
    const html = renderToString(<MediaBackdrop src="/sea.mp4" poster="/sea.jpg" />);
    expect(html).toContain('src="/sea.jpg"');
    expect(html).not.toContain("/sea.mp4");
    expect(html).not.toContain("<video");
  });

  it("has no text for the picture, and fetches it late unless it stands at the top", () => {
    const { rerender } = show();
    const picture = () => root().querySelector("img");
    expect(picture()).toHaveAttribute("alt", "");
    expect(picture()).toHaveAttribute("loading", "lazy");
    rerender(<MediaBackdrop poster="/sea.jpg" load="eager" />);
    expect(picture()).not.toHaveAttribute("loading");
  });

  it("fetches the film when it comes near, silent, inline and in a loop", () => {
    render(<MediaBackdrop src="/sea.mp4" poster="/sea.jpg" />);
    expect(film()).toBeNull();
    see();
    expect(film()?.loop).toBe(true);
    expect(film()?.playsInline).toBe(true);
    expect(film()?.controls).toBe(false);
    expect(film()?.querySelector("source")).toHaveAttribute("src", "/sea.mp4");
    // Muted before it plays, or a phone refuses.
    expect(calls).toEqual([{ name: "play", muted: true }]);
  });

  it("fetches the film with the page when it is told to", () => {
    render(<MediaBackdrop src="/sea.mp4" load="eager" />);
    expect(film()).not.toBeNull();
    expect(calls).toEqual([{ name: "pause", muted: true }]);
    see();
    expect(last()).toBe("play");
  });

  it("offers every film in turn, and the plain one at the end", () => {
    show({
      sources: [
        { src: "/phone.mp4", media: "(max-width: 40rem)" },
        { src: "/sea.webm", type: "video/webm" },
      ],
    });
    const offered = [...(film()?.children ?? [])].map((source) =>
      ["src", "type", "media"].map((name) => source.getAttribute(name)),
    );
    expect(offered).toEqual([
      ["/phone.mp4", null, "(max-width: 40rem)"],
      ["/sea.webm", "video/webm", null],
      ["/sea.mp4", null, null],
    ]);
  });

  it("keeps the picture in front until the film runs", () => {
    show();
    expect(isShown()).toBe(false);
    fireEvent.loadedData(film() as HTMLVideoElement);
    expect(isShown()).toBe(false);
    fireEvent.playing(film() as HTMLVideoElement);
    expect(isShown()).toBe(true);
    expect(root().querySelector("img")).toHaveAttribute("src", "/sea.jpg");
  });

  it("keeps the picture and tells nobody when the browser refuses to play", async () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    const lost = vi.fn();
    process.on("unhandledRejection", lost);
    answer = () => Promise.reject(new DOMException("No", "NotAllowedError"));
    const onError = vi.fn();
    show({ onError });
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    process.off("unhandledRejection", lost);
    expect(isShown()).toBe(false);
    expect(lost).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(said).not.toHaveBeenCalled();
  });

  it("goes back to the picture when no film can be played, and says so once", () => {
    const onError = vi.fn();
    show({ sources: [{ src: "/sea.webm" }], onError });
    const [first, second] = film()?.children ?? [];
    fireEvent.error(first as Element);
    expect(onError).not.toHaveBeenCalled();
    fireEvent.error(second as Element);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]?.[0].type).toBe("error");
    expect(film()).toBeNull();
    expect(root().querySelector("img")).not.toBeNull();
  });

  it("goes back to the picture when a film breaks off", () => {
    const onError = vi.fn();
    show({ onError });
    fireEvent.playing(film() as HTMLVideoElement);
    fireEvent.error(film() as HTMLVideoElement);
    expect(film()).toBeNull();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("begins again with another film", () => {
    const { rerender } = show();
    const before = film();
    fireEvent.playing(before as HTMLVideoElement);
    rerender(<MediaBackdrop src="/sea.mp4" poster="/other.jpg" />);
    expect(film()).toBe(before);
    rerender(<MediaBackdrop src="/other.mp4" poster="/other.jpg" />);
    expect(film()).not.toBe(before);
    expect(isShown()).toBe(false);
    fireEvent.error(film()?.lastElementChild as Element);
    expect(film()).toBeNull();
    rerender(<MediaBackdrop src="/sea.mp4" poster="/other.jpg" />);
    expect(film()).not.toBeNull();
  });

  it("stops while nobody sees it and while it is told to, and goes on after that", () => {
    const { rerender } = show();
    expect(last()).toBe("play");
    see(false);
    expect(last()).toBe("pause");
    see();
    expect(last()).toBe("play");
    rerender(<MediaBackdrop src="/sea.mp4" poster="/sea.jpg" paused />);
    expect(last()).toBe("pause");
    expect(root()).toHaveAttribute("data-paused", "asked");
    rerender(<MediaBackdrop src="/sea.mp4" poster="/sea.jpg" />);
    expect(last()).toBe("play");
  });

  it("obeys the button for all of the page", () => {
    const scoped = (paused: boolean) => (
      <MotionScopeContext.Provider value={{ paused, setPaused: () => {} }}>
        <MediaBackdrop src="/sea.mp4" poster="/sea.jpg" />
      </MotionScopeContext.Provider>
    );
    const { rerender } = render(scoped(false));
    see();
    expect(last()).toBe("play");
    rerender(scoped(true));
    expect(last()).toBe("pause");
  });

  it("doesn't fetch a film that is stopped before it began", () => {
    const { rerender } = show({ paused: true });
    expect(film()).toBeNull();
    rerender(<MediaBackdrop src="/sea.mp4" poster="/sea.jpg" />);
    expect(film()).not.toBeNull();
  });

  it("doesn't fetch it with reduced motion, and drops it when that is turned on", () => {
    setReducedMotion(true);
    show({ load: "eager" });
    expect(film()).toBeNull();
    act(() => setReducedMotion(false));
    expect(film()).not.toBeNull();
    act(() => setReducedMotion(true));
    expect(film()).toBeNull();
  });

  it("doesn't fetch it for somebody who saves data", () => {
    Object.defineProperty(navigator, "connection", {
      value: { saveData: true },
      configurable: true,
    });
    show({ load: "eager" });
    expect(film()).toBeNull();
    Reflect.deleteProperty(navigator, "connection");
  });

  it("takes any picture in place of an address, with a film over it or none", () => {
    render(
      <MediaBackdrop
        poster="/sea.jpg"
        position="20% 0%"
        picture={
          <picture>
            <img src="/harbour.jpg" alt="" />
          </picture>
        }
      />,
    );
    see();
    expect(film()).toBeNull();
    expect([...root().querySelectorAll("img")].map((img) => img.getAttribute("src"))).toEqual([
      "/harbour.jpg",
    ]);
    expect(media().style.objectPosition).toBe("20% 0%");
  });

  it("lays the veil where it is told to, as thick as it is told to", () => {
    const { rerender } = show();
    expect(veil()?.dataset.mediaBackdropScrim).toBe("even");
    expect(veil()?.style.opacity).toBe("0.6");
    rerender(<MediaBackdrop poster="/sea.jpg" scrim="start" scrimStrength="strong" />);
    expect(veil()?.dataset.mediaBackdropScrim).toBe("start");
    expect(veil()?.style.opacity).toBe("0.85");
    rerender(<MediaBackdrop poster="/sea.jpg" scrim="none" />);
    expect(veil()).toBeNull();
  });

  it("prints a duotone from two inks over the picture, and none with the others", () => {
    const { rerender } = show({ treatment: "duotone" });
    const inks = () => root().querySelectorAll("[data-media-backdrop-ink]");
    expect(media().dataset.mediaBackdropMedia).toBe("duotone");
    expect(inks()).toHaveLength(2);
    rerender(<MediaBackdrop poster="/sea.jpg" treatment="muted" />);
    expect(media().dataset.mediaBackdropMedia).toBe("muted");
    expect(inks()).toHaveLength(0);
  });
});

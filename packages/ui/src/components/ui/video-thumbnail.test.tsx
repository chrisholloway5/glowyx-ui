import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { VideoThumbnail } from "./video-thumbnail.js";

const still = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
const root = (at = 0) =>
  document.querySelectorAll("[data-slot=video-thumbnail]")[at] as HTMLElement;
const clip = () => document.querySelector("video");
const enter = (element: HTMLElement, pointerType = "mouse") =>
  fireEvent.pointerEnter(element, { pointerType });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  const media = HTMLMediaElement.prototype;
  vi.spyOn(media, "play").mockResolvedValue(undefined);
  vi.spyOn(media, "pause").mockImplementation(() => {});
  vi.spyOn(media, "load").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("is one link named by title, length and state", () => {
  const { rerender } = render(
    <VideoThumbnail
      src={still}
      href="/first-cut"
      title="The first cut"
      duration={247}
      progress={0.5}
      locale="en"
    />,
  );
  const link = screen.getByRole("link", {
    name: "The first cut, 4 minutes 7 seconds, 50% watched",
  });
  expect(link).toHaveAttribute("href", "/first-cut");
  // The clock and the sign are for the eye.
  expect(screen.getByText("4:07").closest("[aria-hidden=true]")).not.toBeNull();
  rerender(<VideoThumbnail src={still} href="/a" title="The first cut" progress={0.96} />);
  expect(screen.getByRole("link", { name: "The first cut, Watched" })).toBeInTheDocument();
  expect(root()).toHaveAttribute("data-watched");
  rerender(
    <VideoThumbnail
      src={still}
      href="/a"
      title="Der Schnitt"
      status="locked"
      labels={{ locked: "Gesperrt" }}
    />,
  );
  expect(screen.getByRole("link", { name: "Der Schnitt, Gesperrt" })).toBeInTheDocument();
});

it.each([undefined, 0, Number.NaN, Number.POSITIVE_INFINITY])(
  "shows no length for %s",
  (duration) => {
    render(<VideoThumbnail src={still} href="/a" title="A film" duration={duration} />);
    expect(document.querySelector("[data-slot=video-thumbnail-duration]")).toBeNull();
    expect(screen.getByRole("link")).toHaveAccessibleName("A film");
  },
);

it("says live or when it comes, in place of a length", () => {
  const { rerender } = render(
    <VideoThumbnail src={still} href="/a" title="The launch" status="live" duration={60} />,
  );
  expect(screen.getByRole("link")).toHaveAccessibleName("The launch, Live");
  expect(screen.queryByText("1:00")).toBeNull();
  rerender(
    <VideoThumbnail
      src={still}
      href="/a"
      title="The launch"
      status="upcoming"
      statusLabel="Today, 18:00"
      playMark="always"
    />,
  );
  expect(screen.getByRole("link")).toHaveAccessibleName("The launch, Today, 18:00");
  // There is nothing to play yet.
  expect(document.querySelector("[data-slot=video-thumbnail-mark]")).toBeNull();
});

it("is a button without an address, and gives it all other props", () => {
  const onClick = vi.fn();
  const ref = createRef<HTMLElement>();
  render(<VideoThumbnail ref={ref} title="A film" className="w-40" onClick={onClick} id="film" />);
  const button = screen.getByRole("button", { name: "A film" });
  expect(button).toHaveAttribute("type", "button");
  expect(button).toHaveAttribute("id", "film");
  expect(ref.current).toBe(button);
  expect(root()).toHaveClass("w-40");
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
});

it("has its actions beside the link", () => {
  render(
    <VideoThumbnail
      href="/a"
      title="A film"
      actions={<button type="button">Watch later</button>}
    />,
  );
  expect(screen.getByRole("link")).not.toContainElement(
    screen.getByRole("button", { name: "Watch later" }),
  );
});

it("asks for no preview while a pointer crosses", () => {
  render(<VideoThumbnail href="/a" title="A film" preview={{ src: "/clip.mp4" }} />);
  expect(document.body.innerHTML).not.toContain("clip.mp4");
  enter(root());
  wait(250);
  fireEvent.pointerLeave(root());
  wait(1000);
  expect(clip()).toBeNull();
  enter(root());
  wait(300);
  expect(clip()).toHaveAttribute("src", "/clip.mp4");
  expect(clip()?.muted).toBe(true);
  expect(clip()).toHaveAttribute("playsinline");
});

it("runs the clip for six seconds, once", () => {
  render(<VideoThumbnail href="/a" title="A film" preview={{ src: "/clip.mp4" }} />);
  enter(root());
  wait(300);
  fireEvent.playing(clip() as HTMLVideoElement);
  wait(5900);
  expect(clip()).not.toBeNull();
  wait(200);
  expect(clip()).toBeNull();
  // The pointer is still there.
  wait(10_000);
  expect(clip()).toBeNull();
});

it("goes back to the still when the clip fails", () => {
  render(<VideoThumbnail href="/a" title="A film" preview={{ src: "/clip.mp4" }} />);
  enter(root());
  wait(300);
  fireEvent.error(clip() as HTMLVideoElement);
  expect(clip()).toBeNull();
});

it("goes back to the still when the browser refuses to play, but not when it only stops", async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play");
  const film = <VideoThumbnail href="/a" title="A film" preview={{ src: "/clip.mp4" }} />;
  play.mockRejectedValue(new DOMException("", "AbortError"));
  const { unmount } = render(film);
  enter(root());
  wait(300);
  await act(async () => {});
  expect(clip()).not.toBeNull();
  unmount();
  play.mockRejectedValue(new DOMException("", "NotAllowedError"));
  render(film);
  enter(root());
  wait(300);
  await act(async () => {});
  expect(clip()).toBeNull();
  expect(root()).not.toHaveAttribute("data-previewing");
});

it("stops when it is locked while it runs, and starts again only when asked", () => {
  const film = (status: "none" | "locked") => (
    <VideoThumbnail href="/a" title="A film" status={status} preview={{ src: "/clip.mp4" }} />
  );
  const { rerender } = render(film("none"));
  enter(root());
  wait(300);
  expect(clip()).not.toBeNull();
  rerender(film("locked"));
  expect(clip()).toBeNull();
  rerender(film("none"));
  wait(1000);
  expect(clip()).toBeNull();
  enter(root());
  wait(300);
  expect(clip()).not.toBeNull();
});

it("runs only one preview on a page", () => {
  render(
    <>
      <VideoThumbnail href="/a" title="One" preview={{ src: "/one.mp4" }} />
      <VideoThumbnail href="/b" title="Two" preview={{ src: "/two.mp4" }} />
    </>,
  );
  enter(root(0));
  wait(300);
  // The focus rests on one, the pointer on the other.
  enter(root(1));
  wait(300);
  expect(document.querySelectorAll("video")).toHaveLength(1);
  expect(clip()).toHaveAttribute("src", "/two.mp4");
});

it("has no preview with a finger, reduced motion, or for what can't be played", () => {
  const film = <VideoThumbnail href="/a" title="A film" preview={{ src: "/clip.mp4" }} />;
  const { rerender, unmount } = render(film);
  enter(root(), "touch");
  wait(500);
  expect(clip()).toBeNull();
  rerender(
    <VideoThumbnail href="/a" title="A film" status="locked" preview={{ src: "/clip.mp4" }} />,
  );
  enter(root());
  wait(500);
  expect(clip()).toBeNull();
  unmount();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("reduce"),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  render(film);
  enter(root());
  wait(500);
  expect(clip()).toBeNull();
});

it("shows stills from all over the video, one after the other", () => {
  const thumbnails = Array.from({ length: 12 }, (_, index) => ({
    id: String(index),
    start: index * 10,
    end: index * 10 + 10,
    text: `sheet.jpg#xywh=${index * 160},0,160,90`,
  }));
  render(
    <VideoThumbnail
      href="/a"
      title="A film"
      preview={{ thumbnails, count: 3, baseUrl: "/films/previews.vtt" }}
    />,
  );
  const shown = () =>
    document.querySelector<HTMLElement>("[data-slot=video-thumbnail-still]")?.style;
  enter(root());
  wait(300);
  expect(shown()?.backgroundImage).toContain("/films/sheet.jpg");
  const places = [];
  for (let turn = 0; turn < 3; turn++) {
    places.push(shown()?.backgroundPosition);
    wait(1000);
  }
  expect(places).toEqual(["-320px 0px", "-960px 0px", "-1600px 0px"]);
  expect(shown()).toBeUndefined();
});

it("is drawn whole by a server", () => {
  const html = renderToString(
    <VideoThumbnail src={still} href="/a" title="A film" duration={61} />,
  );
  expect(html).toContain("A film, 1 minute 1 second");
  expect(html).toContain("1:01");
});

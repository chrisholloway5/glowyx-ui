import { act, fireEvent, render } from "@testing-library/react";
import { Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { type MockAnimation, recordAnimate, setReducedMotion } from "../../../test/observers.js";
import { ImageTrail, type ImageTrailProps } from "./image-trail.js";

const images = ["/1.jpg", "/2.jpg", "/3.jpg"].map((src) => ({ src, alt: "A picture" }));

testEffectContract({
  slug: "image-trail",
  render: (props) => (
    <ImageTrail images={images} {...props}>
      <h2>Our work</h2>
    </ImageTrail>
  ),
});

describe("Image Trail", () => {
  let made: MockAnimation[];
  let loaded: (src: string) => boolean;
  beforeEach(() => {
    vi.useFakeTimers();
    made = recordAnimate();
    loaded = () => true;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 1000, 600),
    );
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(600);
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockImplementation(function (
      this: HTMLImageElement,
    ) {
      return loaded(this.getAttribute("src") ?? "") ? 400 : 0;
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const show = (props: Partial<ImageTrailProps> = {}) => {
    const { container, ...rest } = render(
      <ImageTrail images={images} {...props}>
        <h2>Our work</h2>
        <a href="/work">See all</a>
      </ImageTrail>,
    );
    const root = container.querySelector("[data-glowyx-image-trail]") as HTMLElement;
    return { root, container, ...rest };
  };
  const move = (el: Element, clientX: number, clientY = 100, pointerType = "mouse") => {
    fireEvent.pointerMove(el, { clientX, clientY, pointerType });
    act(() => void vi.advanceTimersByTime(20));
  };
  const places = () =>
    made.map(({ keyframes }) => {
      const [first] = keyframes as Keyframe[];
      return Number(/translate\(([\d.]+)px/.exec(String(first?.transform))?.[1]);
    });
  const sources = () => made.map(({ target }) => target.querySelector("img")?.getAttribute("src"));

  it("lays them at equal distances, however fast the hand is", () => {
    const { root } = show({ every: 100 });
    for (let x = 0; x <= 400; x += 25) move(root, x);
    expect(places()).toEqual([100, 200, 300, 400]);
    made.length = 0;
    move(root, 700);
    expect(places()).toEqual([500, 600, 700]);
  });

  it("takes the pictures in turn, or mixed but always in the same way", () => {
    const { root, unmount } = show({ every: 100 });
    move(root, 0);
    move(root, 400);
    expect(sources()).toEqual(["/1.jpg", "/2.jpg", "/3.jpg", "/1.jpg"]);
    unmount();
    const mixed = [0, 1].map(() => {
      made.length = 0;
      const { root, unmount } = show({ every: 100, order: "scattered", max: 6 });
      move(root, 0);
      move(root, 600);
      const got = sources();
      unmount();
      return got;
    });
    expect(mixed[0]).toEqual(mixed[1]);
    expect(mixed[0]).not.toEqual(["/1.jpg", "/2.jpg", "/3.jpg", "/1.jpg", "/2.jpg", "/3.jpg"]);
  });

  it("shows no more than `max` at once, and adds nothing to the page", () => {
    const { root } = show({ every: 100, max: 4 });
    move(root, 0);
    const before = root.querySelectorAll("*").length;
    for (let x = 100; x <= 900; x += 100) move(root, x);
    expect(made.filter(({ cancel }) => cancel?.mock.calls.length === 0)).toHaveLength(4);
    expect(root.querySelectorAll("*")).toHaveLength(before);
  });

  it("doesn't render while the pointer moves", () => {
    const onRender = vi.fn();
    const { container } = render(
      <Profiler id="trail" onRender={onRender}>
        <ImageTrail images={images}>Our work</ImageTrail>
      </Profiler>,
    );
    onRender.mockClear();
    const root = container.querySelector("[data-glowyx-image-trail]") as HTMLElement;
    move(root, 0);
    move(root, 900);
    expect(made.length).toBeGreaterThan(0);
    expect(onRender).not.toHaveBeenCalled();
  });

  it("passes over a picture that isn't there yet", () => {
    loaded = (src) => src !== "/2.jpg";
    const { root } = show({ every: 100 });
    move(root, 0);
    move(root, 300);
    expect(sources()).toEqual(["/1.jpg", "/3.jpg", "/1.jpg"]);
  });

  it("lays none while no picture is there", () => {
    loaded = () => false;
    const { root } = show({ every: 100 });
    move(root, 0);
    move(root, 900);
    expect(made).toHaveLength(0);
  });

  it("brings up three at most over one place in a second", () => {
    const { root } = show({ every: 20 });
    for (let i = 0; i < 40; i++) move(root, i % 2 ? 340 : 300);
    expect(made).toHaveLength(3);
    act(() => void vi.advanceTimersByTime(1000));
    move(root, 300);
    expect(made.length).toBeGreaterThan(3);
  });

  it("leaves no trail for a finger", () => {
    const { root } = show();
    move(root, 0, 100, "touch");
    move(root, 900, 100, "touch");
    expect(made).toHaveLength(0);
    expect(root.querySelector("[data-following]")).toBeNull();
  });

  it("lets the still ones go while a pointer is in it, and begins anew when it comes back", () => {
    const { root } = show({ every: 100 });
    expect(root.querySelectorAll('[data-image-trail-print="still"]')).toHaveLength(3);
    move(root, 50);
    expect(root.querySelector("[data-image-trail-layer]")).toHaveAttribute("data-following");
    fireEvent.pointerLeave(root, { pointerType: "mouse" });
    expect(root.querySelector("[data-following]")).toBeNull();
    move(root, 900);
    expect(made).toHaveLength(0);
  });

  it("keeps to the still ones with reduced motion", () => {
    setReducedMotion(true);
    const { root } = show();
    move(root, 0);
    move(root, 900);
    expect(made).toHaveLength(0);
    expect(root.querySelector("[data-following]")).toBeNull();
  });

  it("hides the pictures, or names them all in one sentence", () => {
    const { container, rerender } = render(<ImageTrail images={images}>Our work</ImageTrail>);
    const layer = container.querySelector("[data-image-trail-layer]");
    expect(layer).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
    rerender(
      <ImageTrail images={images} label="Chairs from our workshop">
        Our work
      </ImageTrail>,
    );
    expect(layer).toHaveAttribute("role", "img");
    expect(layer).toHaveAccessibleName("Chairs from our workshop");
    expect(layer).not.toHaveAttribute("aria-hidden");
  });

  it("keeps the keyboard out of what it leaves behind", () => {
    const { root } = show({
      images: undefined,
      items: [
        <a key="a" href="/a">
          A
        </a>,
      ],
    });
    const links = [...root.querySelectorAll('a[href="/a"]')];
    expect(links.length).toBeGreaterThan(1);
    for (const link of links) expect(link.closest("[inert]")).not.toBeNull();
  });

  it("keeps to three over one place whatever size it is given", () => {
    const { root } = show({ every: 20, size: Number.NaN });
    for (let i = 0; i < 40; i++) move(root, i % 2 ? 340 : 300);
    expect(made).toHaveLength(3);
  });

  it("takes anything instead of pictures", () => {
    const { root } = show({
      images: undefined,
      items: [<b key="a">A</b>, <b key="b">B</b>],
      every: 100,
    });
    move(root, 0);
    move(root, 200);
    expect(made.map(({ target }) => target.textContent)).toEqual(["A", "B"]);
  });

  it("draws nothing but its children for an empty list", () => {
    const { root } = show({ images: [] });
    move(root, 0);
    move(root, 900);
    expect(root.querySelector("[data-image-trail-layer]")).toBeNull();
    expect(root).toHaveTextContent("Our work");
  });
});

import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  setAnimations,
  setReducedMotion,
  triggerIntersection,
  triggerResize,
} from "../../../test/observers.js";
import { MotionScopeContext } from "../../hooks/use-motion-scope.js";
import { TextRing, type TextRingProps } from "./text-ring.js";

testEffectContract({
  slug: "text-ring",
  render: (props) => (
    <TextRing text="Open for work" {...props}>
      <b>24</b>
    </TextRing>
  ),
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-text-ring]") as HTMLElement;
const drawing = () => root().querySelector("[data-text-ring-letters]") as SVGSVGElement;
const texts = () => [...drawing().querySelectorAll("text")];
const see = (inView = true) => act(() => triggerIntersection(root(), inView));
const show = (props: Partial<TextRingProps> = {}) => {
  const view = render(<TextRing text="Open for work" {...props} />);
  see();
  return view;
};
/** The words on the ring, without the mark at its end. */
const words = () =>
  drawing()
    .textContent?.replace(/\u00a0/g, " ")
    .replace("\u200b", "");
const size = () => Number(texts()[0]?.getAttribute("font-size"));
/** In degrees clockwise from the top, or from the foot. */
const angles = () =>
  texts().map((text) => Number(/rotate\((\S+) /.exec(text.getAttribute("transform") ?? "")?.[1]));

describe("TextRing", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("is read once, however often it goes round", () => {
    show({ repeat: 3 });
    expect(words()).toBe("Open for work · Open for work · Open for work · ");
    expect(screen.getAllByText("Open for work")).toHaveLength(1);
    expect(drawing().closest("[aria-hidden=true]")).not.toBeNull();
    expect(screen.getByText("Open for work")).toHaveClass("sr-only");
  });

  it("names a link by its words, or by the caller's own", () => {
    const { rerender } = render(<TextRing text="Our loaves" render={<a href="#loaves" />} />);
    expect(screen.getByRole("link", { name: "Our loaves" })).toBe(root());
    rerender(<TextRing text="Our loaves" aria-label="Go on" render={<a href="#loaves" />} />);
    expect(screen.getByRole("link", { name: "Go on" })).toBe(root());
  });

  it("stretches the letters over exactly one circle, for every engine", () => {
    for (const reading of ["outside", "inside"] as const) {
      const { unmount } = show({ reading, repeat: 2 });
      const path = drawing().querySelector("path") as SVGPathElement;
      const radius = Number(/a([\d.]+) /.exec(path.getAttribute("d") ?? "")?.[1]);
      const text = drawing().querySelector("text");
      const along = drawing().querySelector("textPath");
      for (const one of [text, along]) {
        const length = Number(one?.getAttribute("textLength"));
        expect(Math.abs(length - 2 * Math.PI * radius)).toBeLessThan(0.4);
      }
      expect(along?.getAttribute("href")).toBe(`#${path.id}`);
      // One more mark, or the last gap would lack its share of the stretching.
      expect(along?.textContent?.endsWith("\u00a0\u200b")).toBe(true);
      unmount();
    }
  });

  it("fills the ring with as many repeats as make letters of a good size", () => {
    const repeats = (text: string, props: Partial<TextRingProps> = {}) => {
      const { unmount } = show({ text, ...props });
      const found = words()?.split(text).length ?? 0;
      unmount();
      return found - 1;
    };
    expect(repeats("Open for work")).toBe(2);
    expect(repeats("Open for work", { size: "lg" })).toBe(3);
    expect(repeats("New")).toBeGreaterThan(4);
    expect(repeats("The story of one chair from the forest to the table")).toBe(1);
    expect(repeats("Open for work", { repeat: 1 })).toBe(1);
  });

  it.each([
    [0, 1],
    [-4, 1],
    [2.4, 2],
    [Number.NaN, 1],
    [1000, 24],
  ])("takes repeat %s for %s", (repeat, expected) => {
    show({ text: "New", repeat });
    expect(words()?.match(/New/g)).toHaveLength(expected);
  });

  it("sets a short text once with open spacing, not with giant letters", () => {
    show({ text: "Hi", repeat: 1 });
    expect(size()).toBeLessThan(18);
  });

  it("makes letters smaller rather than laying them over each other", () => {
    const text = "W".repeat(60);
    show({ text });
    const around = Number(texts()[0]?.getAttribute("textLength"));
    expect(size() * 60).toBeLessThan(around);
  });

  // Fewer repeats, so that each letter has at least nine pixels.
  it("takes larger letters in a small ring", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(64);
    const { unmount } = show({ className: "size-16" });
    expect(words()?.match(/Open/g)).toHaveLength(1);
    expect(size() * (64 / 128)).toBeGreaterThanOrEqual(9);
    unmount();
    vi.restoreAllMocks();
    show();
    act(() => triggerResize(root(), 200, 200));
    expect(words()?.match(/Open/g)).toHaveLength(2);
  });

  it("keeps words whole whose letters hang together, in the order they are read", () => {
    show({ text: "متاح للعمل", repeat: 1 });
    expect(texts().map((text) => text.textContent)).toEqual(["متاح", "للعمل", "·"]);
    // Read from right to left the next word stands to the left.
    const [first = 0, second = 0, dot = 0] = angles();
    expect(first).toBeGreaterThan(0);
    expect(second).toBeLessThan(0);
    expect(dot).toBeLessThan(second);
    expect(drawing().querySelector("textPath")).toBeNull();
  });

  it("sets whole words of a script that runs from left to right the other way round", () => {
    const { rerender } = show({ text: "काम के", repeat: 1 });
    expect(angles()[0]).toBeLessThan(angles()[1] ?? 0);
    rerender(<TextRing text="काम के" repeat={1} reading="inside" />);
    expect(angles()[0]).toBeGreaterThan(angles()[1] ?? 0);
  });

  it("draws the finished ring on a server", () => {
    const html = renderToString(<TextRing text="Open for work" repeat={2} />);
    expect(html).toContain("textLength");
    expect(html.match(/Open\u00a0for\u00a0work/g)).toHaveLength(2);
  });

  it("is only its middle without a text, and has no light without a middle", () => {
    const { rerender } = render(
      <TextRing text="  ">
        <button type="button">Play</button>
      </TextRing>,
    );
    expect(drawing().childElementCount).toBe(0);
    expect(root().querySelector(".sr-only")).toBeNull();
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    rerender(<TextRing text="Open">{false}</TextRing>);
    expect(root().querySelector("[data-text-ring-middle]")).toBeNull();
  });

  it("keeps the ring that turns while its text changes", () => {
    const { rerender } = show();
    const before = drawing();
    rerender(<TextRing text="Closed until May" reading="inside" />);
    expect(drawing()).toBe(before);
  });

  it("lets clicks through, but as a link or when it waits for the pointer", () => {
    const classes = (props: Partial<TextRingProps>) => {
      const { unmount } = show(props);
      const found = root().className;
      unmount();
      return found;
    };
    expect(classes({})).toMatch(/(^| )pointer-events-none .*:is\(a,button\)\]:pointer-events-auto/);
    expect(classes({ spin: "hover" })).not.toMatch(/(^| )pointer-events-none /);
  });
});

describe("TextRing's motion", () => {
  const state = () => root().getAttribute("data-paused");

  it("turns on screen and in a visible tab only", () => {
    show();
    expect(root()).toHaveAttribute("data-spin", "always");
    expect(state()).toBeNull();
    see(false);
    expect(state()).toBe("");
    see();
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    fireEvent(document, new Event("visibilitychange"));
    expect(state()).toBe("");
    Reflect.deleteProperty(document, "visibilityState");
    fireEvent(document, new Event("visibilitychange"));
    expect(state()).toBeNull();
  });

  it.each([
    ["paused", { paused: true }],
    ["a duration of 0", { duration: 0 }],
    ["a duration below 0", { duration: -3 }],
    ["a duration that is no number", { duration: Number.NaN }],
    ["paused while it turns by scrolling", { paused: true, spin: "scroll" as const }],
  ])("is held by %s", (_, props) => {
    show(props);
    expect(state()).toBe("asked");
  });

  it("is held with the part of the page around it", () => {
    render(
      <MotionScopeContext.Provider value={{ paused: true, setPaused: () => {} }}>
        <TextRing text="Open for work" />
      </MotionScopeContext.Provider>,
    );
    see();
    expect(state()).toBe("asked");
  });

  it("writes its duration and its way", () => {
    show({ duration: 30, reverse: true });
    expect(root().style.getPropertyValue("--glowyx-text-ring-duration")).toBe("30s");
    expect(root().style.getPropertyValue("--glowyx-text-ring-way")).toBe("reverse");
  });

  describe("by hovering", () => {
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
      });
    });
    const pass = (ms: number) =>
      act(() => {
        for (let at = 0; at < ms; at += 16) vi.advanceTimersByTime(16);
      });
    const over = (type: string, pointerType = "mouse") =>
      act(() => {
        const event = new Event(type);
        Object.assign(event, { pointerType });
        root().dispatchEvent(event);
      });

    it("runs up under the pointer, and glides to rest after it", () => {
      const clock = { playbackRate: 1 } as CSSAnimation;
      setAnimations([clock]);
      show({ spin: "hover" });
      expect(state()).toBe("");
      over("pointerenter");
      expect(state()).toBeNull();
      expect(clock.playbackRate).toBeLessThan(0.01);
      pass(330);
      expect(clock.playbackRate).toBeGreaterThan(0.3);
      expect(clock.playbackRate).toBeLessThan(0.7);
      pass(600);
      expect(clock.playbackRate).toBe(1);

      over("pointerleave");
      expect(state()).toBeNull();
      pass(330);
      expect(clock.playbackRate).toBeGreaterThan(0.3);
      expect(clock.playbackRate).toBeLessThan(0.7);
      pass(600);
      expect(state()).toBe("");
    });

    it("doesn't take a finger for a pointer that stays", () => {
      show({ spin: "hover" });
      over("pointerenter", "touch");
      expect(state()).toBe("");
    });

    it("turns while the keyboard's focus is on it", () => {
      show({ spin: "hover", render: <a href="#x">.</a> });
      act(() => root().focus());
      expect(state()).toBeNull();
      act(() => root().blur());
      pass(700);
      expect(state()).toBe("");
    });

    it("stays still with reduced motion", () => {
      setReducedMotion(true);
      const clock = { playbackRate: 1 } as CSSAnimation;
      setAnimations([clock]);
      show({ spin: "hover" });
      over("pointerenter");
      pass(330);
      expect(clock.playbackRate).toBeLessThan(0.01);
    });

    it("has its full pace again when it no longer waits for the pointer", () => {
      const clock = { playbackRate: 1 } as CSSAnimation;
      setAnimations([clock]);
      const { rerender } = show({ spin: "hover" });
      expect(clock.playbackRate).toBeLessThan(0.01);
      rerender(<TextRing text="Open for work" />);
      expect(clock.playbackRate).toBe(1);
    });
  });

  describe("by scrolling", () => {
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
      });
      vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(1000);
      vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
        new DOMRect(),
      ] as unknown as DOMRectList);
      // Fixed to the window, where its own place says nothing.
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, 500, 128, 128),
      );
    });
    const scrollTo = (to: number) =>
      act(() => {
        document.documentElement.scrollTop = to;
        fireEvent.scroll(document);
        vi.advanceTimersByTime(16);
      });
    const turned = () => drawing().style.rotate;
    afterEach(() => {
      document.documentElement.scrollTop = 0;
    });

    it("turns with the page, both ways, from where it opens", () => {
      document.documentElement.scrollTop = 400;
      show({ spin: "scroll" });
      expect(turned()).toBe("0deg");
      // 18 seconds for a turn, at 40 pixels each.
      scrollTo(580);
      expect(turned()).toBe("90deg");
      scrollTo(220);
      expect(turned()).toBe("-90deg");
    });

    it("turns the other way, and stands while it is paused", () => {
      const { rerender } = show({ spin: "scroll", reverse: true, duration: 9 });
      scrollTo(90);
      expect(turned()).toBe("-90deg");
      const props = { text: "Open for work", spin: "scroll", reverse: true, duration: 9 } as const;
      rerender(<TextRing {...props} paused />);
      scrollTo(300);
      expect(turned()).toBe("-90deg");
      rerender(<TextRing {...props} />);
      scrollTo(390);
      expect(turned()).toBe("-180deg");
      rerender(<TextRing text="Open for work" spin="never" />);
      expect(turned()).toBe("");
    });

    it("stays where the server drew it with reduced motion", () => {
      setReducedMotion(true);
      show({ spin: "scroll" });
      scrollTo(300);
      expect(turned()).toBe("");
    });
  });
});

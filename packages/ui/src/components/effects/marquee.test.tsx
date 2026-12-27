import { act, fireEvent, render, screen } from "@testing-library/react";
import { createElement, type ReactNode, StrictMode } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, triggerIntersection, triggerResize } from "../../../test/observers.js";
import { Marquee, type MarqueeProps } from "./marquee.js";

const links = (
  <>
    <a href="#one">One</a>
    <a href="#two">Two</a>
  </>
);

testEffectContract({
  slug: "marquee",
  render: (props) => <Marquee {...props}>{links}</Marquee>,
  continuous: true,
});

/** What a layout would say: the row is `C` px wide and one group `W`, and the first has moved `left` px. */
const size = { C: 1000, W: 300, left: 0, scrollWidth: 1200 };
/** The CSS animation, as `getAnimations()` finds it. */
const track = { animationName: "glowyx-marquee-scroll", currentTime: 0, playbackRate: 1 };

describe("Marquee", () => {
  beforeEach(() => {
    Object.assign(size, { C: 1000, W: 300, left: 0, scrollWidth: 1200 });
    Object.assign(track, { currentTime: 0, playbackRate: 1 });
    setAnimations([track as Partial<CSSAnimation>]);
    // Not setImmediate, which act() needs.
    vi.useFakeTimers({
      toFake: [
        "setTimeout",
        "clearTimeout",
        "requestAnimationFrame",
        "cancelAnimationFrame",
        "performance",
      ],
    });
    vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(() => size.C);
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(() => size.scrollWidth);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      return this.hasAttribute("data-marquee-group")
        ? new DOMRect(size.left, 0, size.W, 20)
        : new DOMRect(0, 0, size.C, 20);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function show(props: MarqueeProps = {}, children: ReactNode = links) {
    const row = (next: MarqueeProps, inside: ReactNode) => (
      <Marquee data-testid="row" {...next}>
        {inside}
      </Marquee>
    );
    const { rerender, unmount } = render(row(props, children));
    const root = () => screen.getByTestId("row");
    const groups = () => [...root().querySelectorAll<HTMLElement>("[data-marquee-group]")];
    return {
      root,
      groups,
      copies: () => groups().slice(1),
      first: () => groups()[0] as HTMLElement,
      link: (i: number) => (groups()[0] as HTMLElement).querySelectorAll("a")[i] as HTMLElement,
      see: (on = true) => act(() => triggerIntersection(root(), on)),
      set: (next: MarqueeProps, inside = children) => rerender(row(next, inside)),
      unmount,
    };
  }
  /** Lets `ms` pass, a frame at a time. */
  const pass = (ms: number) =>
    act(() => {
      for (let at = 0; at < ms; at += 16) vi.advanceTimersByTime(16);
    });
  /** Lets the MutationObserver report. */
  const settle = () => act(async () => {});
  const variable = (el: HTMLElement, name: string) =>
    el.style.getPropertyValue(`--glowyx-marquee-${name}`);
  /** Decides what `:focus-visible` says about an element: jsdom matches it for all that script focuses. */
  function focusVisible(el: HTMLElement, visible: boolean) {
    vi.spyOn(el, "matches").mockImplementation((selector) =>
      selector === ":focus-visible" ? visible : Element.prototype.matches.call(el, selector),
    );
  }
  const rate = () => Number(track.playbackRate.toFixed(4));
  const loops = () => track.currentTime / 60_000;

  describe("the row", () => {
    it("is one to scroll by hand in the server's HTML, with one repeat that is out of reach", () => {
      const page = document.createElement("div");
      page.innerHTML = renderToString(<Marquee>{links}</Marquee>);
      const root = page.querySelector<HTMLElement>("[data-glowyx-marquee]");
      const groups = page.querySelectorAll("[data-marquee-group]");
      expect(groups).toHaveLength(2);
      expect(root).toHaveAttribute("data-still", "");
      expect(root).toHaveClass("overflow-x-auto");
      expect(root?.style.getPropertyValue("--glowyx-marquee-shift")).toBe("-50%");
      expect(groups[1]).toHaveAttribute("aria-hidden", "true");
      expect(groups[1]).toHaveAttribute("inert");
    });

    it("covers any width, and moves by one group exactly", () => {
      const { root, groups, first } = show();
      expect(groups()).toHaveLength(5);
      expect(variable(root(), "shift")).toBe("-20%");
      size.W = 600;
      act(() => triggerResize(root()));
      expect(groups()).toHaveLength(3);
      size.W = 1;
      act(() => triggerResize(first()));
      expect(groups()).toHaveLength(100);
      expect(variable(root(), "shift")).toBe("-1%");
    });

    it("changes nothing while it has no width", () => {
      const { root, groups } = show();
      size.W = 0;
      act(() => triggerResize(root()));
      expect(groups()).toHaveLength(5);
      expect(variable(root(), "shift")).toBe("-20%");
    });

    it("moves to the right in a right-to-left page", () => {
      const { root } = show({ style: { direction: "rtl" } });
      expect(variable(root(), "shift")).toBe("20%");
    });

    it.each([
      [-1, "0px", "0px"],
      [2000, "1000px", "1000px"],
      [Number.NaN, "48px", "64px"],
      [undefined, "var(--glowyx-marquee-gap,48px)", "64px"],
    ])("holds gap and fade in their range: %s", (value, gap, fade) => {
      const { root } = show({ gap: value, fade: value });
      expect(variable(root(), "space")).toBe(gap);
      expect(variable(root(), "fade")).toBe(fade);
    });

    it("shows every item once, wrapped, under reduced motion", () => {
      const { root, first, copies } = show();
      expect(root()).toHaveClass("motion-reduce:overflow-visible");
      expect(first()).toHaveClass("motion-reduce:flex-wrap", "motion-reduce:w-full");
      for (const copy of copies()) expect(copy).toHaveClass("motion-reduce:hidden", "select-none");
      const css = renderToString(<Marquee />);
      const moving = css.indexOf("animation:glowyx-marquee-scroll");
      const query = css.indexOf("@media (prefers-reduced-motion: no-preference){");
      expect(query).toBeGreaterThan(-1);
      expect(moving).toBeGreaterThan(query);
    });

    it("keeps a tabIndex of the caller's own while it runs", () => {
      const { root } = show({ tabIndex: -1 });
      expect(root()).toHaveAttribute("tabindex", "-1");
    });
  });

  describe("the repeats", () => {
    it("are nothing to assistive tech and Tab, and work with a mouse", async () => {
      const onClick = vi.fn();
      const item = (
        <button type="button" onClick={onClick}>
          One
        </button>
      );
      const { copies, set } = show({}, item);
      expect(screen.getAllByRole("button")).toHaveLength(1);
      await settle();
      for (const copy of copies()) {
        expect(copy).toHaveAttribute("aria-hidden", "true");
        expect(copy).not.toHaveAttribute("inert");
      }
      fireEvent.click(copies()[1]?.querySelector("button") as HTMLElement);
      expect(onClick).toHaveBeenCalledTimes(1);
      set(
        {},
        <>
          {item}
          <button type="button">New</button>
        </>,
      );
      await settle();
      const reachable = copies().flatMap((copy) =>
        [...copy.querySelectorAll<HTMLElement>("*")].filter((el) => el.tabIndex >= 0),
      );
      expect(reachable).toEqual([]);
    });

    it.each([
      ["an iframe", <iframe key="0" title="Map" />],
      // biome-ignore lint/a11y/useMediaCaption: nothing plays
      ["a video with controls", <video key="0" controls />],
      [
        "text to edit",
        <p key="0" contentEditable suppressContentEditableWarning>
          Edit
        </p>,
      ],
      ["a custom element", createElement("x-map", { key: "0" })],
    ])("stay inert with %s in them, which tabIndex can't silence", async (_, item) => {
      const said = vi.spyOn(console, "error");
      const { copies, set } = show({}, item);
      await settle();
      expect(copies().filter((copy) => !copy.hasAttribute("inert"))).toEqual([]);
      set({}, links);
      await settle();
      expect(copies().filter((copy) => copy.hasAttribute("inert"))).toEqual([]);
      expect(said).not.toHaveBeenCalled();
    });

    it("hand focus on to the same link in the first group", async () => {
      const { copies, link } = show();
      await settle();
      const twin = copies()[1]?.querySelectorAll("a")[1] as HTMLElement;
      act(() => twin.focus());
      expect(link(1)).toHaveFocus();
    });

    it("stay out of Tab in StrictMode, and in another element from render", async () => {
      const row = (props: MarqueeProps) => (
        <StrictMode>
          <Marquee {...props}>{links}</Marquee>
        </StrictMode>
      );
      const { container, rerender } = render(row({}));
      rerender(row({ render: <section /> }));
      await settle();
      const found = [...container.querySelectorAll<HTMLElement>("section [data-marquee-copy] a")];
      expect(found.length).toBeGreaterThan(0);
      expect(found.filter((el) => el.tabIndex >= 0)).toEqual([]);
      expect(container.querySelector("[inert]")).toBeNull();
    });
  });

  // One group is 300 px and a loop 60 s, so 40 px a second is a rate of 8.
  describe("the pace", () => {
    it("glides up to 40 pixels a second, whatever the row holds", () => {
      const { root, first, see } = show();
      see();
      expect(root()).not.toHaveAttribute("data-paused");
      pass(100);
      expect(rate()).toBeGreaterThan(0);
      expect(rate()).toBeLessThan(4);
      pass(700);
      expect(rate()).toBe(8);
      size.W = 600;
      act(() => triggerResize(first()));
      expect(rate()).toBe(4);
    });

    it("takes a new speed without moving", () => {
      const { see, set } = show();
      see();
      pass(800);
      track.currentTime = 12_345;
      set({ speed: 2 });
      expect(rate()).toBe(16);
      expect(track.currentTime).toBe(12_345);
    });

    it("glides to a stop under a mouse, and picks up again; touch does nothing", () => {
      const { root, see } = show();
      see();
      pass(800);
      fireEvent.pointerEnter(root(), { pointerType: "touch" });
      pass(600);
      expect(root()).not.toHaveAttribute("data-paused");
      expect(rate()).toBe(8);
      fireEvent.pointerEnter(root(), { pointerType: "mouse" });
      pass(200);
      expect(root()).not.toHaveAttribute("data-paused");
      expect(rate()).toBeLessThan(8);
      pass(400);
      expect(root()).toHaveAttribute("data-paused", "");
      expect(track.playbackRate).toBeGreaterThan(0);
      expect(vi.getTimerCount()).toBe(0);
      fireEvent.pointerLeave(root(), { pointerType: "mouse" });
      expect(root()).not.toHaveAttribute("data-paused");
      pass(800);
      expect(rate()).toBe(8);
      expect(vi.getTimerCount()).toBe(0);
    });

    it("turns round half-way from the pace it has", () => {
      const { root, see } = show();
      see();
      pass(800);
      fireEvent.pointerEnter(root(), { pointerType: "mouse" });
      pass(200);
      const before = rate();
      expect(before).toBeGreaterThan(2);
      fireEvent.pointerLeave(root(), { pointerType: "mouse" });
      pass(64);
      expect(rate()).toBeGreaterThan(before);
      pass(600);
      expect(rate()).toBe(8);
    });

    it("runs backwards with reverse, and turns on the spot", () => {
      const { root, set } = show();
      expect(variable(root(), "direction")).toBe("normal");
      track.currentTime = 3.25 * 60_000;
      set({ reverse: true });
      expect(variable(root(), "direction")).toBe("reverse");
      expect(loops()).toBeCloseTo(3.75, 4);
    });

    it("takes no notice of a pointer over what an item draws elsewhere on the page", () => {
      const { root, see } = show(
        {},
        <span>
          One
          {createPortal(<p>Elsewhere</p>, document.body)}
        </span>,
      );
      see();
      pass(800);
      fireEvent.pointerEnter(screen.getAllByText("Elsewhere")[0] as HTMLElement, {
        pointerType: "mouse",
      });
      pass(600);
      expect(root()).not.toHaveAttribute("data-paused");
    });

    it("forgets a pointer that was over an element React has replaced", () => {
      const { root, see, set } = show();
      see();
      fireEvent.pointerEnter(root(), { pointerType: "mouse" });
      expect(root()).toHaveAttribute("data-paused", "");
      set({ render: <section /> });
      see();
      expect(root()).not.toHaveAttribute("data-paused");
    });
  });

  describe("the keyboard", () => {
    it("takes the focus back from a repeat after a key press, and stands still", async () => {
      const { copies, link, root, see } = show();
      see();
      pass(800);
      await settle();
      const twin = copies()[1]?.querySelectorAll("a")[1] as HTMLElement;
      focusVisible(twin, true);
      focusVisible(link(1), true);
      act(() => twin.focus());
      expect(link(1)).toHaveFocus();
      expect(root()).toHaveAttribute("data-paused", "");
    });

    it("stops at once for visible focus, and goes on when it leaves", () => {
      const { link, root, see } = show();
      see();
      pass(800);
      focusVisible(link(0), true);
      act(() => link(0).focus());
      expect(root()).toHaveAttribute("data-paused", "");
      act(() => link(0).blur());
      expect(root()).not.toHaveAttribute("data-paused");
    });

    it("stops at once for visible focus while it glides to a stop under the mouse", () => {
      const { link, root, see } = show();
      see();
      pass(800);
      fireEvent.pointerEnter(root(), { pointerType: "mouse" });
      pass(100);
      focusVisible(link(0), true);
      act(() => link(0).focus());
      expect(root()).toHaveAttribute("data-paused", "");
      act(() => link(0).blur());
      // The mouse is still there.
      expect(root()).toHaveAttribute("data-paused", "");
    });

    it("goes on after a click on another link, whose focus shows no ring", () => {
      const { link, root, see } = show();
      see();
      pass(800);
      focusVisible(link(0), true);
      focusVisible(link(1), false);
      act(() => link(0).focus());
      expect(root()).toHaveAttribute("data-paused", "");
      act(() => link(1).focus());
      expect(root()).not.toHaveAttribute("data-paused");
    });

    it("goes on when the focused item is taken away", async () => {
      const { link, root, see, set } = show();
      see();
      pass(800);
      focusVisible(link(1), true);
      act(() => link(1).focus());
      expect(root()).toHaveAttribute("data-paused", "");
      set({}, <a href="#one">One</a>);
      await settle();
      expect(root()).not.toHaveAttribute("data-paused");
    });

    it("draws its own ring at full strength", () => {
      expect(show().root()).toHaveClass("focus-visible:outline-3", "focus-visible:outline-ring");
    });
  });

  describe("while it is paused", () => {
    it.each([{ paused: true }, { speed: 0 }])("is a row to scroll by hand: %o", (props) => {
      const { root, groups, set } = show(props);
      expect(root()).toHaveAttribute("data-still", "hand");
      expect(root()).toHaveAttribute("data-paused", "asked");
      expect(root()).toHaveClass("overflow-x-auto");
      expect(groups()).toHaveLength(4);
      set({});
      expect(root()).not.toHaveAttribute("data-still");
      expect(root()).toHaveClass("overflow-x-clip");
      expect(groups()).toHaveLength(5);
    });

    it("stays where it stopped, and goes on from where it was scrolled", () => {
      const scrollTo = vi.fn();
      Object.defineProperty(Element.prototype, "scrollTo", { value: scrollTo, configurable: true });
      const { set } = show();
      size.left = -120;
      set({ paused: true });
      expect(scrollTo.mock.calls.at(-1)).toEqual([{ left: 120, behavior: "instant" }]);
      size.left = -210;
      set({});
      expect(loops()).toBeCloseTo(0.7, 4);
      set({ reverse: true });
      set({ reverse: true, paused: true });
      set({ reverse: true });
      expect(loops()).toBeCloseTo(0.3, 4);
      Reflect.deleteProperty(Element.prototype, "scrollTo");
    });

    it("waits for the pointer to leave when it is resumed under it", () => {
      const { root, see, set } = show({ paused: true });
      see();
      fireEvent.pointerEnter(root(), { pointerType: "mouse" });
      set({});
      pass(800);
      expect(root()).toHaveAttribute("data-paused", "");
      fireEvent.pointerLeave(root(), { pointerType: "mouse" });
      pass(800);
      expect(rate()).toBe(8);
    });

    it("keeps the repeats somebody has scrolled to, in a resize", () => {
      const { root, groups } = show({ paused: true });
      expect(groups()).toHaveLength(4);
      vi.spyOn(root(), "scrollLeft", "get").mockReturnValue(700);
      act(() => triggerResize(root()));
      expect(groups()).toHaveLength(6);
    });

    it("adds no repeat when it is scrolled to its end, whatever the browser rounds", () => {
      const { root, groups } = show({ paused: true });
      vi.spyOn(root(), "scrollLeft", "get").mockReturnValue(200.4);
      act(() => triggerResize(root()));
      expect(groups()).toHaveLength(4);
    });

    it("is a Tab stop only when it scrolls and nothing in it takes focus", () => {
      const { root, set } = show({ paused: true }, <p>Words</p>);
      expect(root()).toHaveAttribute("tabindex", "0");
      set(
        { paused: true },
        <button type="button" disabled>
          Off
        </button>,
      );
      act(() => triggerResize(root()));
      expect(root()).toHaveAttribute("tabindex", "0");
      set({ paused: true }, links);
      act(() => triggerResize(root()));
      expect(root()).toHaveAttribute("tabindex", "-1");
      set({});
      expect(root()).not.toHaveAttribute("tabindex");
    });

    it("is still an empty strip without children", () => {
      size.W = 0;
      const { root, first } = show({ paused: true }, null);
      expect(root()).toHaveAttribute("data-still", "hand");
      expect(first()).toBeEmptyDOMElement();
    });
  });
});

describe("a column", () => {
  /** What a layout would say: the column is `C` px high, or as high as its items, and one group `H`. */
  const column = { C: 400 as number | "items", H: 300, top: 0 };

  beforeEach(() => {
    Object.assign(column, { C: 400, H: 300, top: 0 });
    Object.assign(track, { currentTime: 0, playbackRate: 1 });
    setAnimations([track as Partial<CSSAnimation>]);
    vi.useFakeTimers({
      toFake: [
        "setTimeout",
        "clearTimeout",
        "requestAnimationFrame",
        "cancelAnimationFrame",
        "performance",
      ],
    });
    vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(function (this: Element) {
      if (typeof column.C === "number") return column.C;
      const { contain } = (this as HTMLElement).style;
      const empty = contain === "size" || this.classList.contains("[contain:size]");
      return empty ? 0 : column.H * this.querySelectorAll("[data-marquee-group]").length;
    });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      return this.hasAttribute("data-marquee-group")
        ? new DOMRect(0, column.top, 200, column.H)
        : new DOMRect(0, 0, 200, 400);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const col = (props: MarqueeProps = {}) => (
    <Marquee data-testid="column" orientation="vertical" {...props}>
      {links}
    </Marquee>
  );
  const root = () => screen.getByTestId("column");
  const groups = () => root().querySelectorAll("[data-marquee-group]").length;
  const climb = () => root().style.getPropertyValue("--glowyx-marquee-climb");

  it("is sent with its items once, to scroll by hand", () => {
    const page = document.createElement("div");
    page.innerHTML = renderToString(col());
    expect(page.querySelectorAll("[data-marquee-group]")).toHaveLength(1);
    expect(page.querySelector("[data-glowyx-marquee]")).toHaveClass("overflow-y-auto");
  });

  it("covers its height and no more, and moves up by one group exactly", () => {
    const { rerender } = render(col());
    expect(groups()).toBe(3);
    expect(climb()).toBe(`${-100 / 3}%`);
    expect(root().style.getPropertyValue("--glowyx-marquee-shift")).toBe("0%");
    expect(root()).toHaveClass("[contain:size]", "overflow-y-clip");
    column.C = 700;
    act(() => triggerResize(root()));
    expect(groups()).toBe(4);
    rerender(col({ reverse: true }));
    expect(root().style.getPropertyValue("--glowyx-marquee-direction")).toBe("reverse");
  });

  it("goes 40 pixels a second", () => {
    render(col());
    act(() => triggerIntersection(root(), true));
    act(() => {
      for (let at = 0; at < 800; at += 16) vi.advanceTimersByTime(16);
    });
    expect(track.playbackRate).toBeCloseTo(8, 4);
  });

  it("stands still with its items once, and says why, while it has no height", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    column.C = "items";
    render(col(), { wrapper: StrictMode });
    act(() => triggerIntersection(root(), true));
    expect(groups()).toBe(1);
    expect(root()).toHaveAttribute("data-still", "hand");
    expect(root()).toHaveAttribute("data-paused", "");
    expect(root()).not.toHaveClass("[contain:size]");
    expect(root().style.contain).toBe("");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("h-96");
    // It starts as soon as it gets one.
    column.C = 400;
    act(() => triggerResize(root()));
    expect(groups()).toBe(3);
    expect(root()).not.toHaveAttribute("data-still");
    expect(root()).not.toHaveAttribute("data-paused");
  });

  it("says nothing about a height while it is hidden", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    Object.assign(column, { C: 0, H: 0 });
    render(col());
    expect(warn).not.toHaveBeenCalled();
  });

  it("is scrolled up and down by hand while paused, from where it stopped", () => {
    const scrollTo = vi.fn();
    Object.defineProperty(Element.prototype, "scrollTo", { value: scrollTo, configurable: true });
    const { rerender } = render(col());
    column.top = -120;
    rerender(col({ paused: true }));
    expect(scrollTo.mock.calls.at(-1)).toEqual([{ top: 120, behavior: "instant" }]);
    expect(root()).toHaveClass("overflow-y-auto", "[contain:size]");
    column.top = -210;
    rerender(col());
    expect(track.currentTime / 60_000).toBeCloseTo(0.7, 4);
    Reflect.deleteProperty(Element.prototype, "scrollTo");
  });

  it("starts from the beginning when a row becomes a column", () => {
    const { rerender } = render(col({ orientation: "horizontal" }));
    const row = root();
    rerender(col());
    expect(root()).not.toBe(row);
    expect(root()).toHaveAttribute("data-orientation", "vertical");
  });

  it("is a wall in columns under reduced motion, as high as it needs", () => {
    render(col());
    expect(root()).toHaveClass("motion-reduce:h-auto!", "motion-reduce:[contain:none]!");
    expect(root().querySelector("[data-marquee-group]")).toHaveClass("motion-reduce:grid");
  });
});

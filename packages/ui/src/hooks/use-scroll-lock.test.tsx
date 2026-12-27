import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseScrollLockOptions, useScrollLock } from "./use-scroll-lock.js";

const root = document.documentElement;
const isLocked = () => getComputedStyle(document.body).overflow === "hidden";

function Lock({ active, ...options }: { active?: boolean } & UseScrollLockOptions) {
  useScrollLock(active, options);
  return null;
}

function Box({ shown = true, active = true }: { shown?: boolean; active?: boolean }) {
  const target = useRef<HTMLDivElement>(null);
  useScrollLock(active, { target });
  return shown ? <div ref={target} data-testid="box" /> : null;
}

/** As wide as the window less its scrollbar. */
const withBar = (width: number) =>
  vi.spyOn(root, "clientWidth", "get").mockReturnValue(window.innerWidth - width);

beforeEach(() => {
  withBar(15);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe("useScrollLock", () => {
  it("frees the page when the last one lets go, in either order", () => {
    for (const first of ["a", "b"]) {
      const { rerender, unmount } = render([<Lock key="a" />, <Lock key="b" />]);
      expect(isLocked()).toBe(true);
      rerender([<Lock key={first} />]);
      expect(isLocked()).toBe(true);
      rerender([]);
      expect(isLocked()).toBe(false);
      expect(root.getAttributeNames().join()).not.toContain("glowyx");
      unmount();
    }
  });

  it("writes no inline style", () => {
    render(<Lock />);
    expect(root.style.length + document.body.style.length).toBe(0);
  });

  it("locks and frees with its argument, also in StrictMode", () => {
    const { rerender, unmount } = render(<Lock active={false} />, { wrapper: StrictMode });
    expect(isLocked()).toBe(false);
    rerender(<Lock />);
    expect(isLocked()).toBe(true);
    rerender(<Lock active={false} />);
    expect(isLocked()).toBe(false);
    rerender(<Lock />);
    unmount();
    expect(isLocked()).toBe(false);
  });

  it("holds the scrollbar's place only where there was one, and only when asked to", () => {
    const gutter = () => root.hasAttribute("data-glowyx-scroll-gutter");
    const { rerender, unmount } = render(<Lock />);
    expect(gutter()).toBe(true);
    rerender(<Lock keepGutter={false} />);
    expect(gutter()).toBe(false);
    unmount();
    withBar(0);
    render(<Lock />);
    expect(gutter()).toBe(false);
  });

  it("holds the place with a padding where the browser keeps none, for as long as one asks for it", () => {
    vi.spyOn(root, "offsetWidth", "get").mockImplementation(() =>
      root.hasAttribute("data-glowyx-scroll-locked") ? 1024 : 1009,
    );
    root.style.paddingRight = "10px";
    const padding = () => getComputedStyle(root).paddingRight;
    const { rerender, unmount } = render([<Lock key="a" />, <Lock key="b" />]);
    expect(root.style.getPropertyValue("--glowyx-scroll-room")).toBe("25px");
    expect(root.getAttribute("data-glowyx-scroll-room")).toBe("right");
    rerender([<Lock key="b" />]);
    expect(root.getAttribute("data-glowyx-scroll-room")).toBe("right");
    rerender([<Lock key="b" keepGutter={false} />]);
    expect(isLocked()).toBe(true);
    expect(root.getAttributeNames().join()).not.toContain("room");
    expect(padding()).toBe("10px");
    unmount();
    expect(root.getAttribute("style")).toBe("padding-right: 10px;");
    root.removeAttribute("style");
  });

  it("locks html where the page gave that an overflow", () => {
    root.style.overflowY = "scroll";
    render(<Lock />);
    expect(getComputedStyle(root).overflow).toBe("hidden");
    expect(isLocked()).toBe(false);
    root.style.overflowY = "";
  });

  it("locks body as well where html and body both have an overflow, and so body scrolls", () => {
    root.style.overflowY = "auto";
    document.body.style.overflowY = "auto";
    const { rerender } = render([<Lock key="a" />, <Lock key="b" />]);
    expect(getComputedStyle(root).overflow).toBe("hidden");
    expect(isLocked()).toBe(true);
    rerender([<Lock key="a" />]);
    expect(isLocked()).toBe(true);
    rerender([]);
    expect(isLocked()).toBe(false);
    expect(document.body.getAttributeNames().join()).not.toContain("glowyx");
    root.style.overflowY = "";
    document.body.style.overflowY = "";
  });

  it("leaves body alone where only a Dialog gave it an overflow", () => {
    root.setAttribute("data-base-ui-scroll-locked", "");
    root.style.overflowY = "hidden";
    document.body.style.overflowY = "hidden";
    render(<Lock />);
    expect(document.body.getAttributeNames().join()).not.toContain("glowyx");
    root.removeAttribute("data-base-ui-scroll-locked");
    root.style.overflowY = "";
    document.body.style.overflowY = "";
  });

  it("locks one box and never the page, also when the box comes later", () => {
    const { rerender } = render(<Box shown={false} />);
    expect(isLocked()).toBe(false);
    rerender(<Box />);
    const box = screen.getByTestId("box");
    expect(getComputedStyle(box).overflow).toBe("hidden");
    expect(isLocked()).toBe(false);
    rerender(<Box active={false} />);
    expect(getComputedStyle(box).overflow).not.toBe("hidden");
  });

  it("does nothing on a server", () => {
    expect(renderToString(<Lock />)).toBe("");
  });

  describe("on an iPhone", () => {
    const room = (element: Element, height: number, inner: number, top = 0) => {
      vi.spyOn(element, "clientHeight", "get").mockReturnValue(height);
      vi.spyOn(element, "scrollHeight", "get").mockReturnValue(inner);
      element.scrollTop = top;
    };
    /** Whether the browser may still scroll by a drag of the finger from 100 to `to`. */
    const drag = (element: Element, to: number, fingers = 1) => {
      const at = (clientY: number) => ({
        touches: Array.from({ length: fingers }, () => ({ clientX: 5, clientY })),
      });
      fireEvent.touchStart(element, at(100));
      return fireEvent.touchMove(element, { ...at(to), cancelable: true });
    };

    beforeEach(() => {
      vi.stubGlobal("CSS", { supports: (name: string) => name === "-webkit-touch-callout" });
    });

    it("holds a drag that scrolls nothing inside, and lets the others be", () => {
      const { unmount } = render(
        <>
          <Lock />
          <div data-testid="panel" style={{ overflowY: "auto" }}>
            <p>Long text</p>
          </div>
          <p>Page</p>
          <input type="range" />
        </>,
      );
      const words = screen.getByText("Long text");
      room(screen.getByTestId("panel"), 100, 300);
      expect(drag(screen.getByText("Page"), 60)).toBe(false);
      expect(drag(words, 60)).toBe(true);
      // At its top already: the page behind would take it.
      expect(drag(words, 140)).toBe(false);
      room(screen.getByTestId("panel"), 100, 300, 200);
      expect(drag(words, 140)).toBe(true);
      expect(drag(words, 60)).toBe(false);
      expect(drag(screen.getByRole("slider"), 60)).toBe(true);
      act(unmount);
      expect(drag(document.body, 60)).toBe(true);
    });

    it("never holds two fingers, which zoom", () => {
      render(<Lock />);
      expect(drag(document.body, 60, 2)).toBe(true);
    });
  });
});

import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  type MockAnimation,
  recordAnimate,
  setReducedMotion,
  triggerResize,
} from "../../../test/observers.js";
import {
  CurtainReveal,
  CurtainRevealBack,
  CurtainRevealFront,
  type CurtainRevealProps,
} from "./curtain-reveal.js";

testEffectContract({
  slug: "curtain-reveal",
  render: (props) => (
    <CurtainReveal {...props}>
      <CurtainRevealFront>The page</CurtainRevealFront>
      <CurtainRevealBack>The footer</CurtainRevealBack>
    </CurtainReveal>
  ),
});

/** A panel of 400px. The whole begins at its top and is 1,000px high, 300 of them the back. */
let back: number;
let size: number;
let barrier: string;
let made: MockAnimation[];

const Panel = (props: CurtainRevealProps) => (
  <div data-testid="panel" style={{ overflowY: "scroll" }}>
    <CurtainReveal data-testid="whole" {...props}>
      {props.at === "top" && <CurtainRevealBack data-testid="back">Under it</CurtainRevealBack>}
      <CurtainRevealFront data-testid="front">Over it</CurtainRevealFront>
      {props.at !== "top" && (
        <CurtainRevealBack data-testid="back">
          Under it <button type="button">A link</button>
        </CurtainRevealBack>
      )}
    </CurtainReveal>
  </div>
);
const part = (name: string) => screen.getByTestId(name);
const held = () => part("back").dataset.held;
const shade = () => part("back").querySelector("[data-curtain-reveal-shade]");
const live = (target: Element | null) =>
  made.filter((one) => one.target === target && one.cancel.mock.calls.length === 0);
function scrollTo(top: number) {
  part("panel").scrollTop = top;
  part("panel").dispatchEvent(new Event("scroll"));
  act(() => void vi.advanceTimersByTime(16));
}

describe("Curtain Reveal", () => {
  beforeEach(() => {
    back = 300;
    size = 1000;
    barrier = "0px";
    vi.useFakeTimers();
    made = recordAnimate();
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(400);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(2000);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.dataset.testid === "back" ? back : 0;
    });
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
      new DOMRect(),
    ] as unknown as DOMRectList);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      if ((this as HTMLElement).dataset.testid === "panel") return new DOMRect(0, 0, 400, 400);
      const top = -(this.closest("[data-testid=panel]")?.scrollTop ?? 0);
      return new DOMRect(0, top, 400, size);
    });
    const real = window.getComputedStyle;
    vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
      const style = real(element, pseudo);
      return new Proxy(style, {
        get(_, name) {
          // What the browser would make of the sum that is written there.
          if (name === "scrollMarginTop") {
            const [, more = "0"] =
              (element as HTMLElement).style.scrollMarginBlock.match(/\+ (-?\d+)px/) ?? [];
            return `${Number.parseFloat(barrier) + Number(more)}px`;
          }
          const value = Reflect.get(style, name);
          return typeof value === "function" ? value.bind(style) : value;
        },
      });
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    setReducedMotion(false);
  });

  it("holds the back by CSS alone at the bottom, before any script", () => {
    const html = renderToString(<Panel />);
    expect(html).toContain('data-at="bottom"');
    expect(html).not.toContain('data-held="');
    expect(html).toContain("[data-at=bottom]:not([data-held=no]){position:sticky");
    // At the top it takes the script, which knows whether the back fits.
    expect(html).toContain("[data-at=top][data-held=yes]{position:sticky");
  });

  it("keeps the order of the page, and has nothing in it that isn't read", () => {
    render(<Panel depth />);
    const [front, under] = [part("front"), part("back")];
    expect(front.compareDocumentPosition(under)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByRole("button", { name: "A link" })).toBeVisible();
    expect(shade()).toHaveAttribute("aria-hidden", "true");
  });

  it("tells both parts where the back is and how the front ends", () => {
    const { rerender } = render(<Panel />);
    for (const name of ["front", "back"]) {
      expect(part(name)).toHaveAttribute("data-at", "bottom");
      expect(part(name)).toHaveAttribute("data-edge", "rounded");
    }
    rerender(<Panel at="top" edge="shadow" />);
    for (const name of ["front", "back"]) {
      expect(part(name)).toHaveAttribute("data-at", "top");
      expect(part(name)).toHaveAttribute("data-edge", "shadow");
    }
  });

  it("lets go of a back that a front hides, and holds it a little before it can be seen", () => {
    render(<Panel />);
    // The front ends at 700, so the back can be seen from 300 on, and a quarter of the view is 100.
    expect(held()).toBe("no");
    scrollTo(190);
    expect(held()).toBe("no");
    scrollTo(210);
    expect(held()).toBe("yes");
    scrollTo(600);
    expect(held()).toBe("yes");
    scrollTo(0);
    expect(held()).toBe("no");
  });

  it("holds a title until the front has gone over it", () => {
    render(<Panel at="top" />);
    expect(held()).toBe("yes");
    scrollTo(390);
    expect(held()).toBe("yes");
    scrollTo(410);
    expect(held()).toBe("no");
    expect(part("back").style.getPropertyValue("--glowyx-curtain-reveal-room")).toBe("100px");
  });

  it("knows how much of a title that is too high has to go by first", () => {
    back = 1000;
    render(<Panel at="top" />);
    expect(part("back").style.getPropertyValue("--glowyx-curtain-reveal-room")).toBe("-600px");
  });

  it("moves the aim of a browser that scrolls to it by how far it is held", () => {
    render(<Panel />);
    // Its own place is at 700, and it is held at 100 of the view.
    scrollTo(500);
    expect(part("back").style.scrollMarginBlock).toMatch(/\+ -100px\) 100px$/);
    scrollTo(600);
    expect(part("back").style.scrollMarginBlock).toMatch(/\+ 0px\) 0px$/);
    // Its own change isn't taken for a bar at the top of the page.
    scrollTo(500);
    triggerResize(part("back"));
    expect(part("back").style.scrollMarginBlock).toMatch(/\+ -100px\) 100px$/);
  });

  it("measures again when the window, the whole or the back changes", () => {
    render(<Panel />);
    scrollTo(210);
    expect(held()).toBe("yes");
    // The page grew above it, so the back is out of sight again.
    size = 2000;
    act(() => triggerResize(part("whole")));
    act(() => void vi.advanceTimersByTime(16));
    expect(held()).toBe("no");
    size = 1000;
    act(() => void fireEvent(window, new Event("resize")));
    act(() => void vi.advanceTimersByTime(16));
    expect(held()).toBe("yes");
  });

  it("drifts and grows lighter with depth, and only then", () => {
    const { rerender } = render(<Panel />);
    expect(shade()).toBeNull();
    expect(live(part("back"))).toHaveLength(0);
    rerender(<Panel depth />);
    const [drift] = live(part("back"));
    expect(drift?.keyframes).toEqual([
      { transform: "translateY(calc(1*min(12%,5rem)))" },
      { transform: "none" },
    ]);
    expect(live(shade())[0]?.keyframes).toEqual([{ opacity: 0.4 }, { opacity: 0 }]);
    // Half of the back's 300 are uncovered at 450.
    scrollTo(450);
    expect(Number(live(part("back"))[0]?.currentTime) / 1000).toBeCloseTo(0.5, 2);
    scrollTo(600);
    expect(Number(live(part("back"))[0]?.currentTime) / 1000).toBeCloseTo(1, 2);
  });

  it("goes the other way at the top", () => {
    render(<Panel at="top" depth />);
    expect(live(part("back"))[0]?.keyframes).toEqual([
      { transform: "none" },
      { transform: "translateY(calc(-1*min(12%,5rem)))" },
    ]);
    expect(live(shade())[0]?.keyframes).toEqual([{ opacity: 0 }, { opacity: 0.4 }]);
  });

  it("only holds with reduced motion", () => {
    setReducedMotion(true);
    render(<Panel depth />);
    expect(live(part("back"))).toHaveLength(0);
    expect(live(shade())).toHaveLength(0);
    scrollTo(500);
    expect(held()).toBe("yes");
  });

  it("the parts take a caller's element and stand alone as plain boxes", () => {
    render(
      <>
        <CurtainRevealFront render={<main />} className="mine">
          Alone
        </CurtainRevealFront>
        <CurtainRevealBack render={<footer />} id="foot">
          Alone too
        </CurtainRevealBack>
      </>,
    );
    expect(screen.getByRole("main")).toHaveClass("glowyx", "mine");
    expect(screen.getByRole("main")).toHaveAttribute("data-edge", "straight");
    expect(screen.getByRole("contentinfo")).toHaveAttribute("id", "foot");
    expect(screen.getByRole("contentinfo")).not.toHaveAttribute("data-at");
  });

  it("does without a back", () => {
    render(
      <CurtainReveal>
        <CurtainRevealFront>Nothing below</CurtainRevealFront>
      </CurtainReveal>,
    );
    expect(screen.getByText("Nothing below")).toBeVisible();
  });
});

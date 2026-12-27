import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  type MockAnimation,
  recordAnimate,
  setReducedMotion,
  triggerResize,
} from "../../../test/observers.js";
import { ScrollStage, type ScrollStageProps } from "./scroll-stage.js";

testEffectContract({
  slug: "scroll-stage",
  render: (props) => <ScrollStage {...props}>A screen</ScrollStage>,
});

/** A panel of 100px. The stage begins at `place` in it and is `size` high. */
let place: number;
let size: number;
let content: number;
let made: MockAnimation[];

const Panel = ({ children, ...props }: { children?: ReactNode } & ScrollStageProps) => (
  <div data-testid="panel" style={{ overflowY: "scroll" }}>
    <ScrollStage data-testid="stage" {...props}>
      {children}
    </ScrollStage>
  </div>
);
const panel = () => screen.getByTestId("panel");
const stage = () => screen.getByTestId("stage");
const frame = () => stage().querySelector("[data-scroll-stage-frame]");
const live = () =>
  made.filter(({ target, cancel }) => target === frame() && cancel.mock.calls.length === 0);
/** How far the frame is on its way, from 0 to 1. */
const at = () => Number(live()[0]?.currentTime) / 1000;
const first = () => (live()[0]?.keyframes as Keyframe[] | undefined)?.[0];
function scrollTo(to: number) {
  panel().scrollTop = to;
  panel().dispatchEvent(new Event("scroll"));
  act(() => void vi.advanceTimersByTime(16));
}

describe("Scroll Stage", () => {
  beforeEach(() => {
    place = 300;
    size = 60;
    content = 2000;
    vi.useFakeTimers();
    made = recordAnimate();
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(100);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(400);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(() => content);
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
      new DOMRect(),
    ] as unknown as DOMRectList);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      if ((this as HTMLElement).dataset.testid !== "stage") return new DOMRect(0, 0, 400, 100);
      return new DOMRect(50, place - (this.parentElement?.scrollTop ?? 0), 300, size);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("goes from its first look to its last, which it has in the middle of the view", () => {
    render(<Panel />);
    expect(first()).toEqual({ transform: "rotateX(12deg)" });
    scrollTo(200);
    expect(at()).toBe(0);
    scrollTo(240);
    expect(at()).toBeCloseTo(0.5, 2);
    // Its middle is at 330, the view's at 330 too.
    scrollTo(280);
    expect(at()).toBe(1);
    scrollTo(0);
    expect(at()).toBe(0);
  });

  it("is finished at the upper edge when asked, and when it is higher than the view", () => {
    const { unmount } = render(<Panel end="top" />);
    scrollTo(280);
    expect(at()).toBeLessThan(1);
    scrollTo(300);
    expect(at()).toBe(1);
    unmount();
    made.length = 0;
    size = 400;
    render(<Panel />);
    scrollTo(290);
    expect(at()).toBeLessThan(1);
    scrollTo(300);
    expect(at()).toBe(1);
  });

  it("is finished at the end of a page that ends before the middle", () => {
    content = 370;
    render(<Panel />);
    scrollTo(269);
    expect(at()).toBeLessThan(1);
    scrollTo(270);
    expect(at()).toBe(1);
  });

  it("measures again when sizes change", () => {
    content = 370;
    render(<Panel />);
    content = 2000;
    act(() => triggerResize(stage()));
    act(() => void vi.advanceTimersByTime(16));
    scrollTo(270);
    expect(at()).toBeLessThan(1);
  });

  it("begins with the page when start is load, though it can be seen", () => {
    place = 50;
    const { unmount } = render(<Panel />);
    scrollTo(0);
    expect(at()).toBeGreaterThan(0.6);
    unmount();
    made.length = 0;
    render(<Panel start="load" />);
    scrollTo(0);
    expect(at()).toBe(0);
    scrollTo(30);
    expect(at()).toBe(1);
  });

  it("leaves one that a server's page shows in its last place there, until that is its place", () => {
    place = 50;
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(<Panel />);
    render(<Panel />, { container, hydrate: true });
    expect(live()).toEqual([]);
    scrollTo(20);
    expect(live()).toEqual([]);
    // Its middle is in the middle: from here on it can follow without a jump.
    scrollTo(30);
    expect(at()).toBe(1);
    scrollTo(0);
    expect(at()).toBeLessThan(1);
  });

  it("holds amount to its ends, so that it never leans back further than 24 degrees", () => {
    const { rerender } = render(<Panel amount={9} />);
    expect(first()).toEqual({ transform: "rotateX(24deg)" });
    rerender(<Panel amount={Number.NaN} />);
    expect(first()).toEqual({ transform: "rotateX(12deg)" });
    rerender(<Panel amount={-1} from="low" />);
    expect(first()).toEqual({ transform: "translateY(0px)" });
  });

  it("cuts small off instead of squeezing it", () => {
    render(<Panel from="small" amount={1} />);
    expect(first()?.clipPath).toMatch(/^inset\(20% 34% round /);
    expect(first()).not.toHaveProperty("transform");
    expect(stage()).not.toHaveAttribute("data-bleed");
  });

  it("gives bleed the width of what scrolls, without its scrollbar, and only to small", () => {
    const { rerender } = render(<Panel from="small" bleed />);
    expect(stage()).toHaveAttribute("data-bleed");
    expect(stage().style.getPropertyValue("--glowyx-scroll-stage-width")).toBe("400px");
    expect(stage().style.getPropertyValue("--glowyx-scroll-stage-start")).toBe("-50px");
    rerender(<Panel from="tilted" bleed />);
    expect(stage()).not.toHaveAttribute("data-bleed");
  });

  it("stands at its end with reduced motion", () => {
    render(<Panel />);
    act(() => setReducedMotion(true));
    expect(live()).toEqual([]);
  });

  it("tells the server's page how it begins", () => {
    const html = renderToString(<ScrollStage amount={0.25}>A screen</ScrollStage>);
    expect(html).toContain("--glowyx-scroll-stage-turn:rotateX(6deg)");
    expect(html).not.toContain('data-live=""');
  });
});

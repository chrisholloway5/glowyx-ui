import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion, triggerResize } from "../../../test/observers.js";
import { ScrollScene, type ScrollSceneProps, ScrollSceneStage } from "./scroll-scene.js";

testEffectContract({
  slug: "scroll-scene",
  // The contract goes from the element it finds to a section, which a scene is already.
  render: (props) => (
    <ScrollScene render={<div />} {...props}>
      <ScrollSceneStage>Words</ScrollSceneStage>
    </ScrollScene>
  ),
});

/** A panel of 100px, a runway that begins at 200 and is 500 long, and a stage of `stageHeight`. */
let stageHeight: number;
let sceneShown: boolean;

const Panel = ({ children, ...props }: { children?: ReactNode } & ScrollSceneProps) => (
  <div data-testid="panel" style={{ overflowY: "scroll" }}>
    <ScrollScene data-testid="scene" {...props}>
      <ScrollSceneStage data-testid="stage" style={{ minHeight: 100 }}>
        {children}
      </ScrollSceneStage>
    </ScrollScene>
  </div>
);
const panel = () => screen.getByTestId("panel");
const stage = () => screen.getByTestId("stage");
const scene = () => screen.getByTestId("scene");
const at = () => stage().style.getPropertyValue("--scene");
const frame = () => act(() => vi.advanceTimersByTime(16));
function scrollTo(to: number) {
  panel().scrollTop = to;
  panel().dispatchEvent(new Event("scroll"));
  frame();
}

describe("ScrollScene", () => {
  beforeEach(() => {
    stageHeight = 100;
    sceneShown = true;
    vi.useFakeTimers();
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.dataset.testid === "stage" ? stageHeight : 0;
    });
    vi.spyOn(Element.prototype, "getClientRects").mockImplementation(
      () => (sceneShown ? [new DOMRect()] : []) as unknown as DOMRectList,
    );
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      if ((this as HTMLElement).dataset.testid !== "scene") return new DOMRect(0, 0, 100, 100);
      return new DOMRect(0, 200 - panel().scrollTop, 100, 500);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("writes how far it is on the stage, and back", () => {
    render(<Panel />);
    expect(at()).toBe("0");
    // It is held for 400 of its 500.
    scrollTo(300);
    expect(at()).toBe("0.25");
    scrollTo(800);
    expect(at()).toBe("1");
    scrollTo(0);
    expect(at()).toBe("0");
  });

  it("says it once a frame, when it has changed, and is quiet off the screen", () => {
    const onProgress = vi.fn();
    render(<Panel onProgress={onProgress} />);
    scrollTo(50);
    scrollTo(100);
    expect(onProgress.mock.calls).toEqual([[0]]);
    scrollTo(300);
    scrollTo(300);
    scrollTo(700);
    scrollTo(900);
    expect(onProgress.mock.calls).toEqual([[0], [0.25], [1]]);
  });

  it("counts phases from 1, a third written as 0.3333 too", () => {
    const onPhaseChange = vi.fn();
    render(<Panel phases={3} onPhaseChange={onPhaseChange} />);
    expect(stage()).toHaveAttribute("data-phase", "1");
    scrollTo(200 + 0.3333 * 400);
    expect(stage()).toHaveAttribute("data-phase", "2");
    scrollTo(600);
    expect(stage()).toHaveAttribute("data-phase", "3");
    expect(onPhaseChange.mock.calls).toEqual([[1], [2], [3]]);
  });

  it("shows its rest on a server", () => {
    const html = renderToString(<Panel phases={4} rest={0.5} />);
    expect(html).toContain("--scene:0.5");
    expect(html).toContain('data-phase="3"');
    expect(html).not.toContain('data-flat=""');
  });

  it("is flat with reduced motion, at once, and stands at rest", () => {
    const onProgress = vi.fn();
    render(<Panel onProgress={onProgress} rest={0.8} />);
    act(() => setReducedMotion(true));
    expect(scene()).toHaveAttribute("data-flat");
    expect(stage()).toHaveAttribute("data-flat");
    expect(at()).toBe("0.8");
    scrollTo(300);
    expect(onProgress.mock.calls).toEqual([[0], [0.8]]);
    act(() => setReducedMotion(false));
    expect(scene()).not.toHaveAttribute("data-flat");
    expect(at()).toBe("0.25");
  });

  it("is flat while there is more on the stage than fits", () => {
    stageHeight = 180;
    render(<Panel />);
    expect(scene()).toHaveAttribute("data-flat");
    expect(at()).toBe("1");
    stageHeight = 100;
    act(() => triggerResize(stage()));
    expect(scene()).not.toHaveAttribute("data-flat");
    expect(at()).toBe("0");
  });

  it("doesn't go to and fro when the content is lower at rest", () => {
    // High on the way, low at rest: each state would call for the other.
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.hasAttribute("data-flat") ? 90 : 180;
    });
    render(<Panel />);
    for (let i = 0; i < 5; i += 1) act(() => triggerResize(stage()));
    expect(scene()).toHaveAttribute("data-flat");
  });

  it("is flat where nothing can stick, and for a length of 0", () => {
    const { unmount } = render(
      <div data-testid="panel" style={{ overflowY: "scroll" }}>
        <div style={{ overflowY: "hidden" }}>
          <ScrollScene data-testid="scene">
            <ScrollSceneStage data-testid="stage" />
          </ScrollScene>
        </div>
      </div>,
    );
    expect(scene()).toHaveAttribute("data-flat");
    unmount();
    render(<Panel length={0} />);
    expect(scene()).toHaveAttribute("data-flat");
  });

  it("keeps its place through other renders and another rest", () => {
    const { rerender } = render(<Panel>One</Panel>);
    scrollTo(300);
    rerender(<Panel rest={0.5}>Two</Panel>);
    expect(at()).toBe("0.25");
  });

  it("says nothing while it isn't drawn", () => {
    sceneShown = false;
    const onProgress = vi.fn();
    render(<Panel onProgress={onProgress} />);
    expect(onProgress).not.toHaveBeenCalled();
    expect(at()).toBe("1");
  });

  it("holds odd numbers to what makes sense", () => {
    const { rerender } = render(
      <Panel length={Number.NaN} rest={Number.NaN} phases={-2} top={-5} />,
    );
    expect(scene().style.getPropertyValue("--glowyx-scroll-scene-length")).toBe("2");
    expect(scene().style.getPropertyValue("--glowyx-scroll-scene-top")).toBe("0px");
    expect(stage()).not.toHaveAttribute("data-phase");
    rerender(<Panel length={0.5} top={64} />);
    expect(scene().style.getPropertyValue("--glowyx-scroll-scene-top")).toBe("64px");
  });

  it("lets a stage without a scene be", () => {
    render(<ScrollSceneStage data-testid="stage">Words</ScrollSceneStage>);
    expect(stage()).toHaveAttribute("data-flat");
    expect(at()).toBe("1");
  });
});

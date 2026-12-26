import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  MockIntersectionObserver,
  setAnimations,
  triggerIntersection,
} from "../../../test/observers.js";
import { TextHighlight, type TextHighlightProps } from "./text-highlight.js";

testEffectContract({
  slug: "text-highlight",
  render: (props) => <TextHighlight {...props}>before noon</TextHighlight>,
});

afterEach(() => vi.restoreAllMocks());

const mark = () => screen.getByText("before noon");
const own = (name: string) => mark().style.getPropertyValue(`--glowyx-text-highlight-${name}`);
const show = (props: TextHighlightProps = {}) =>
  render(<TextHighlight {...props}>before noon</TextHighlight>);
/** The CSS animation is still on its way when the component mounts. */
const running = (currentTime: number) =>
  setAnimations([
    {
      animationName: "glowyx-text-highlight-run",
      currentTime,
      effect: { getComputedTiming: () => ({ endTime: 600 }) } as AnimationEffect,
    },
  ]);

describe("TextHighlight", () => {
  it("is a mark, and nothing at all without words", () => {
    show();
    expect(mark().tagName).toBe("MARK");
    const { container } = render(<TextHighlight>{""}</TextHighlight>);
    expect(container).toBeEmptyDOMElement();
  });

  it("sticks out a little, which a class can take away", () => {
    const margins = () => [...mark().classList].filter((name) => /^-?m[a-z]-/.test(name));
    const { rerender } = show();
    expect(mark()).toHaveClass("px-(--glowyx-text-highlight-room)");
    expect(margins()).toEqual([
      "-ms-(--glowyx-text-highlight-room)",
      "me-(--glowyx-text-highlight-end)",
    ]);
    rerender(<TextHighlight className="mx-0 px-0">before noon</TextHighlight>);
    expect(margins()).toEqual(["mx-0"]);
    expect(mark()).not.toHaveClass("px-(--glowyx-text-highlight-room)");
    rerender(<TextHighlight variant="underline">before noon</TextHighlight>);
    expect(margins()).toEqual([]);
  });

  it("waits off the screen, runs when it is seen, and once", () => {
    running(0);
    show();
    expect(mark()).not.toHaveAttribute("data-reveal");
    act(() => triggerIntersection(mark(), false));
    expect(mark()).toHaveAttribute("data-reveal", "armed");
    act(() => triggerIntersection(mark(), true));
    expect(mark()).toHaveAttribute("data-reveal", "playing");
    fireEvent.animationEnd(mark());
    expect(mark()).toHaveAttribute("data-reveal", "done");
    act(() => triggerIntersection(mark(), false));
    expect(mark()).toHaveAttribute("data-reveal", "done");
  });

  it("isn't ended by an animation inside it", () => {
    running(0);
    const onAnimationEnd = vi.fn();
    render(
      <TextHighlight data-testid="mark" onAnimationEnd={onAnimationEnd}>
        <b>noon</b>
      </TextHighlight>,
    );
    fireEvent.animationEnd(screen.getByText("noon"));
    expect(screen.getByTestId("mark")).not.toHaveAttribute("data-reveal");
    expect(onAnimationEnd).toHaveBeenCalledTimes(1);
  });

  it("takes as long as it has lines, unless it runs already", () => {
    const three = [new DOMRect(), new DOMRect(), new DOMRect()] as unknown as DOMRectList;
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue(three);
    const { unmount } = show();
    expect(own("lines")).toBe("3");
    unmount();
    running(200);
    show();
    expect(own("lines")).toBe("");
  });

  it("starts in its turn", () => {
    const { rerender } = show({ order: 2, delay: 0.5, duration: 0.8 });
    expect(own("delay")).toBe("2.1s");
    rerender(
      <TextHighlight order={Number.NaN} duration={-1}>
        before noon
      </TextHighlight>,
    );
    expect(own("delay")).toBe("0s");
    expect(own("duration")).toBe("0s");
  });

  it("watches nothing when it is hovered for or simply there", () => {
    const { rerender } = show({ trigger: "none" });
    expect(MockIntersectionObserver.instances.size).toBe(0);
    rerender(<TextHighlight trigger="hover">before noon</TextHighlight>);
    expect(MockIntersectionObserver.instances.size).toBe(0);
    expect(mark()).not.toHaveAttribute("data-reveal");
  });

  it("sends the hover's CSS only with a highlight that needs it, and in a form React 18 can send", () => {
    const sent = (props: TextHighlightProps) =>
      renderToString(<TextHighlight {...props}>before noon</TextHighlight>);
    expect(sent({})).not.toContain(":hover");
    const css = [...sent({ trigger: "hover" }).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
      .map((found) => found[1])
      .join("");
    expect(css).toContain(":focus-visible");
    expect(css).not.toMatch(/[&<>"']/);
  });

  it("takes a colour of the caller's in place of the tone", () => {
    show({ color: "rebeccapurple", tone: "coral" });
    expect(own("band")).toContain("rebeccapurple");
    expect(own("band")).not.toContain("glow-2");
  });
});

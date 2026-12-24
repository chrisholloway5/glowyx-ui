import { act, render, screen } from "@testing-library/react";
import { type CSSProperties, StrictMode, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type MockAnimation,
  recordAnimate,
  setReducedMotion,
  triggerResize,
} from "../../test/observers.js";
import { type ScrollAnimationOptions, useScrollAnimation } from "./use-scroll-animation.js";

type Props = Omit<ScrollAnimationOptions, "subject"> & {
  away?: number;
  runway?: boolean;
  tag?: "p" | "em";
};

function Word({ away = 40, runway = false, tag: Tag = "p", ...options }: Props) {
  const ref = useRef<HTMLParagraphElement>(null);
  const subject = useRef<HTMLDivElement>(null);
  useScrollAnimation(
    ref,
    [{ transform: `translateY(${away}px)`, opacity: 0 }, { transform: "none" }],
    { ...options, ...(runway && { subject }) },
  );
  return (
    <div ref={subject} data-testid="runway">
      <Tag ref={ref} data-testid="word" />
    </div>
  );
}

const Area = ({ children, style }: { children?: React.ReactNode; style?: CSSProperties }) => (
  <div data-testid="area" style={{ overflowY: "scroll" }}>
    <div style={style}>{children}</div>
  </div>
);

const area = () => screen.getByTestId("area");
const word = () => screen.getByTestId("word");
const frame = () => act(() => vi.advanceTimersByTime(16));
function scrollTo(to: number) {
  area().scrollTop = to;
  area().dispatchEvent(new Event("scroll"));
  frame();
}

/** A stand-in for the browser's, which goes by the nearest box that cuts something off. */
class ViewTimeline {
  readonly subject: Element;
  readonly axis: string;
  source: Element | null;
  constructor({ subject, axis }: { subject: Element; axis: string }) {
    this.subject = subject;
    this.axis = axis;
    let box = subject.parentElement;
    while (box && !/hidden|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    this.source = box;
  }
}

let made: MockAnimation[];
const live = () => made.filter(({ cancel }) => cancel.mock.calls.length === 0);

beforeEach(() => {
  vi.useFakeTimers();
  made = recordAnimate();
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
    new DOMRect(),
  ] as unknown as DOMRectList);
  // The word begins at 200 and the runway at 100. Each is 100 high, as is the view.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const top = { word: 200, runway: 100 }[(this as HTMLElement).dataset.testid ?? ""];
    return new DOMRect(0, top === undefined ? 0 : top - area().scrollTop, 100, 100);
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useScrollAnimation", () => {
  it("hands the browser's own timeline over, and listens to nothing", () => {
    vi.stubGlobal("ViewTimeline", ViewTimeline);
    const add = vi.spyOn(HTMLDivElement.prototype, "addEventListener");
    render(<Word from="center" to={0.8} easing="ease-in" runway />, { wrapper: Area });
    expect(made).toHaveLength(1);
    expect(made[0]).toMatchObject({
      target: word(),
      options: {
        timeline: { subject: screen.getByTestId("runway"), axis: "y", source: area() },
        rangeStart: "cover 50%",
        rangeEnd: "cover 80%",
        fill: "both",
        easing: "ease-in",
      },
    });
    expect(made[0]?.pause).not.toHaveBeenCalled();
    const scrolls = add.mock.calls.filter(
      ([type], i) => (type as string) === "scroll" && add.mock.contexts[i] === area(),
    );
    expect(scrolls).toEqual([]);
  });

  it("winds a paused animation where the browser has none", () => {
    render(<Word to="center" />, { wrapper: Area });
    expect(made).toHaveLength(1);
    expect(made[0]?.pause).toHaveBeenCalled();
    expect(made[0]?.currentTime).toBe(0);
    scrollTo(150);
    expect(made[0]?.currentTime).toBe(500);
    scrollTo(900);
    expect(made[0]?.currentTime).toBe(1000);
  });

  it("starts where the element is, and not at the first keyframe", () => {
    vi.spyOn(Element.prototype, "scrollTop", "get").mockReturnValue(200);
    render(<Word />, { wrapper: Area });
    expect(made[0]?.currentTime).toBe(500);
  });

  it("winds it itself where a box that hides something stands between", () => {
    vi.stubGlobal("ViewTimeline", ViewTimeline);
    render(
      <Area style={{ overflowY: "hidden" }}>
        <Word />
      </Area>,
    );
    expect(live()).toHaveLength(1);
    expect(live()[0]?.options).not.toHaveProperty("timeline");
    scrollTo(200);
    expect(live()[0]?.currentTime).toBe(500);
  });

  it("changes over when another box turns out to scroll", () => {
    vi.stubGlobal("ViewTimeline", ViewTimeline);
    const { rerender } = render(<Word />, { wrapper: Area });
    (area().firstElementChild as HTMLElement).style.overflowY = "hidden";
    act(() => triggerResize(document.body));
    expect(live()).toHaveLength(1);
    expect(live()[0]?.options).not.toHaveProperty("timeline");
    rerender(<Word />);
    expect(made).toHaveLength(2);
  });

  it("starts anew for other keyframes only, and for another element", () => {
    const { rerender } = render(<Word />, { wrapper: Area });
    rerender(<Word />);
    expect(made).toHaveLength(1);
    rerender(<Word away={80} />);
    expect(made).toHaveLength(2);
    expect(made[0]?.cancel).toHaveBeenCalled();
    rerender(<Word away={80} tag="em" />);
    expect(live()).toEqual([expect.objectContaining({ target: word() })]);
  });

  it("is gone at once with reduced motion, when disabled and after unmounting", () => {
    const { rerender, unmount } = render(<Word />, { wrapper: Area });
    act(() => setReducedMotion(true));
    expect(live()).toEqual([]);
    expect(word()).not.toHaveAttribute("style");
    act(() => setReducedMotion(false));
    expect(live()).toHaveLength(1);
    rerender(<Word disabled />);
    expect(live()).toEqual([]);
    rerender(<Word />);
    unmount();
    expect(live()).toEqual([]);
  });

  it("leaves one animation in StrictMode", () => {
    render(<Word />, {
      wrapper: ({ children }) => (
        <StrictMode>
          <Area>{children}</Area>
        </StrictMode>
      ),
    });
    expect(live()).toHaveLength(1);
  });

  it("does nothing in a browser without animate", () => {
    Reflect.deleteProperty(Element.prototype, "animate");
    render(<Word />, { wrapper: Area });
    scrollTo(200);
    expect(made).toEqual([]);
  });
});

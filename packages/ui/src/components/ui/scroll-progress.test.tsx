import { act, render, screen } from "@testing-library/react";
import { Profiler, StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { recordAnimate, setReducedMotion, triggerResize } from "../../../test/observers.js";
import { ScrollProgress, type ScrollProgressProps } from "./scroll-progress.js";

/** Where things stand in the area, in px from its start: 100px of it can be seen. */
const layout = { length: 1101, article: [0, 1101], sections: {} as Record<string, number> };
let at = 0;

const area = () => screen.getByTestId("area");
const fills = () => [...document.querySelectorAll("[data-slot=scroll-progress-fill]")];
const track = () => document.querySelector("[data-slot=scroll-progress-track]") as HTMLElement;
const frame = () => act(() => vi.advanceTimersByTime(16));

function Area({
  article = false,
  post,
  ...props
}: ScrollProgressProps & { article?: boolean; post?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLElement>(null);
  return (
    <div ref={box} data-testid="area" style={{ overflowY: "auto" }}>
      <ScrollProgress target={article ? text : box} {...props} />
      <article key={post} ref={text}>
        {["first", "second", "third"].map((id) => (
          <h2 key={id} id={id}>
            {id}
          </h2>
        ))}
      </article>
    </div>
  );
}

/** jsdom lays nothing out. */
function layOut() {
  const rect = (top: number, height: number) => new DOMRect(0, top, 100, height);
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    if (this.tagName === "ARTICLE") {
      const [from = 0, to = 0] = layout.article;
      return rect(from - at, to - from);
    }
    return this.id in layout.sections
      ? rect((layout.sections[this.id] ?? 0) - at, 20)
      : rect(0, 100);
  });
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
    return this.getAttribute("data-testid") === "area" ? layout.length : 100;
  });
  vi.spyOn(Element.prototype, "scrollTop", "get").mockImplementation(() => at);
}
function scrollTo(place: number) {
  at = place;
  area().dispatchEvent(new Event("scroll"));
  frame();
}
/** Something came in late. */
function grow(change: Partial<typeof layout>) {
  Object.assign(layout, change);
  act(() => triggerResize(area()));
  frame();
}

type Wound = ReturnType<typeof recordAnimate>[number];
let animations: Wound[];
/** How full each bar is, as the script has wound them. */
const shares = () =>
  fills().map((fill) => {
    const last = animations.filter((one) => one.target === fill && one.pause.mock.calls.length > 0);
    return Number(last.at(-1)?.currentTime ?? 0) / 1000;
  });

beforeEach(() => {
  vi.useFakeTimers();
  at = 0;
  Object.assign(layout, { length: 1101, article: [0, 1101], sections: {} });
  layOut();
  animations = recordAnimate();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  setReducedMotion(false);
});

describe("ScrollProgress", () => {
  it("follows the area, and is full at the end of a page with half pixels", () => {
    render(<Area />);
    expect(shares()).toEqual([0]);
    scrollTo(500);
    expect(shares()).toEqual([0.5]);
    // The very end would be 1001, and a zoomed page stops short of it.
    scrollTo(1000.4);
    expect(shares()).toEqual([1]);
    scrollTo(250);
    expect(shares()).toEqual([0.25]);
  });

  it("is full where the article ends, whatever comes after it", () => {
    Object.assign(layout, { length: 3000, article: [200, 1301] });
    render(<Area article />);
    scrollTo(200);
    expect(shares()).toEqual([0]);
    scrollTo(700);
    expect(shares()).toEqual([0.5]);
    scrollTo(1200);
    expect(shares()).toEqual([1]);
    scrollTo(2900);
    expect(shares()).toEqual([1]);
  });

  it("goes on with the article that comes in place of another", () => {
    Object.assign(layout, { length: 3000, article: [200, 1301] });
    // An article that has left the page has no box.
    vi.mocked(Element.prototype.getClientRects).mockImplementation(function (this: Element) {
      return (this.isConnected ? [{}] : []) as unknown as DOMRectList;
    });
    const { rerender } = render(<Area article post="first" label="Read" />);
    scrollTo(700);
    expect(shares()).toEqual([0.5]);
    rerender(<Area article post="second" label="Read" />);
    expect(track()).not.toHaveClass("invisible");
    scrollTo(450);
    expect(track()).toHaveAttribute("aria-valuenow", "25");
    expect(shares()).toEqual([0.25]);
  });

  it("fills up at once for an article shorter than the view, when its end comes into view", () => {
    Object.assign(layout, { length: 3000, article: [400, 450] });
    render(<Area article />);
    scrollTo(340);
    expect(shares()).toEqual([0]);
    scrollTo(351);
    expect(shares()).toEqual([1]);
  });

  it("is hidden while there is nothing to scroll, and comes when there is", () => {
    layout.length = 100;
    render(<Area label="Read" />);
    expect(track()).toHaveClass("invisible");
    grow({ length: 600 });
    expect(track()).not.toHaveClass("invisible");
    grow({ length: 100 });
    expect(track()).toHaveClass("invisible");
  });

  it("is hidden for an article that can be seen whole before anybody scrolls", () => {
    Object.assign(layout, { length: 3000, article: [0, 90] });
    render(<Area article />);
    expect(track()).toHaveClass("invisible");
  });

  it("fills one bar for each section, short or long, and all of them at the end", () => {
    // The last two are never at the upper edge.
    layout.sections = { first: 0, second: 551, third: 1051 };
    render(<Area variant="steps" sections={["first", "second", "third"]} />);
    expect(fills()).toHaveLength(3);
    const all = [0, 250, 501, 800, 960, 1000].map((place) => {
      scrollTo(place);
      return shares().map((share) => Math.round(share * 100));
    });
    expect(all).toEqual([
      [0, 0, 0],
      [50, 0, 0],
      [100, 0, 0],
      [100, 66, 0],
      [100, 100, 12],
      [100, 100, 100],
    ]);
  });

  it("leaves out a section that isn't on the page", () => {
    layout.sections = { first: 0, third: 551 };
    render(<Area variant="steps" sections={["first", "nowhere", "third"]} />);
    scrollTo(250);
    expect(shares()[0]).toBeCloseTo(0.5, 1);
    scrollTo(1000);
    expect(shares()).toEqual([1, 1, 1]);
  });

  it("renders when it sets off and when it arrives, and not on the way", () => {
    const renders = vi.fn();
    render(
      <Profiler id="progress" onRender={renders}>
        <Area label="Read" />
      </Profiler>,
    );
    scrollTo(20);
    renders.mockClear();
    for (let place = 21; place < 990; place += 7) scrollTo(place);
    expect(renders).not.toHaveBeenCalled();
    expect(shares()[0]).toBeGreaterThan(0.95);
  });

  it("goes back over 200 ms when content comes late, and at once with reduced motion", () => {
    const { rerender } = render(<Area />);
    scrollTo(500);
    const eased = () => animations.filter(({ pause }) => pause.mock.calls.length === 0);
    expect(eased()).toHaveLength(0);
    grow({ length: 2101 });
    expect(shares()).toEqual([0.25]);
    expect(eased()).toHaveLength(1);
    expect(eased()[0]?.options).toMatchObject({ duration: 200 });
    // From where it was to wherever the scrolling has got to by then.
    expect(eased()[0]?.keyframes).toEqual([expect.objectContaining({ offset: 0 })]);

    act(() => setReducedMotion(true));
    rerender(<Area />);
    grow({ length: 4101 });
    expect(shares()).toEqual([0.125]);
    expect(eased()).toHaveLength(1);
  });

  it("lets the browser draw it where it can, between the same two places", () => {
    const made = vi.fn();
    vi.stubGlobal(
      "ScrollTimeline",
      class {
        constructor(options: unknown) {
          made(options);
        }
      },
    );
    Object.assign(layout, { length: 3000, article: [200, 1301] });
    render(<Area article />);
    expect(made).toHaveBeenLastCalledWith({ source: area(), axis: "y" });
    const own = animations.at(-1);
    expect(own?.options).toMatchObject({ rangeStart: "200px", rangeEnd: "1200px", fill: "both" });
    expect(own?.pause).not.toHaveBeenCalled();
    const before = animations.length;
    scrollTo(700);
    scrollTo(900);
    expect(animations).toHaveLength(before);
    expect(own).not.toHaveProperty("currentTime");
  });

  it("is decoration without a label, and a progress bar with whole percents with one", async () => {
    const { rerender, container } = render(<Area />);
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(track()).toHaveAttribute("aria-hidden", "true");
    rerender(<Area label="Read" />);
    const bar = screen.getByRole("progressbar", { name: "Read" });
    expect(bar).toHaveAttribute("aria-valuenow", "0");
    scrollTo(333);
    expect(bar).toHaveAttribute("aria-valuenow", "33");
    // Nearly there isn't there.
    scrollTo(996);
    expect(bar).toHaveAttribute("aria-valuenow", "99");
    rerender(<Area label="Read" tone="glow" />);
    expect(bar).toHaveAttribute("aria-valuenow", "99");
    scrollTo(1000);
    expect(bar).toHaveAttribute("aria-valuenow", "100");
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });

  it("leaves what stands in a ring its role", () => {
    render(
      <Area variant="ring" label="Read">
        <button type="button">Next</button>
      </Area>,
    );
    expect(screen.getByRole("progressbar", { name: "Read" })).not.toContainElement(
      screen.getByRole("button", { name: "Next" }),
    );
  });

  it("stops listening when it goes away", () => {
    const { unmount } = render(
      <StrictMode>
        <Area />
      </StrictMode>,
    );
    unmount();
    expect(animations.every(({ cancel }) => cancel.mock.calls.length > 0)).toBe(true);
  });

  it("says nothing on a server, and passes on class, attributes, ref and tag", () => {
    expect(renderToString(<ScrollProgress />)).toContain("invisible");
    const ref = vi.fn();
    render(<ScrollProgress ref={ref} id="mine" className="z-50" render={<section />} />);
    const root = document.querySelector("#mine");
    expect(ref).toHaveBeenCalledWith(root);
    expect(root?.tagName).toBe("SECTION");
    expect(root).toHaveClass("z-50");
    expect(root).not.toHaveClass("z-30");
  });
});

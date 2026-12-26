import { act, fireEvent, render, screen } from "@testing-library/react";
import { Fragment, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  ScrollStory,
  type ScrollStoryProps,
  ScrollStoryStage,
  ScrollStoryStep,
  ScrollStorySteps,
} from "./scroll-story.js";

const names = ["a", "b", "c", "d"];
const steps = names.map((name) => (
  <ScrollStoryStep key={name} value={name}>
    Step {name} <a href={`#${name}`}>Port {name}</a>
  </ScrollStoryStep>
));
const picture = (value: string, index: number) => `Picture ${value} ${index}`;
const Story = (props: ScrollStoryProps) => (
  <div data-testid="panel" style={{ overflowY: "scroll" }}>
    <ScrollStory {...props}>
      <ScrollStorySteps>{steps}</ScrollStorySteps>
      <ScrollStoryStage>{picture}</ScrollStoryStage>
    </ScrollStory>
  </div>
);

function Owner({ late = 0 }) {
  const [value, setValue] = useState("a");
  const answer = (next: string) => void setTimeout(() => setValue(next), late);
  return <Story value={value} onValueChange={late ? answer : setValue} />;
}
const Mine = () => <ScrollStorySteps>{steps}</ScrollStorySteps>;

testEffectContract({
  slug: "scroll-story",
  render: (props) => (
    <ScrollStory {...props}>
      <ScrollStorySteps>{steps}</ScrollStorySteps>
      <ScrollStoryStage>{picture}</ScrollStoryStage>
    </ScrollStory>
  ),
});

const current = () =>
  [...document.querySelectorAll<HTMLElement>("[aria-current=step]")].map((el) => el.dataset.value);
const stage = () => document.querySelector("[data-scroll-story-stage]") as HTMLElement;
const panel = () => screen.getByTestId("panel");
const frame = () => act(() => void vi.advanceTimersByTime(16));
function scrollTo(top: number) {
  panel().scrollTop = top;
  panel().dispatchEvent(new Event("scroll"));
  frame();
}

describe("Scroll Story", () => {
  // A panel of 400 with the line at 200. Each step takes 300, and the first begins at 100.
  let isNarrow = false;
  beforeEach(() => {
    isNarrow = false;
    vi.useFakeTimers();
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(400);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(3000);
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
      new DOMRect(),
    ] as unknown as DOMRectList);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      const { testid, value } = (this as HTMLElement).dataset;
      if (testid === "panel") return new DOMRect(0, 0, 900, 400);
      if (this === stage()) return new DOMRect(isNarrow ? 0 : 500, 0, 400, 300);
      const top = 100 - (this.closest("[data-testid=panel]")?.scrollTop ?? 0);
      if (value) return new DOMRect(0, top + 300 * names.indexOf(value), 400, 250);
      return new DOMRect(0, top, 400, 1200);
    });
    // jsdom has none.
    Element.prototype.scrollTo = function (this: Element, to: ScrollToOptions) {
      this.scrollTop = to.top ?? 0;
      this.dispatchEvent(new Event("scroll"));
    } as typeof Element.prototype.scrollTo;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(Element.prototype, "scrollTo");
  });

  it("sends the first step and its picture from a server", () => {
    const html = renderToString(<Story />);
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toMatch(/data-value="a"[^>]*data-current=""/);
    // In the stage, and one more for each step where there is no room for that.
    expect(html.match(/Picture a 0/g)).toHaveLength(2);
    for (const other of ["Picture b 1", "Picture c 2", "Picture d 3"]) {
      expect(html.match(new RegExp(other, "g")), other).toHaveLength(1);
    }
  });

  it("is an ordered list that is read whole", () => {
    render(<Story />);
    expect(screen.getByRole("list").tagName).toBe("OL");
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
  });

  it("goes with the scrolling, and tells each change once", () => {
    const onValueChange = vi.fn();
    render(<Story onValueChange={onValueChange} />);
    expect(current()).toEqual(["a"]);
    expect(onValueChange).not.toHaveBeenCalled();
    scrollTo(190);
    expect(current()).toEqual(["a"]);
    scrollTo(210);
    expect(current()).toEqual(["b"]);
    expect(stage()).toHaveTextContent("Picture b 1");
    scrollTo(260);
    expect(onValueChange.mock.calls).toEqual([
      ["b", { reason: "scroll", event: expect.any(Event) }],
    ]);
  });

  it("visits nothing between when it jumps", () => {
    const onValueChange = vi.fn();
    render(<Story onValueChange={onValueChange} />);
    scrollTo(900);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["d"]);
    scrollTo(0);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["d", "a"]);
  });

  it("moves the line", () => {
    render(<Story line={1} />);
    expect(current()).toEqual(["b"]);
  });

  it("scrolls to a value from outside, and says nothing of it", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Story value="a" onValueChange={onValueChange} />);
    rerender(<Story value="c" onValueChange={onValueChange} />);
    await act(async () => void (await vi.advanceTimersByTimeAsync(400)));
    // c begins at 700, and comes to stand on the line at 200.
    expect(panel().scrollTop).toBe(501);
    expect(onValueChange).not.toHaveBeenCalled();
    scrollTo(0);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["a"]);
  });

  it("scrolls back to a step that it was at before", async () => {
    const { rerender } = render(<Story value="a" onValueChange={() => {}} />);
    const order = async (value: string) => {
      rerender(<Story value={value} onValueChange={() => {}} />);
      await act(async () => void (await vi.advanceTimersByTimeAsync(400)));
      return panel().scrollTop;
    };
    expect(await order("c")).toBe(501);
    expect(await order("b")).toBe(201);
    expect(await order("c")).toBe(501);
    // a begins at 100, which is above the line at the very start.
    expect(await order("a")).toBe(0);
  });

  it("obeys an owner who doesn't listen, also for a step that somebody has passed", async () => {
    const { rerender } = render(<Story value="a" />);
    for (const top of [210, 510, 820]) scrollTo(top);
    expect(current()).toEqual(["a"]);
    rerender(<Story value="b" />);
    await act(async () => void (await vi.advanceTimersByTimeAsync(400)));
    expect(panel().scrollTop).toBe(201);
  });

  it("doesn't take its own news for an order, however late they come back", () => {
    for (const late of [0, 700]) {
      const { unmount } = render(<Owner late={late} />);
      for (const top of [210, 510, 820]) scrollTo(top);
      for (let i = 0; i < 100; i++) frame();
      expect(panel().scrollTop, `${late} ms`).toBe(820);
      expect(current(), `${late} ms`).toEqual(["d"]);
      unmount();
    }
  });

  it("counts the line from below a picture that stays above the steps", () => {
    isNarrow = true;
    render(<Story narrow="sticky" />);
    // Of 400 the picture leaves the lower 100, with the line in the middle of it. b begins at 400.
    scrollTo(45);
    expect(current()).toEqual(["a"]);
    scrollTo(55);
    expect(current()).toEqual(["b"]);
  });

  it("draws no picture again that has its own step when another one is read", () => {
    const pictures = vi.fn(picture);
    render(
      <div data-testid="panel" style={{ overflowY: "scroll" }}>
        <ScrollStory>
          <ScrollStorySteps>{steps}</ScrollStorySteps>
          {/* As on a narrow screen. */}
          <ScrollStoryStage style={{ display: "none" }}>{pictures}</ScrollStoryStage>
        </ScrollStory>
      </div>,
    );
    expect(document.querySelectorAll("[data-scroll-story-picture]")).toHaveLength(4);
    pictures.mockClear();
    scrollTo(210);
    expect(current()).toEqual(["b"]);
    expect(pictures).not.toHaveBeenCalled();
  });

  it("makes a step current when its link gets the focus from the keyboard", () => {
    const onValueChange = vi.fn();
    render(<Story onValueChange={onValueChange} />);
    const link = screen.getByRole("link", { name: "Port c" });
    const matches = vi.spyOn(link, "matches");
    matches.mockReturnValue(false);
    fireEvent.focus(link);
    expect(current()).toEqual(["a"]);
    matches.mockReturnValue(true);
    fireEvent.focus(link);
    expect(current()).toEqual(["c"]);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: "focus" });
    // Where the browser has put it, another step may stand on the line. That changes nothing.
    frame();
    frame();
    scrollTo(20);
    expect(current()).toEqual(["c"]);
  });

  it("stays at its step when the window gets its focus back, and a link further up with it", () => {
    render(<Story />);
    const link = screen.getByRole("link", { name: "Port a" });
    vi.spyOn(link, "matches").mockReturnValue(true);
    act(() => link.focus());
    scrollTo(900);
    // The link keeps the focus of the page meanwhile.
    fireEvent.blur(link);
    fireEvent.focus(link);
    expect(current()).toEqual(["d"]);
    // Somebody who comes back to it with Tab is there.
    act(() => link.blur());
    act(() => link.focus());
    expect(current()).toEqual(["a"]);
  });

  it("draws the copies of the picture only until the browser says that nobody sees them", () => {
    render(<Story />);
    expect(document.querySelectorAll("[data-scroll-story-picture]")).toHaveLength(0);
    expect(stage()).toHaveTextContent("Picture a 0");
  });

  it("draws one picture for all steps as it is", () => {
    render(
      <ScrollStory layout="behind">
        <ScrollStoryStage>
          <p>One picture</p>
        </ScrollStoryStage>
        <ScrollStorySteps>
          <Fragment key="all">
            {steps}
            <ScrollStoryStep value="late">Late</ScrollStoryStep>
          </Fragment>
        </ScrollStorySteps>
      </ScrollStory>,
    );
    expect(screen.getAllByText("One picture")).toHaveLength(1);
  });

  it("works with steps inside a component of your own", () => {
    render(
      <div data-testid="panel" style={{ overflowY: "scroll" }}>
        <ScrollStory defaultValue="a">
          <Mine />
          <ScrollStoryStage>{(value) => `Picture ${value}`}</ScrollStoryStage>
        </ScrollStory>
      </div>,
    );
    scrollTo(520);
    expect(stage()).toHaveTextContent("Picture c");
  });

  it("does without steps", () => {
    const { container } = render(<ScrollStory>Nothing yet</ScrollStory>);
    expect(container).toHaveTextContent("Nothing yet");
  });

  it("says which part stands outside", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ScrollStoryStep value="a">A</ScrollStoryStep>)).toThrow(
      "ScrollStoryStep has to stand inside ScrollStory.",
    );
  });
});

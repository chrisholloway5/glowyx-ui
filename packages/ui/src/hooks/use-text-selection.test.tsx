import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type TextSelection,
  type UseTextSelectionOptions,
  useTextSelection,
} from "./use-text-selection.js";

/** What the hook answered last. */
let answer: TextSelection | null = null;

function Words({
  children = <p id="a">Hello world</p>,
  onPress,
  ...options
}: UseTextSelectionOptions & { children?: ReactNode; onPress?: (text?: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  answer = useTextSelection(ref, options);
  return (
    <>
      <p id="before">Before</p>
      <div ref={ref}>{children}</div>
      <p id="after">After</p>
      <button type="button" onClick={() => onPress?.(answer?.text)}>
        Quote
      </button>
    </>
  );
}

const draw = (ui: ReactNode = <Words />) => render(ui, { wrapper: StrictMode });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
/** jsdom says nothing of it by itself. */
const changed = () => fireEvent(document, new Event("selectionchange"));
const letters = (id: string) => document.getElementById(id)?.firstChild as Text;

function select(id: string, from: number, to: number, toId = id) {
  getSelection()?.setBaseAndExtent(letters(id), from, letters(toId), to);
  changed();
}
/** As somebody does it with a mouse. */
function drag(id: string, from: number, to: number, toId = id) {
  fireEvent.pointerDown(document.body);
  select(id, from, to, toId);
  fireEvent.pointerUp(document.body);
  wait(0);
}

let lines: DOMRect[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  // jsdom has no layout.
  Range.prototype.getClientRects = () => lines as unknown as DOMRectList;
});
afterEach(() => {
  getSelection()?.removeAllRanges();
  vi.useRealTimers();
  Reflect.deleteProperty(Range.prototype, "getClientRects");
});

describe("useTextSelection", () => {
  it("answers once the pointer is let go", () => {
    draw();
    fireEvent.pointerDown(document.body);
    select("a", 0, 5);
    wait(1000);
    expect(answer).toBeNull();
    fireEvent.pointerUp(document.body);
    wait(0);
    expect(answer?.text).toBe("Hello");
    expect(answer?.range.toString()).toBe("Hello");
  });

  it("answers for the keyboard after a rest of 300 ms", () => {
    draw();
    select("a", 0, 4);
    wait(299);
    select("a", 0, 5);
    wait(299);
    expect(answer).toBeNull();
    wait(1);
    expect(answer?.text).toBe("Hello");
  });

  it("answers null when a drag goes back to nothing", () => {
    draw();
    drag("a", 0, 5);
    fireEvent.pointerDown(document.body);
    select("a", 0, 8);
    select("a", 0, 0);
    fireEvent.pointerUp(document.body);
    wait(0);
    expect(answer).toBeNull();
  });

  it("has only the part inside of a selection that crosses the edge", () => {
    draw();
    drag("before", 2, 5, "a");
    expect(answer?.text).toBe("Hello");
    drag("a", 6, 3, "after");
    expect(answer?.text).toBe("world");
    drag("before", 0, 5, "after");
    expect(answer?.text).toBe("Hello world");
  });

  it("knows nothing of a selection beside the element", () => {
    draw();
    drag("after", 0, 5);
    expect(answer).toBeNull();
    drag("before", 0, 6);
    expect(answer).toBeNull();
  });

  it("puts a line break between blocks", () => {
    draw(
      <Words>
        <p id="a">First</p>
        <p id="b">Second</p>
      </Words>,
    );
    drag("a", 0, 6, "b");
    expect(answer?.text).toBe("First\n\nSecond");
  });

  it("still has the words in the click of a bar that took them away", () => {
    const onPress = vi.fn();
    draw(<Words onPress={onPress} />);
    drag("a", 0, 5);
    const button = screen.getByRole("button");
    fireEvent.pointerDown(button);
    getSelection()?.removeAllRanges();
    changed();
    wait(1000);
    fireEvent.pointerUp(button);
    fireEvent.click(button);
    expect(onPress).toHaveBeenCalledWith("Hello");
    wait(0);
    expect(answer).toBeNull();
  });

  it("answers null when the words are taken away or replaced", async () => {
    const { rerender } = draw();
    drag("a", 0, 5);
    rerender(<Words>{null}</Words>);
    await act(async () => {});
    expect(answer).toBeNull();

    rerender(<Words />);
    drag("a", 0, 5);
    expect(answer?.text).toBe("Hello");
    letters("a").data = "Something else";
    await act(async () => {});
    expect(answer).toBeNull();
  });

  it("doesn't see text in a field", () => {
    draw(
      <Words>
        <textarea id="a" defaultValue="Ada" />
      </Words>,
    );
    drag("a", 0, 3);
    expect(answer).toBeNull();
  });

  it("measures the last line each time it is asked", () => {
    draw();
    drag("a", 0, 11);
    const at = () => answer?.anchor.getBoundingClientRect().y;
    lines = [
      new DOMRect(50, 100, 200, 20),
      new DOMRect(0, 120, 80, 20),
      new DOMRect(0, 140, 0, 20),
    ];
    expect(at()).toBe(120);
    lines = [new DOMRect(50, 40, 200, 20), new DOMRect(0, 60, 80, 20)];
    expect(at()).toBe(60);
  });

  it("still has the words in the click of a finger, which comes a while after it is lifted", () => {
    const onPress = vi.fn();
    draw(<Words onPress={onPress} />);
    drag("a", 0, 5);
    const button = screen.getByRole("button");
    fireEvent.pointerDown(button, { pointerType: "touch" });
    getSelection()?.removeAllRanges();
    changed();
    fireEvent.pointerUp(button, { pointerType: "touch" });
    wait(250);
    fireEvent.click(button);
    expect(onPress).toHaveBeenCalledWith("Hello");
    wait(300);
    expect(answer).toBeNull();
  });

  it.each([
    ["moves without a button", () => fireEvent.pointerMove(document.body, { buttons: 0 })],
    ["a key", () => fireEvent.keyDown(document.body, { key: "Shift" })],
  ])("isn't deaf after a press whose end nobody heard of: %s", (_, goOn) => {
    draw();
    // As with the menu of the system, which keeps the end of the press to itself.
    fireEvent.pointerDown(document.body);
    goOn();
    select("a", 0, 5);
    wait(300);
    expect(answer?.text).toBe("Hello");
  });

  it("sees what was selected before it was turned on", () => {
    const { rerender } = draw(<Words enabled={false} />);
    drag("a", 0, 5);
    rerender(<Words />);
    wait(0);
    expect(answer?.text).toBe("Hello");
  });

  it("names the paragraph of the words, and has a new anchor when a box of bare words scrolls", () => {
    draw(
      <Words>
        <p id="a">Hello</p>
        <pre id="b">Bare words</pre>
      </Words>,
    );
    drag("a", 0, 5);
    expect(answer?.anchor.contextElement).toBe(document.getElementById("a"));
    const [first, box] = [answer?.anchor, document.getElementById("b") as HTMLElement];
    fireEvent.scroll(box);
    expect(answer?.anchor).toBe(first);
    drag("b", 0, 4);
    const second = answer;
    fireEvent.scroll(box);
    expect(answer?.anchor).not.toBe(second?.anchor);
    expect(answer?.text).toBe("Bare");
  });

  it("keeps its object while the same words are selected", () => {
    draw();
    drag("a", 0, 5);
    const first = answer;
    drag("a", 0, 5);
    expect(answer).toBe(first);
    drag("a", 0, 6);
    expect(answer).not.toBe(first);
  });

  it("counts neither spaces alone nor what is shorter than minLength", () => {
    const { rerender } = draw();
    drag("a", 5, 6);
    expect(answer).toBeNull();
    rerender(<Words minLength={5} />);
    drag("a", 0, 4);
    expect(answer).toBeNull();
    drag("a", 0, 5);
    expect(answer?.text).toBe("Hello");
  });

  it("clears the selection of the page", () => {
    draw();
    drag("a", 0, 5);
    act(() => answer?.clear());
    expect(answer).toBeNull();
    expect(getSelection()?.rangeCount).toBe(0);
  });

  it("listens to nothing while it isn't enabled, and after it has gone", () => {
    const { rerender, unmount } = draw();
    drag("a", 0, 5);
    rerender(<Words enabled={false} />);
    expect(answer).toBeNull();
    drag("a", 0, 6);
    expect(answer).toBeNull();
    rerender(<Words />);
    select("a", 0, 5);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("answers null on a server", () => {
    expect(renderToString(<Words />)).toContain("Hello world");
    expect(answer).toBeNull();
  });
});

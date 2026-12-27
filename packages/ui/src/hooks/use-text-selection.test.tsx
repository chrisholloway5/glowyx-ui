import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { type ReactNode, StrictMode, useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type TextSelection,
  type UseTextSelectionOptions,
  useTextSelection,
} from "./use-text-selection.js";

function Group({
  children,
  words = "Hello world",
  shown = true,
  ...options
}: UseTextSelectionOptions & { children?: ReactNode; words?: string; shown?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const selection = useTextSelection(ref, options);
  return (
    <>
      <p>Before</p>
      <div ref={ref} data-testid="words">
        {shown && words}
        {children}
      </div>
      <p>After</p>
      <output>{selection?.text ?? "none"}</output>
    </>
  );
}

const draw = (ui: ReactNode = <Group />) => render(ui, { wrapper: StrictMode });
const state = () => screen.getByRole("status").textContent;

/** The first text node of an element, for making a selection over it. */
function text(parent: Element): Node {
  const node = parent.firstChild;
  if (!node) throw new Error("Nothing to select.");
  return node;
}

/** Puts the selection over part of the words, as a drag would, and tells of it. */
function select(from: number, to: number) {
  const selection = window.getSelection();
  if (!selection) throw new Error("The page has no selection.");
  const range = document.createRange();
  range.setStart(text(screen.getByTestId("words")), from);
  range.setEnd(text(screen.getByTestId("words")), to);
  selection.removeAllRanges();
  selection.addRange(range);
  act(() => {
    document.dispatchEvent(new Event("selectionchange"));
  });
}

/** Puts the selection over a whole element, and tells of it. */
function selectOver(start: Element, end: Element) {
  const selection = window.getSelection();
  if (!selection) throw new Error("The page has no selection.");
  const range = document.createRange();
  range.setStart(text(start), 0);
  range.setEnd(text(end), text(end).textContent?.length ?? 0);
  selection.removeAllRanges();
  selection.addRange(range);
  act(() => {
    document.dispatchEvent(new Event("selectionchange"));
  });
}

/** A selection over the words, with the pointer down, as a drag is. */
function drag(from: number, to: number) {
  fireEvent.pointerDown(document.body);
  select(from, to);
  fireEvent.pointerUp(document.body);
}

afterEach(() => {
  vi.useRealTimers();
  window.getSelection()?.removeAllRanges();
});

describe("useTextSelection", () => {
  it("stays null until the pointer is let go", () => {
    draw();
    expect(state()).toBe("none");
    drag(0, 5);
    expect(state()).toBe("Hello");
  });

  it("counts a selection made with the keyboard after a rest", () => {
    vi.useFakeTimers();
    draw();
    select(0, 5);
    expect(state()).toBe("none");
    act(() => vi.advanceTimersByTime(299));
    expect(state()).toBe("none");
    act(() => vi.advanceTimersByTime(1));
    expect(state()).toBe("Hello");
  });

  it("counts only the part inside when the selection crosses the border", () => {
    draw();
    fireEvent.pointerDown(document.body);
    selectOver(screen.getByText("Before"), screen.getByText("After"));
    fireEvent.pointerUp(document.body);
    expect(state()).toBe("Hello world");
  });

  it("answers null when React takes the selected words away", () => {
    vi.useFakeTimers();
    const { rerender } = draw();
    drag(0, 5);
    expect(state()).toBe("Hello");
    rerender(<Group shown={false} />);
    act(() => {
      document.dispatchEvent(new Event("selectionchange"));
    });
    act(() => vi.advanceTimersByTime(400));
    expect(state()).toBe("none");
  });

  it("does not see text in an input", () => {
    draw(
      <Group>
        <textarea aria-label="Note" defaultValue="Ada" />
      </Group>,
    );
    const selection = window.getSelection();
    if (!selection) throw new Error("The page has no selection.");
    const field = screen.getByLabelText("Note");
    const node = field.firstChild ?? field;
    const range = document.createRange();
    range.setStart(node, 0);
    range.setEnd(node, Math.min(3, node.textContent?.length ?? 0));
    selection.removeAllRanges();
    selection.addRange(range);
    act(() => {
      document.dispatchEvent(new Event("selectionchange"));
    });
    expect(state()).toBe("none");
  });

  it("reads the place of the bar when it is asked for, not when it is made", () => {
    const held: { current: TextSelection | null } = { current: null };
    const Probe = () => {
      const ref = useRef<HTMLDivElement>(null);
      const selection = useTextSelection(ref);
      held.current = selection;
      return (
        <div ref={ref} data-testid="words">
          Hello world
        </div>
      );
    };
    render(<Probe />);
    drag(0, 5);
    const anchor = held.current?.anchor;
    if (!anchor) throw new Error("Nothing is selected.");
    const range = held.current.range;
    let calls = 0;
    range.getBoundingClientRect = () => {
      calls += 1;
      return new DOMRect(calls * 10, 0, 0, 0);
    };
    expect(anchor.getBoundingClientRect().x).toBe(10);
    expect(anchor.getBoundingClientRect().x).toBe(20);
  });

  it("keeps the same object while the words and the place are the same", () => {
    const held: { current: TextSelection | null } = { current: null };
    const Probe = () => {
      const ref = useRef<HTMLDivElement>(null);
      const selection = useTextSelection(ref);
      held.current = selection;
      return (
        <div ref={ref} data-testid="words">
          Hello world
        </div>
      );
    };
    render(<Probe />);
    drag(0, 5);
    const first = held.current;
    drag(0, 5);
    expect(held.current).toBe(first);
  });

  it("ignores a selection of spaces alone", () => {
    draw(<Group words="   " />);
    drag(0, 3);
    expect(state()).toBe("none");
  });

  it("ignores a selection shorter than minLength", () => {
    draw(<Group minLength={6} />);
    drag(0, 5);
    expect(state()).toBe("none");
  });

  it("clears the selection and answers null again", () => {
    const held: { current: TextSelection | null } = { current: null };
    const Probe = () => {
      const ref = useRef<HTMLDivElement>(null);
      const selection = useTextSelection(ref);
      held.current = selection;
      return (
        <div ref={ref} data-testid="words">
          Hello world
        </div>
      );
    };
    render(<Probe />);
    drag(0, 5);
    expect(held.current?.text).toBe("Hello");
    act(() => held.current?.clear());
    expect(held.current).toBeNull();
    expect(window.getSelection()?.rangeCount).toBe(0);
  });

  it("starts again when minLength or enabled changes in the middle", () => {
    const { rerender } = draw();
    drag(0, 5);
    expect(state()).toBe("Hello");
    rerender(<Group minLength={6} />);
    expect(state()).toBe("none");
    rerender(<Group enabled={false} />);
    expect(state()).toBe("none");
    rerender(<Group />);
    expect(state()).toBe("none");
  });

  it("leaves nothing behind when it goes", () => {
    vi.useFakeTimers();
    const held: { current: TextSelection | null } = { current: null };
    const Probe = () => {
      const ref = useRef<HTMLDivElement>(null);
      const selection = useTextSelection(ref);
      held.current = selection;
      return (
        <div ref={ref} data-testid="words">
          Hello world
        </div>
      );
    };
    const { unmount } = render(<Probe />);
    drag(0, 5);
    expect(held.current?.text).toBe("Hello");
    unmount();
    // A rest that was still to come, and an event of a page that is gone, change nothing.
    act(() => vi.advanceTimersByTime(1000));
    act(() => {
      document.dispatchEvent(new Event("selectionchange"));
    });
    fireEvent.pointerUp(document.body);
    expect(held.current?.text).toBe("Hello");
    expect(document.querySelector("[data-testid=words]")).toBeNull();
  });

  it("answers null on a server, and does not throw", () => {
    const html = renderToString(<Group />);
    expect(html).toContain("none");
  });
});

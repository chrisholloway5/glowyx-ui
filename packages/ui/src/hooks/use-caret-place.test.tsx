import { renderHook } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCaretPlace } from "./use-caret-place.js";

// jsdom lays nothing out: the places themselves are tested in a browser, in e2e/items.

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

/** Puts an element in the page, and keeps each mirror that is laid out for it. */
function setup<K extends "input" | "textarea" | "div">(tag: K, value = "") {
  const element = document.createElement(tag);
  if ("value" in element) element.value = value;
  document.body.append(element);
  const mirrors: HTMLElement[] = [];
  const append = document.body.append.bind(document.body);
  vi.spyOn(document.body, "append").mockImplementation((...nodes) => {
    mirrors.push(...(nodes as HTMLElement[]));
    append(...nodes);
  });
  const ref = { current: element as HTMLElement | null };
  const hook = renderHook(() => useCaretPlace(ref), { wrapper: StrictMode });
  // The first mark stands where the caret is asked for, and parts the text there.
  const starts = vi.spyOn(Range.prototype, "setStart");
  const before = () => mirrors.at(-1)?.textContent?.slice(0, starts.mock.lastCall?.[1]);
  return { element: element as HTMLElementTagNameMap[K], ref, mirrors, before, ...hook };
}

function Server() {
  const ref = useRef<HTMLTextAreaElement>(null);
  const { getRect } = useCaretPlace(ref);
  return <p>{typeof getRect}</p>;
}

describe("useCaretPlace", () => {
  it("lays the text out once more, up to the caret and after it, and leaves nothing behind", () => {
    const { element, mirrors, before, result } = setup("textarea", "hello world");
    element.style.letterSpacing = "2px";
    element.setSelectionRange(5, 5);
    expect(result.current.getRect()).toBeInstanceOf(DOMRect);
    expect(before()).toBe("hello");
    expect(mirrors[0]?.textContent).toBe("hello world");
    expect(mirrors[0]?.style.letterSpacing).toBe("2px");
    expect(mirrors[0]?.isConnected).toBe(false);
    result.current.getRect(7);
    expect(before()).toBe("hello w");
  });

  it("goes by the end that moves, and by the end of a field that doesn't say", () => {
    const { element, before, result } = setup("input", "abc");
    element.setSelectionRange(1, 3, "backward");
    result.current.getRect();
    expect(before()).toBe("a");
    element.setSelectionRange(1, 3, "forward");
    result.current.getRect();
    expect(before()).toBe("abc");
    element.setSelectionRange(0, 0);
    element.type = "email";
    result.current.getRect();
    expect(before()).toBe("abc");
  });

  it("tells no place in a password, which is never written into the page", () => {
    const { element, mirrors, result } = setup("input", "secret");
    element.type = "password";
    expect(result.current.getRect(2)).toBeNull();
    expect(mirrors).toHaveLength(0);
  });

  it("tells no place in an input that nobody writes in", () => {
    const { element, mirrors, result } = setup("input");
    for (const type of ["date", "color", "range", "checkbox", "file"]) {
      element.type = type;
      expect(result.current.getRect()).toBeNull();
    }
    expect(mirrors).toHaveLength(0);
  });

  it("lays out no more than the line that the caret is in", () => {
    const { mirrors, result } = setup("textarea", "one\ntwo\nthree");
    result.current.getRect(5);
    expect(mirrors.at(-1)?.textContent).toBe("one\ntwo");
    // An empty line gets a letter without a width, and the caret stands before it.
    result.current.getRect(3);
    expect(mirrors.at(-1)?.textContent).toBe("one\u200b");
  });

  it("knows no caret in an editor that hasn't the selection", () => {
    const { element, result } = setup("div");
    element.innerHTML = "<p>One</p>";
    const other = document.createElement("p");
    other.textContent = "Elsewhere";
    document.body.append(other);
    expect(result.current.getRect()).toBeNull();
    getSelection()?.collapse(other.firstChild, 2);
    expect(result.current.getRect()).toBeNull();
  });

  it("gives a popover the field itself where there is no caret", () => {
    const { element, ref, result } = setup("div");
    const box = new DOMRect(3, 4, 50, 20);
    vi.spyOn(element, "getBoundingClientRect").mockReturnValue(box);
    expect(result.current.anchor.getBoundingClientRect()).toBe(box);
    expect(result.current.anchor.contextElement).toBe(element);
    element.remove();
    expect(result.current.getRect()).toBeNull();
    ref.current = null;
    expect(result.current.getRect()).toBeNull();
    expect(result.current.anchor.getBoundingClientRect()).toMatchObject({ width: 0, height: 0 });
    expect(result.current.anchor.contextElement).toBeUndefined();
  });

  it("is the same in every render, and does nothing on a server", () => {
    const { result, rerender } = setup("textarea");
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
    expect(renderToString(<Server />)).toBe("<p>function</p>");
  });
});

import { act, render, renderHook, screen } from "@testing-library/react";
import { StrictMode, useLayoutEffect, useRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MockIntersectionObserver, MockResizeObserver } from "../../test/observers.js";
import { type RectTarget, type UseTargetRectOptions, useTargetRect } from "./use-target-rect.js";

type Box = [x: number, y: number, width: number, height: number];

/** jsdom lays nothing out: an element is where `data-box` says, and has no box without it. */
function boxOf(this: Element): DOMRect {
  const [x = 0, y = 0, width = 0, height = 0] = (this.getAttribute("data-box") ?? "")
    .split(" ")
    .map(Number) as Partial<Box>;
  return new DOMRect(x, y, width, height);
}

class TestRect {
  constructor(
    readonly x = 0,
    readonly y = 0,
    readonly width = 0,
    readonly height = 0,
  ) {}
  get left() {
    return this.x;
  }
  get top() {
    return this.y;
  }
  get right() {
    return this.x + this.width;
  }
  get bottom() {
    return this.y + this.height;
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("DOMRect", TestRect);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(boxOf);
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function add(box: Box | null, attributes: Record<string, string> = { "data-tour": "save" }) {
  const element = document.createElement("button");
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  if (box) element.setAttribute("data-box", box.join(" "));
  document.body.append(element);
  return element;
}

/** Lets time pass, the observers' callbacks and the frames in it included. */
const wait = (ms = 100) => act(() => vi.advanceTimersByTimeAsync(ms));

const target = '[data-tour="save"]';

const follow = (first: RectTarget, options?: UseTargetRectOptions) =>
  renderHook(({ to, with: given }) => useTargetRect(to, given), {
    initialProps: { to: first, with: options },
  });

const places = ({ x, y, width, height }: DOMRect): Box => [x, y, width, height];

function ByRef({ tag: Tag }: { tag?: "em" | "b" }) {
  const ref = useRef<HTMLElement>(null);
  const { status, element } = useTargetRect(ref);
  return (
    <>
      <output>{`${status} ${element?.localName}`}</output>
      {Tag && <Tag ref={ref} data-box="10 20 100 40" />}
    </>
  );
}

function Status() {
  return <p>{useTargetRect(target, { padding: 8 }).status}</p>;
}

describe("useTargetRect", () => {
  it("finds an element that is there, and gives its place", () => {
    const element = add([10, 20, 100, 40]);
    const { result } = follow(target);
    expect(result.current.status).toBe("found");
    expect(result.current.element).toBe(element);
    expect(places(result.current.rect as DOMRect)).toEqual([10, 20, 100, 40]);
  });

  it("finds an element that mounts a second later", async () => {
    const { result } = follow(target);
    expect(result.current).toEqual({ status: "waiting", element: null, rect: null });
    await wait(1000);
    const element = add([10, 20, 100, 40]);
    await wait();
    expect(result.current.element).toBe(element);
  });

  it("reports missing after the timeout, and still finds an element that comes after it", async () => {
    const { result } = follow(target, { timeout: 500 });
    await wait(499);
    expect(result.current.status).toBe("waiting");
    await wait(1);
    expect(result.current).toEqual({ status: "missing", element: null, rect: null });
    await wait(5000);
    add([10, 20, 100, 40]);
    await wait();
    expect(result.current.status).toBe("found");
  });

  it("still finds an element after the timeout when nothing announces it", async () => {
    const element = add(null);
    const { result } = follow(target, { timeout: 500 });
    await wait(1000);
    expect(result.current.status).toBe("missing");
    // As at the end of an animation that grows from nothing.
    vi.mocked(element.getBoundingClientRect).mockImplementation(() => new DOMRect(10, 5, 100, 40));
    await wait(300);
    expect(result.current.status).toBe("found");
  });

  it("waits for ever with an infinite timeout", async () => {
    const { result } = follow(target, { timeout: Number.POSITIVE_INFINITY });
    await wait(60_000);
    expect(result.current.status).toBe("waiting");
  });

  it("looks once more before it says missing, since a hidden tab draws no frames", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 1);
    const { result } = follow(target, { timeout: 500 });
    add([10, 20, 100, 40]);
    await wait(500);
    expect(result.current.status).toBe("found");
  });

  it("is idle without a target, and lets go of everything", async () => {
    add([10, 20, 100, 40]);
    const { result, rerender } = follow(target);
    await wait();
    rerender({ to: null, with: undefined });
    expect(result.current).toEqual({ status: "idle", element: null, rect: null });
    expect(MockResizeObserver.instances.size).toBe(0);
    expect(MockIntersectionObserver.instances.size).toBe(0);
    await wait(5000);
    expect(result.current.status).toBe("idle");
  });

  it("starts anew when a target comes back", () => {
    const element = add([10, 20, 100, 40]);
    const seen: string[] = [];
    const { rerender } = renderHook(
      ({ to }: { to: string | null }) => seen.push(useTargetRect(to).status),
      { initialProps: { to: target as string | null } },
    );
    rerender({ to: null });
    element.remove();
    seen.length = 0;
    rerender({ to: target });
    expect(new Set(seen)).toEqual(new Set(["waiting"]));
  });

  it("never gives the old target's place for a new target", async () => {
    add([10, 20, 100, 40]);
    const seen: string[] = [];
    const { rerender } = renderHook(
      ({ to }) => {
        const { status } = useTargetRect(to);
        seen.push(`${to} ${status}`);
      },
      { initialProps: { to: target } },
    );
    rerender({ to: "#later" });
    await wait();
    expect(seen).not.toContain("#later found");
    expect(seen).toContain("#later waiting");
  });

  it("counts an element without a box, or a hidden one, as not there yet", async () => {
    const element = add(null);
    const { result } = follow(target);
    expect(result.current.status).toBe("waiting");
    element.setAttribute("data-box", "10 20 100 40");
    await wait();
    expect(result.current.status).toBe("found");
    element.style.visibility = "hidden";
    await wait();
    expect(result.current).toEqual({ status: "waiting", element: null, rect: null });
    await wait(3000);
    expect(result.current.status).toBe("missing");
  });

  it("takes the first of several that can be seen", () => {
    add(null);
    const second = add([10, 20, 100, 40]);
    add([10, 80, 100, 40]);
    expect(follow(target).result.current.element).toBe(second);
  });

  it("finds the element again after it is replaced", async () => {
    const first = add([10, 20, 100, 40]);
    const { result } = follow(target);
    const statuses: string[] = [];
    first.remove();
    const second = add([30, 20, 100, 40]);
    await wait();
    statuses.push(result.current.status);
    expect(statuses).toEqual(["found"]);
    expect(result.current.element).toBe(second);
    expect([...MockResizeObserver.instances].flatMap((one) => [...one.elements])).toEqual([second]);

    second.remove();
    await wait();
    expect(result.current.status).toBe("waiting");
    const third = add([50, 20, 100, 40]);
    await wait();
    expect(result.current.element).toBe(third);
  });

  it("lets go of an element that no longer matches", async () => {
    const first = add([10, 20, 100, 40]);
    const second = add([10, 80, 100, 40], {});
    const { result } = follow(target);
    first.removeAttribute("data-tour");
    second.setAttribute("data-tour", "save");
    await wait();
    expect(result.current.element).toBe(second);
  });

  it("follows a scroll in any box of the page", async () => {
    const box = document.body.appendChild(document.createElement("div"));
    const element = add([10, 20, 100, 40]);
    box.append(element);
    const { result } = follow(target);
    await wait();
    // Not through an attribute, which would be noticed by itself.
    vi.mocked(element.getBoundingClientRect).mockImplementation(() => new DOMRect(10, 5, 100, 40));
    box.dispatchEvent(new Event("scroll"));
    await wait();
    expect(result.current.rect?.y).toBe(5);
  });

  it("gives the part that a scrolling box shows, and null when it shows none", async () => {
    const box = document.body.appendChild(document.createElement("div"));
    box.style.overflow = "auto";
    box.setAttribute("data-box", "0 0 200 100");
    const element = add([10, 80, 100, 40]);
    box.append(element);
    const { result } = follow(target);
    expect(places(result.current.rect as DOMRect)).toEqual([10, 80, 100, 20]);
    element.setAttribute("data-box", "10 100 100 40");
    await wait();
    expect(result.current).toEqual({ status: "found", element, rect: null });
  });

  it("isn't cut by a box that doesn't hold it", () => {
    const box = document.body.appendChild(document.createElement("div"));
    box.style.overflow = "hidden";
    box.setAttribute("data-box", "0 0 200 100");
    const element = add([10, 80, 100, 40]);
    element.style.position = "fixed";
    box.append(element);
    expect(follow(target).result.current.rect?.height).toBe(40);
  });

  it("adds the padding on every side, and changes it without a new search", () => {
    add([10, 20, 100, 40]);
    const { result, rerender } = follow(target, { padding: 8 });
    expect(places(result.current.rect as DOMRect)).toEqual([2, 12, 116, 56]);
    rerender({ to: target, with: { padding: 0 } });
    expect(places(result.current.rect as DOMRect)).toEqual([10, 20, 100, 40]);
  });

  it("keeps the same answer while nothing changes", async () => {
    add([10, 20, 100, 40]);
    const { result, rerender } = follow(target);
    const before = result.current;
    document.body.append(document.createElement("p"));
    await wait();
    rerender({ to: target, with: undefined });
    expect(result.current).toBe(before);
  });

  it("asks for no frames once everything is still", async () => {
    add([10, 20, 100, 40]);
    follow(target);
    await wait(500);
    const ask = vi.spyOn(globalThis, "requestAnimationFrame");
    await wait(1000);
    expect(ask).not.toHaveBeenCalled();
  });

  it("follows a ref whose element comes and is replaced", async () => {
    const { rerender } = render(<ByRef />, { wrapper: StrictMode });
    expect(screen.getByRole("status")).toHaveTextContent("waiting undefined");
    rerender(<ByRef tag="em" />);
    expect(screen.getByRole("status")).toHaveTextContent("found em");
    rerender(<ByRef tag="b" />);
    expect(screen.getByRole("status")).toHaveTextContent("found b");
    rerender(<ByRef />);
    expect(screen.getByRole("status")).toHaveTextContent("waiting undefined");
  });

  it("takes a function written inline, and uses the latest", async () => {
    add([10, 20, 100, 40], { id: "one" });
    add([10, 80, 100, 40], { id: "two" });
    const { result, rerender } = renderHook(
      ({ id }) => useTargetRect(() => document.getElementById(id)),
      { initialProps: { id: "one" } },
    );
    expect(result.current.element?.id).toBe("one");
    rerender({ id: "two" });
    expect(result.current.element?.id).toBe("two");
  });

  it("reports a selector that isn't one, and doesn't break the page", async () => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const { result } = follow("[data-tour=");
    await wait(3000);
    expect(result.current.status).toBe("missing");
    expect(report).toHaveBeenCalledTimes(1);
  });

  it("stops listening on unmount", async () => {
    const ofDocument = vi.spyOn(document, "removeEventListener");
    const ofWindow = vi.spyOn(window, "removeEventListener");
    const unwatched = vi.spyOn(MutationObserver.prototype, "disconnect");
    add([10, 20, 100, 40]);
    const { unmount } = follow(target);
    await wait();
    unwatched.mockClear();
    unmount();
    expect(ofDocument).toHaveBeenCalledWith("scroll", expect.any(Function), expect.anything());
    expect(ofWindow).toHaveBeenCalledWith("resize", expect.any(Function));
    expect(unwatched).toHaveBeenCalled();
    expect(MockResizeObserver.instances.size).toBe(0);
    expect(MockIntersectionObserver.instances.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("lets go of everything when finding the element ends the search", async () => {
    const { result } = renderHook(() => {
      const [done, setDone] = useState(false);
      const { status } = useTargetRect(done ? null : target);
      useLayoutEffect(() => {
        if (status === "found") setDone(true);
      }, [status]);
      return status;
    });
    await wait();
    add([10, 20, 100, 40]);
    await wait();
    expect(result.current).toBe("idle");
    expect(MockResizeObserver.instances.size).toBe(0);
    expect(MockIntersectionObserver.instances.size).toBe(0);
  });

  it("is waiting on the server", () => {
    expect(renderToString(<Status />)).toBe("<p>waiting</p>");
  });
});

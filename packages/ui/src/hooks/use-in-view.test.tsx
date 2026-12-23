import { act, render, screen, waitFor } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MockIntersectionObserver, triggerIntersection } from "../../test/observers.js";
import { useInView } from "./use-in-view.js";

function Probe() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  return (
    <div ref={ref} data-testid="probe">
      {String(inView)}
    </div>
  );
}

/** A section that shows something else until its element is there, as a page does with a skeleton. */
function Late({
  tag: Tag,
  rootMargin,
  onRender,
}: {
  tag?: "section" | "article";
  rootMargin?: string;
  onRender?: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { rootMargin });
  onRender?.();
  return (
    <>
      <output>{String(inView)}</output>
      {Tag ? <Tag ref={ref} data-testid="late" /> : <p>Loading</p>}
    </>
  );
}

/** Every element that some observer is watching. */
function watched(): Element[] {
  return [...MockIntersectionObserver.instances].flatMap((observer) => [...observer.elements]);
}

describe("useInView", () => {
  it("is false until the element intersects, then true", () => {
    render(<Probe />);
    const el = screen.getByTestId("probe");
    expect(el).toHaveTextContent("false");
    act(() => triggerIntersection(el, true));
    expect(el).toHaveTextContent("true");
    act(() => triggerIntersection(el, false));
    expect(el).toHaveTextContent("false");
  });

  it("returns true when IntersectionObserver is unavailable", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    try {
      render(<Probe />);
      expect(screen.getByTestId("probe")).toHaveTextContent("true");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("disconnects its observer on unmount", () => {
    const disconnect = vi.spyOn(MockIntersectionObserver.prototype, "disconnect");
    const { unmount } = render(<Probe />);
    expect(MockIntersectionObserver.instances.size).toBe(1);
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
    disconnect.mockRestore();
  });

  it("notices an element that mounts after the first render", () => {
    const { rerender } = render(<Late />);
    expect(watched()).toEqual([]);
    rerender(<Late tag="section" />);
    const el = screen.getByTestId("late");
    expect(watched()).toEqual([el]);
    act(() => triggerIntersection(el, true));
    expect(screen.getByRole("status")).toHaveTextContent("true");
  });

  it("follows the ref to another element, and lets the old one go", () => {
    const { rerender } = render(<Late tag="section" />);
    act(() => triggerIntersection(screen.getByTestId("late"), true));
    rerender(<Late tag="article" />);
    const el = screen.getByTestId("late");
    expect(el.tagName).toBe("ARTICLE");
    expect(watched()).toEqual([el]);
    expect(MockIntersectionObserver.instances.size).toBe(1);
    // It keeps its word until the new element has been looked at.
    expect(screen.getByRole("status")).toHaveTextContent("true");
    act(() => triggerIntersection(el, false));
    expect(screen.getByRole("status")).toHaveTextContent("false");
  });

  it("says false when the element goes away, and keeps no observer", async () => {
    const { rerender } = render(<Late tag="section" />);
    act(() => triggerIntersection(screen.getByTestId("late"), true));
    rerender(<Late />);
    expect(MockIntersectionObserver.instances.size).toBe(0);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("false"));
  });

  it("stays true when the element goes away and is back at once", async () => {
    const { rerender } = render(<Late tag="section" />);
    act(() => triggerIntersection(screen.getByTestId("late"), true));
    rerender(<Late />);
    rerender(<Late tag="section" />);
    act(() => triggerIntersection(screen.getByTestId("late"), true));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.getByRole("status")).toHaveTextContent("true");
  });

  it("neither renders again nor observes again while nothing changes", async () => {
    const observe = vi.spyOn(MockIntersectionObserver.prototype, "observe");
    const onRender = vi.fn();
    const { rerender } = render(<Late tag="section" onRender={onRender} />);
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(onRender).toHaveBeenCalledTimes(1);
    rerender(<Late tag="section" onRender={onRender} />);
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(onRender).toHaveBeenCalledTimes(2);
    expect(observe).toHaveBeenCalledTimes(1);
    observe.mockRestore();
  });

  it("observes again with a new rootMargin", () => {
    const { rerender } = render(<Late tag="section" rootMargin="0px" />);
    rerender(<Late tag="section" rootMargin="100px" />);
    const observers = [...MockIntersectionObserver.instances];
    expect(observers.map((observer) => observer.rootMargin)).toEqual(["100px"]);
  });

  it("watches once, and still watches, under StrictMode", () => {
    const wrapper = ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>;
    const { unmount } = render(<Late tag="section" />, { wrapper });
    expect(watched()).toEqual([screen.getByTestId("late")]);
    act(() => triggerIntersection(screen.getByTestId("late"), true));
    expect(screen.getByRole("status")).toHaveTextContent("true");
    unmount();
    expect(MockIntersectionObserver.instances.size).toBe(0);
  });

  it("turns true when a server-rendered page wakes up without IntersectionObserver", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(<Probe />);
    try {
      const root = await act(async () => hydrateRoot(box, <Probe />));
      expect(screen.getByTestId("probe")).toHaveTextContent("true");
      act(() => root.unmount());
    } finally {
      box.remove();
      vi.unstubAllGlobals();
    }
  });

  it("starts false on the server, whatever the browser turns out to have", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    try {
      expect(renderToString(<Probe />)).toContain("false");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

import { act, render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MockResizeObserver, triggerResize } from "../../test/observers.js";
import { type UseResizeObserverOptions, useResizeObserver } from "./use-resize-observer.js";

const rendered = vi.fn();

function Box({
  onResize,
  tag: Tag = "div",
  shown = true,
  ...options
}: UseResizeObserverOptions & {
  onResize: Parameters<typeof useResizeObserver>[1];
  tag?: "div" | "section";
  shown?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useResizeObserver(ref, onResize, options);
  rendered();
  return shown ? <Tag ref={ref} data-testid="box" /> : null;
}

const box = () => screen.getByTestId("box");

describe("useResizeObserver", () => {
  it("reports each size with its entry, and renders nothing", () => {
    const onResize = vi.fn();
    render(<Box onResize={onResize} />);
    rendered.mockClear();
    triggerResize(box(), 100, 50);
    triggerResize(box(), 120, 50);
    expect(onResize.mock.calls.map(([size]) => size)).toEqual([
      { width: 100, height: 50 },
      { width: 120, height: 50 },
    ]);
    expect(onResize.mock.lastCall?.[1].target).toBe(box());
    expect(rendered).not.toHaveBeenCalled();
  });

  it("calls the newest function, without a new watch for it", () => {
    const observe = vi.spyOn(MockResizeObserver.prototype, "observe");
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Box onResize={first} />);
    rerender(<Box onResize={second} />);
    triggerResize(box(), 100, 50);
    expect(observe).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    observe.mockRestore();
  });

  it("follows a replaced element, and says nothing when it goes", () => {
    const onResize = vi.fn();
    const { rerender } = render(<Box onResize={onResize} />);
    const old = box();
    rerender(<Box onResize={onResize} tag="section" />);
    triggerResize(old, 10, 10);
    expect(onResize).not.toHaveBeenCalled();
    triggerResize(box(), 20, 20);
    expect(onResize).toHaveBeenCalledTimes(1);
    rerender(<Box onResize={onResize} shown={false} />);
    expect(onResize).toHaveBeenCalledTimes(1);
    expect(MockResizeObserver.instances.size).toBe(0);
  });

  it("watches the other box when asked to", () => {
    const observe = vi.spyOn(MockResizeObserver.prototype, "observe");
    const { rerender } = render(<Box onResize={() => {}} />);
    rerender(<Box onResize={() => {}} box="content-box" />);
    expect(observe.mock.calls.map((call) => (call as unknown[])[1])).toEqual([
      { box: "border-box" },
      { box: "content-box" },
    ]);
    expect(MockResizeObserver.instances.size).toBe(1);
    observe.mockRestore();
  });

  it("ends with enabled false and on unmount, also in StrictMode", () => {
    const { rerender, unmount } = render(<Box onResize={() => {}} />, { wrapper: StrictMode });
    expect(MockResizeObserver.instances.size).toBe(1);
    rerender(<Box onResize={() => {}} enabled={false} />);
    expect(MockResizeObserver.instances.size).toBe(0);
    rerender(<Box onResize={() => {}} />);
    expect(MockResizeObserver.instances.size).toBe(1);
    act(unmount);
    expect(MockResizeObserver.instances.size).toBe(0);
  });

  it("does nothing on a server", () => {
    expect(renderToString(<Box onResize={() => {}} />)).toContain("box");
  });
});

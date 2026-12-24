import { act, render, renderHook, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWindowSize } from "./use-window-size.js";

const [startWidth, startHeight] = [window.innerWidth, window.innerHeight];

function resize(width: number, height = 600): void {
  Object.assign(window, { innerWidth: width, innerHeight: height });
  window.dispatchEvent(new Event("resize"));
}
const nextFrame = () => act(() => vi.advanceTimersToNextFrame());

const drawn = vi.fn();
function Size() {
  const size = useWindowSize();
  drawn();
  return <p>{size ? `${size.width} by ${size.height}` : "unknown"}</p>;
}

beforeEach(() => {
  vi.useFakeTimers();
  resize(800);
  drawn.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  resize(startWidth, startHeight);
});

describe("useWindowSize", () => {
  it("is right in the first render, and follows the window", () => {
    render(<Size />);
    expect(screen.getByText("800 by 600")).toBeInTheDocument();
    expect(drawn).toHaveBeenCalledTimes(1);
    resize(500, 700);
    nextFrame();
    expect(screen.getByText("500 by 700")).toBeInTheDocument();
  });

  it("renders once for many events in one frame", () => {
    render(<Size />);
    for (const width of [790, 780, 770]) resize(width);
    nextFrame();
    expect(screen.getByText("770 by 600")).toBeInTheDocument();
    expect(drawn).toHaveBeenCalledTimes(2);
  });

  it("keeps the same object, and doesn't render, when nothing changed", () => {
    const { result, rerender } = renderHook(() => {
      drawn();
      return useWindowSize();
    });
    const first = result.current;
    resize(700);
    resize(800);
    nextFrame();
    expect(drawn).toHaveBeenCalledTimes(1);
    rerender();
    expect(result.current).toBe(first);
  });

  it("listens once for many components, and not at all without one", () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const resizes = (spy: typeof add | typeof remove) =>
      spy.mock.calls.filter(([type]) => type === "resize").length;
    const { rerender, unmount } = render([<Size key="a" />, <Size key="b" />]);
    expect(resizes(add)).toBe(1);
    rerender([<Size key="b" />]);
    expect(resizes(remove)).toBe(0);
    resize(640);
    unmount();
    expect(resizes(remove)).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("is right for who comes after a time without listeners", () => {
    render(<Size />).unmount();
    resize(480);
    render(<Size />, { wrapper: StrictMode });
    expect(screen.getByText("480 by 600")).toBeInTheDocument();
  });

  it("is undefined on a server, and hydrates without a mismatch", () => {
    const error = vi.spyOn(console, "error");
    const page = document.createElement("div");
    page.innerHTML = renderToString(<Size />);
    expect(page).toHaveTextContent("unknown");
    const recovered = vi.fn();
    render(<Size />, { container: page, hydrate: true, onRecoverableError: recovered });
    expect(page).toHaveTextContent("800 by 600");
    expect(recovered).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
});

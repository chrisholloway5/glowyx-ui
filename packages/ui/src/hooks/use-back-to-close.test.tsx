import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useBackToClose } from "./use-back-to-close.js";

/** How many layers the entry stands for that the browser is at. */
const depth = () => (history.state as { glowyxLayers?: number } | null)?.glowyxLayers ?? 0;

/** Long enough for our own way back, which jsdom goes in timers as a browser does. */
const settled = () => act(() => new Promise((done) => setTimeout(done, 40)));

/** Waits for our own way back to the entry of so many layers: on a busy computer that takes a while. */
const reach = (layers: number) => act(() => vi.waitFor(() => expect(depth()).toBe(layers)));

async function go(by: number) {
  await act(async () => {
    const gone = new Promise((done) => window.addEventListener("popstate", done, { once: true }));
    history.go(by);
    await gone;
  });
  await settled();
}

const outer = vi.fn();
const inner = vi.fn();

/** A dialog, and one that opens in it. `asks`: the inner one stays open and asks first. */
function Layers({ asks = false, enabled = true }: { asks?: boolean; enabled?: boolean }) {
  const [first, setFirst] = useState(false);
  const [second, setSecond] = useState(false);
  useBackToClose(
    first,
    () => {
      outer();
      setFirst(false);
    },
    { enabled },
  );
  useBackToClose(
    second,
    () => {
      inner();
      if (!asks) setSecond(false);
    },
    { enabled },
  );
  return (
    <>
      <button type="button" onClick={() => setFirst(!first)}>
        Outer
      </button>
      <button type="button" onClick={() => setSecond(!second)}>
        Inner
      </button>
      <button
        type="button"
        onClick={() => {
          setFirst(!first);
          setSecond(!second);
        }}
      >
        Both
      </button>
      <output>{`${first ? "outer" : ""} ${second ? "inner" : ""}`.trim() || "none"}</output>
    </>
  );
}

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const open = () => screen.getByRole("status").textContent;

beforeEach(() => {
  history.pushState({ idx: 4 }, "", "/shop");
});
afterEach(() => {
  vi.clearAllMocks();
});

describe("useBackToClose", () => {
  it("closes with Back, and stays on the page", async () => {
    render(<Layers />);
    press("Outer");
    expect(history.state).toEqual({ idx: 4, glowyxLayers: 1 });
    await go(-1);
    expect(open()).toBe("none");
    expect(outer).toHaveBeenCalledTimes(1);
    expect(location.pathname).toBe("/shop");
    expect(history.state).toEqual({ idx: 4 });
  });

  it("takes the entry away when it is closed in another way", async () => {
    render(<Layers />);
    press("Outer");
    press("Outer");
    await reach(0);
    expect(outer).not.toHaveBeenCalled();
  });

  it("closes one layer with each Back, the last one first", async () => {
    render(<Layers />);
    press("Outer");
    press("Inner");
    expect(depth()).toBe(2);
    await go(-1);
    expect(open()).toBe("outer");
    await go(-1);
    expect(open()).toBe("none");
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).toHaveBeenCalledTimes(1);
  });

  it("closes both when the browser goes back past both", async () => {
    render(<Layers />);
    press("Outer");
    press("Inner");
    await go(-2);
    expect(open()).toBe("none");
    expect(inner.mock.invocationCallOrder[0]).toBeLessThan(outer.mock.invocationCallOrder[0] ?? 0);
  });

  it("takes both entries away when both are closed at once", async () => {
    render(<Layers />);
    press("Outer");
    press("Inner");
    press("Both");
    await reach(0);
    expect(location.pathname).toBe("/shop");
  });

  it("goes on with one entry when one is closed and another opened in one press", async () => {
    render(<Layers />);
    press("Outer");
    const { length } = history;
    press("Both");
    await settled();
    expect(open()).toBe("inner");
    expect([depth(), history.length]).toEqual([1, length]);
    await go(-1);
    expect(open()).toBe("none");
    expect(inner).toHaveBeenCalledTimes(1);
  });

  it("opens again while it is on its way back", async () => {
    render(<Layers />);
    press("Outer");
    press("Outer");
    const back = vi.spyOn(history, "go");
    await act(() => vi.waitFor(() => expect(back).toHaveBeenCalled()));
    press("Outer");
    await settled();
    await reach(1);
    expect(open()).toBe("outer");
    expect(outer).not.toHaveBeenCalled();
  });

  it("hears the next Back too when it stays open", async () => {
    render(<Layers asks />);
    press("Inner");
    await go(-1);
    expect(open()).toBe("inner");
    await reach(1);
    await go(-1);
    expect(inner).toHaveBeenCalledTimes(2);
  });

  it("does nothing on the way Forward", async () => {
    render(<Layers />);
    press("Outer");
    await go(-1);
    await go(1);
    await reach(0);
    expect(open()).toBe("none");
    expect(outer).toHaveBeenCalledTimes(1);
  });

  it("leaves another page alone, and passes by the entry that stayed behind", async () => {
    const { unmount } = render(<Layers />);
    press("Outer");
    history.pushState(null, "", "/basket");
    unmount();
    await settled();
    expect(location.pathname).toBe("/basket");
    await go(-1);
    expect(location.pathname).toBe("/shop");
    expect(depth()).toBe(0);
  });

  it("stays open when a link leads to a place on the page", async () => {
    render(<Layers />);
    press("Outer");
    act(() => {
      history.pushState(null, "", "#sizes");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(open()).toBe("outer");
    await go(-1);
    expect(open()).toBe("outer");
    await go(-1);
    expect(open()).toBe("none");
  });

  it("cleans up after a reload with an open layer", async () => {
    history.pushState({ idx: 4, glowyxLayers: 1 }, "");
    render(<Layers />);
    await reach(0);
    expect(history.state).toEqual({ idx: 4 });
  });

  it("adds one entry in StrictMode", async () => {
    const { length } = history;
    const { unmount } = render(<Layers />, { wrapper: StrictMode });
    press("Outer");
    await settled();
    expect([depth(), history.length]).toEqual([1, length + 1]);
    unmount();
    await reach(0);
  });

  it("closes the others too when one throws", async () => {
    const report = vi.spyOn(window, "reportError").mockImplementation(() => {});
    const close = vi.fn();
    renderHook(() => {
      useBackToClose(true, close);
      useBackToClose(true, () => {
        throw new Error("no");
      });
    });
    await go(-2);
    expect(close).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledTimes(1);
  });

  it("adds nothing while it is closed, switched off or on a server", async () => {
    const { rerender } = render(<Layers enabled={false} />);
    press("Outer");
    await reach(0);
    rerender(<Layers />);
    expect(depth()).toBe(1);
    rerender(<Layers enabled={false} />);
    await reach(0);
    expect(renderToString(<Layers />)).toContain("none");
  });
});

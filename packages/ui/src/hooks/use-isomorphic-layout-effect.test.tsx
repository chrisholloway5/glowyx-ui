import { renderHook } from "@testing-library/react";
import { StrictMode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

function Measured({ useMeasure }: { useMeasure: typeof useIsomorphicLayoutEffect }) {
  useMeasure(() => {});
  return <p>x</p>;
}

describe("useIsomorphicLayoutEffect", () => {
  it("is the layout effect in a browser", () => {
    expect(useIsomorphicLayoutEffect).toBe(useLayoutEffect);
  });

  it("is the plain effect on a server, which React 18 doesn't warn about", async () => {
    // Some servers at the edge have a window, but none has a document.
    vi.stubGlobal("document", undefined);
    vi.resetModules();
    const server = await import("./use-isomorphic-layout-effect.js");
    expect(server.useIsomorphicLayoutEffect).toBe(useEffect);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(renderToString(<Measured useMeasure={server.useIsomorphicLayoutEffect} />)).toBe(
      "<p>x</p>",
    );
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("corrects the picture before a plain effect sees it", () => {
    const seen: (number | null)[] = [];
    const { result } = renderHook(() => {
      const [width, setWidth] = useState<number | null>(null);
      const node = useRef<number | null>(null);
      useEffect(() => void seen.push(node.current), []);
      useIsomorphicLayoutEffect(() => {
        node.current = 40;
        setWidth(40);
      }, []);
      return width;
    });
    expect(result.current).toBe(40);
    expect(seen).toEqual([40]);
  });

  it("cleans up like any effect, before it runs again and at the end", () => {
    const log: string[] = [];
    const { rerender, unmount } = renderHook(
      (id: string) =>
        useIsomorphicLayoutEffect(() => {
          log.push(`start ${id}`);
          return () => void log.push(`stop ${id}`);
        }, [id]),
      { initialProps: "a" },
    );
    rerender("a");
    rerender("b");
    unmount();
    expect(log).toEqual(["start a", "stop a", "start b", "stop b"]);
  });

  it("runs twice under StrictMode and ends in one state", () => {
    const start = vi.fn();
    let active = 0;
    renderHook(
      () =>
        useIsomorphicLayoutEffect(() => {
          start();
          active += 1;
          return () => {
            active -= 1;
          };
        }, []),
      { wrapper: StrictMode },
    );
    expect(start).toHaveBeenCalledTimes(2);
    expect(active).toBe(1);
  });
});

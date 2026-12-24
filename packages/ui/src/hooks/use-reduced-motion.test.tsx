import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { setReducedMotion } from "../../test/observers.js";
import { useReducedMotion } from "./use-reduced-motion.js";

function Probe() {
  return <span>{String(useReducedMotion())}</span>;
}

describe("useReducedMotion", () => {
  it("reports the user's reduced-motion preference and follows changes", () => {
    setReducedMotion(true);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(true);
    act(() => setReducedMotion(false));
    expect(result.current).toBe(false);
  });

  it("leaves no listener on the media query when it unmounts", () => {
    const list = window.matchMedia("(prefers-reduced-motion: reduce)");
    const add = vi.spyOn(list, "addEventListener");
    const remove = vi.spyOn(list, "removeEventListener");
    const matchMedia = vi.spyOn(window, "matchMedia").mockReturnValue(list);
    const { unmount } = renderHook(() => useReducedMotion());
    expect(add).toHaveBeenCalledTimes(1);
    unmount();
    expect(remove.mock.calls).toEqual(add.mock.calls);
    matchMedia.mockRestore();
  });

  it("is false during server rendering", () => {
    setReducedMotion(true);
    const html = renderToString(<Probe />);
    expect(html).toContain("false");
  });
});

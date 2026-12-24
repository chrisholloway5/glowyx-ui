import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePageVisible } from "./use-page-visible.js";

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

function Probe() {
  return <span>{String(usePageVisible())}</span>;
}

describe("usePageVisible", () => {
  afterEach(() => {
    // Drop the own property so jsdom's own getter answers again.
    Reflect.deleteProperty(document, "visibilityState");
  });

  it("turns false when the tab is hidden and true when shown", () => {
    const { result } = renderHook(() => usePageVisible());
    expect(result.current).toBe(true);
    act(() => setVisibility("hidden"));
    expect(result.current).toBe(false);
    act(() => setVisibility("visible"));
    expect(result.current).toBe(true);
  });

  it("leaves no listener on the document when it unmounts", () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const visibility = (spy: typeof add | typeof remove) =>
      spy.mock.calls.filter(([type]) => type === "visibilitychange");
    const { unmount } = renderHook(() => usePageVisible());
    expect(visibility(add)).toHaveLength(1);
    unmount();
    expect(visibility(remove)).toEqual(visibility(add));
    add.mockRestore();
    remove.mockRestore();
  });

  it("is true during server rendering", () => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    const html = renderToString(<Probe />);
    expect(html).toContain("true");
  });
});

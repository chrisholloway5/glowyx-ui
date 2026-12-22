import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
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

  it("is true during server rendering", () => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    const html = renderToString(<Probe />);
    expect(html).toContain("true");
  });
});

import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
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

  it("is false during server rendering", () => {
    setReducedMotion(true);
    const html = renderToString(<Probe />);
    expect(html).toContain("false");
  });
});

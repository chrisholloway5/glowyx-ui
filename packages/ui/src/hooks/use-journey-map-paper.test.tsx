import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useJourneyMapPaper } from "./use-journey-map-paper.js";

const say = (name: string) => act(() => void window.dispatchEvent(new Event(name)));

describe("useJourneyMapPaper", () => {
  it("is true from the moment the browser begins to print until it is done", () => {
    const { result, unmount } = renderHook(() => useJourneyMapPaper());
    expect(result.current).toBe(false);
    say("beforeprint");
    expect(result.current).toBe(true);
    say("afterprint");
    expect(result.current).toBe(false);
    unmount();
    say("beforeprint");
    expect(result.current).toBe(false);
  });
});

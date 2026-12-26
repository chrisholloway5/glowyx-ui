import { fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAfterPress } from "./use-after-press.js";

const setup = () => renderHook(() => useAfterPress({ current: document.body }));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useAfterPress", () => {
  it("runs at once while no button is down", () => {
    const run = vi.fn();
    setup().result.current(run);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("waits for the click behind a press", () => {
    const run = vi.fn();
    const { result } = setup();
    fireEvent.mouseDown(document.body);
    result.current(run);
    fireEvent.mouseUp(document.body);
    expect(run).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(run).toHaveBeenCalledTimes(1);
    result.current(run);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("knows that a link that was dragged has been let go", () => {
    const run = vi.fn();
    const { result } = setup();
    fireEvent.mouseDown(document.body);
    fireEvent.dragStart(document.body);
    // No mouseup comes after this one.
    fireEvent.dragEnd(document.body);
    vi.runAllTimers();
    result.current(run);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("drops what waits for null, and when the part goes", () => {
    const run = vi.fn();
    const { result, unmount } = setup();
    fireEvent.mouseDown(document.body);
    result.current(run);
    result.current(null);
    fireEvent.mouseUp(document.body);
    vi.runAllTimers();
    fireEvent.mouseDown(document.body);
    result.current(run);
    unmount();
    fireEvent.mouseUp(document.body);
    vi.runAllTimers();
    expect(run).not.toHaveBeenCalled();
  });
});

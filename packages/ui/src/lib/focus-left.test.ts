import { fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { onFocusLeft } from "./focus-left.js";

describe("onFocusLeft", () => {
  const left = vi.fn();
  let end = () => {};
  const get = (id: string) => document.getElementById(id) as HTMLElement;

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML =
      '<div id="box"><button id="own"></button><button id="near"></button></div><button id="far"></button>';
    end = onFocusLeft(get("box"), (to) => to === get("own") || to === get("near"), left);
    get("own").focus();
  });
  afterEach(() => {
    end();
    left.mockClear();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("tells at once when a key takes the focus away, and not for a place that counts", () => {
    get("near").focus();
    expect(left).not.toHaveBeenCalled();
    get("far").focus();
    expect(left).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["mouse", ["pointerdown", "mousedown"], ["pointerup", "mouseup"]],
    // Its pointer is up before the focus moves.
    ["finger", ["pointerdown", "pointerup", "mousedown"], ["mouseup"]],
  ])("waits for the end of a press of a %s", (_, before, after) => {
    const send = (type: string) => fireEvent(get("far"), new Event(type, { bubbles: true }));
    for (const type of before) send(type);
    get("far").focus();
    expect(left).not.toHaveBeenCalled();
    for (const type of after) send(type);
    expect(left).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(left).toHaveBeenCalled();
  });

  it("says nothing after a press that left the focus where it was, or after its end", () => {
    fireEvent.pointerDown(get("far"));
    fireEvent.pointerUp(get("far"));
    vi.runAllTimers();
    expect(left).not.toHaveBeenCalled();
    end();
    get("far").focus();
    expect(left).not.toHaveBeenCalled();
  });
});

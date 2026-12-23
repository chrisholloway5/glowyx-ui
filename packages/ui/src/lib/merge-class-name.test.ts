import { describe, expect, it, vi } from "vitest";
import { mergeClassName } from "./merge-class-name.js";

describe("mergeClassName", () => {
  it("puts the caller's string after the base", () => {
    expect(mergeClassName("flex px-4", "mt-2")({})).toBe("flex px-4 mt-2");
  });

  it("calls the caller's function with Base UI's state", () => {
    const className = vi.fn((state: { open: boolean }) => (state.open ? "ring-2" : undefined));
    expect(mergeClassName("flex", className)({ open: true })).toBe("flex ring-2");
    expect(className).toHaveBeenCalledWith({ open: true });
  });

  it("lets the caller's class win a Tailwind conflict", () => {
    expect(mergeClassName(["px-4", "rounded-lg"], "px-2")({})).toBe("rounded-lg px-2");
  });
});

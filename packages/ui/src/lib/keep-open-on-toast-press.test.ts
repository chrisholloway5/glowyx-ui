import { describe, expect, it, vi } from "vitest";
import { keepOpenOnToastPress } from "./keep-open-on-toast-press.js";

describe("keepOpenOnToastPress", () => {
  function press(target: Element, reason = "outside-press") {
    return { reason, event: { target } as unknown as Event, cancel: vi.fn() };
  }

  it("cancels an outside press that landed inside the toast viewport", () => {
    const viewport = document.createElement("div");
    viewport.dataset.slot = "toast-viewport";
    const button = viewport.appendChild(document.createElement("button"));
    const onOpenChange = vi.fn();
    const details = press(button);
    keepOpenOnToastPress(onOpenChange)(false, details);
    expect(details.cancel).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("cancels a close because focus went to a toast, and not one because it went elsewhere", () => {
    const viewport = document.createElement("div");
    viewport.dataset.slot = "toast-viewport";
    const toast = viewport.appendChild(document.createElement("div"));
    const inside = document.createElement("input");
    const leave = (relatedTarget: Element) => ({
      reason: "focus-out",
      event: { target: inside, relatedTarget } as unknown as Event,
      cancel: vi.fn(),
    });
    const onOpenChange = vi.fn();
    const toToast = leave(toast);
    keepOpenOnToastPress(onOpenChange)(false, toToast);
    expect(toToast.cancel).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    const elsewhere = leave(document.createElement("button"));
    keepOpenOnToastPress(onOpenChange)(false, elsewhere);
    expect(elsewhere.cancel).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it("passes every other change through", () => {
    const outside = document.createElement("div");
    const onOpenChange = vi.fn();
    const outsidePress = press(outside);
    keepOpenOnToastPress(onOpenChange)(false, outsidePress);
    const escapeKey = press(outside, "escape-key");
    keepOpenOnToastPress(onOpenChange)(false, escapeKey);
    expect(onOpenChange).toHaveBeenCalledTimes(2);
    expect(outsidePress.cancel).not.toHaveBeenCalled();
    expect(escapeKey.cancel).not.toHaveBeenCalled();
  });

  it("works without an onOpenChange", () => {
    expect(() => keepOpenOnToastPress()(true, press(document.body))).not.toThrow();
  });
});

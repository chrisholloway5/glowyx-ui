// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Toaster, toast } from "glowyx-ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../../../packages/ui/test/a11y";
import {
  installAnimationMocks,
  installObserverMocks,
} from "../../../../../packages/ui/test/observers";
import { ReorderForm } from "./reorder-form";

installObserverMocks();
installAnimationMocks();

const shown = () => document.body.textContent ?? "";
const button = (name: string) => screen.getByRole("button", { name });
const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Quantity" });
const draw = () => {
  render(
    <>
      <ReorderForm />
      <Toaster />
    </>,
  );
};
/** Lets the order through: 0.9 s of placing it. */
const placed = () => waitFor(() => button("Cancel order"), { timeout: 3000 });

beforeEach(() => {
  // Numbers then stand as text, not as reels of digits.
  document.documentElement.dataset.motion = "off";
});
afterEach(() => {
  act(() => toast.dismiss());
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.documentElement.removeAttribute("data-motion");
});

describe("the order form", () => {
  it("starts with 48 mugs, and counts by twelve or by one", async () => {
    draw();
    expect(shown()).toContain("$312.00");
    expect(shown()).toContain("57 of 120");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("57");
    await userEvent.click(button("Order more"));
    expect(field().value).toBe("60");
    expect(shown()).toContain("$390.00");
    expect(shown()).toContain("69 of 120");
    fireEvent.keyDown(field(), { key: "ArrowUp", altKey: true });
    expect(field().value).toBe("61");
  });

  it("takes an empty quantity for one mug", async () => {
    draw();
    await userEvent.clear(field());
    await userEvent.tab();
    expect(field().value).toBe("1");
    expect(shown()).toContain("$6.50");
  });

  it("adds the express delivery, whose price is read with its name", async () => {
    draw();
    const express = screen.getByRole("radio", { name: "Express, 2 working days" });
    const price = document.getElementById(express.getAttribute("aria-describedby") ?? "");
    expect(price?.textContent).toBe("$18.00");
    await userEvent.click(express);
    expect(shown()).toContain("$330.00");
  });

  it("locks while the order is placed, takes it once, and gives it back from the button", async () => {
    const success = vi.spyOn(toast, "success");
    draw();
    await userEvent.click(screen.getByRole("switch", { name: "Reorder every month" }));
    await userEvent.click(button("Place order"));
    expect(button("Placing")).toBe(document.activeElement);
    fireEvent.click(button("Placing"));
    expect(field().disabled).toBe(true);
    await placed();
    expect(success.mock.calls).toEqual([
      ["Ordered 48 mugs, every month", expect.objectContaining({ timeout: 8000 })],
    ]);
    expect(shown()).toContain("Ordered");
    expect(button("Cancel order")).toBe(document.activeElement);
    expect(document.querySelector("[data-glowyx-border-beam]")).toBeNull();
    await userEvent.click(button("Cancel order"));
    expect(shown()).toContain("Low stock");
    expect(shown()).toContain("Order cancelled");
    expect(field().disabled).toBe(false);
  });

  it("takes the order back from the toast as well", async () => {
    draw();
    await userEvent.click(button("Place order"));
    await placed();
    await userEvent.click(button("Undo"));
    expect(shown()).toContain("Low stock");
    expect(shown()).toContain("Order cancelled");
  });

  it("forgets the order when it goes away", () => {
    vi.useFakeTimers();
    const success = vi.spyOn(toast, "success");
    draw();
    fireEvent.click(button("Place order"));
    cleanup();
    vi.advanceTimersByTime(5000);
    expect(success).not.toHaveBeenCalled();
  });

  it("rolls the total's digits only while things may move", () => {
    draw();
    expect(document.querySelector("[data-glowyx-count-up]")).toBeNull();
    cleanup();
    document.documentElement.removeAttribute("data-motion");
    draw();
    expect(document.querySelector("[data-glowyx-count-up]")).not.toBeNull();
  });

  it("has no axe violations", async () => {
    draw();
    await expectNoA11yViolations(document.body);
  });
});

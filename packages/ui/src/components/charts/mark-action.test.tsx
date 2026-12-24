import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MarkAction } from "./mark-action.js";

describe("MarkAction", () => {
  it("keeps its height without a mark, and has no button then", () => {
    const { container, rerender } = render(<MarkAction slot="map-action" text="Tap a country" />);
    const line = container.querySelector('[data-slot="map-action"]');
    expect(line).toHaveClass("min-h-8");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Tap a country")).not.toHaveAttribute("aria-hidden");
    rerender(<MarkAction slot="map-action" text="Chile" actionLabel="Open Chile" />);
    expect(container.querySelector('[data-slot="map-action"]')).toBe(line);
  });

  it("names the mark in the button, and says it once", async () => {
    const open = vi.fn();
    render(<MarkAction slot="map-action" text="Chile" actionLabel="Open Chile" onAction={open} />);
    await userEvent.click(screen.getByRole("button", { name: "Open Chile" }));
    expect(open).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Chile")).toHaveAttribute("aria-hidden", "true");
  });

  it("does nothing while it is disabled", async () => {
    const open = vi.fn();
    render(<MarkAction slot="x" text="Chile" actionLabel="Open Chile" onAction={open} disabled />);
    await userEvent.click(screen.getByRole("button"));
    expect(open).not.toHaveBeenCalled();
  });
});

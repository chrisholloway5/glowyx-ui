import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ZoomControls, type ZoomControlsProps } from "./zoom-controls.js";

const whole = { x: 0.5, y: 0.5, zoom: 1 };
const calls = { zoomBy: vi.fn(), fit: vi.fn(), panBy: vi.fn() };
const Controls = (props: Partial<ZoomControlsProps>) => (
  <div data-testid="around">
    <ZoomControls label="Offices" view={whole} {...calls} {...props} />
  </div>
);
const button = (name: string) => screen.getByRole("button", { name });
const names = () => screen.getAllByRole("button").map((each) => each.getAttribute("aria-label"));
const hint = () => document.querySelector('[data-slot="zoom-controls-hint"]');

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("ZoomControls", () => {
  it("has a button for each gesture, in a group named after the drawing", async () => {
    render(<Controls view={{ x: 0.5, y: 0.5, zoom: 2 }} />);
    expect(
      within(screen.getByRole("group", { name: "Offices, zoom" })).getAllByRole("button"),
    ).toHaveLength(7);
    fireEvent.click(button("Zoom in"));
    fireEvent.click(button("Zoom out"));
    expect(calls.zoomBy.mock.calls).toEqual([[1.5], [1 / 1.5]]);
    fireEvent.click(button("Show everything"));
    expect(calls.fit).toHaveBeenCalledOnce();
    await expectNoA11yViolations(document.body);
  });

  it("moves by a third of the frame, each way", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(150);
    render(<Controls view={{ x: 0.5, y: 0.5, zoom: 2 }} />);
    for (const way of ["left", "right", "up", "down"]) fireEvent.click(button(`Move ${way}`));
    expect(calls.panBy.mock.calls).toEqual([
      [-100, 0],
      [100, 0],
      [0, -50],
      [0, 50],
    ]);
    vi.restoreAllMocks();
  });

  it("has no arrows while everything shows, or without a way to move", () => {
    const { rerender } = render(<Controls />);
    expect(names()).toEqual(["Zoom in", "Zoom out", "Show everything"]);
    rerender(<Controls view={{ x: 0.5, y: 0.5, zoom: 2 }} panBy={undefined} />);
    expect(names()).toHaveLength(3);
  });

  it("keeps the focus on a button at its end, and does nothing there", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Controls view={{ x: 0.5, y: 0.5, zoom: 6 }} />);
    await user.click(button("Zoom in"));
    rerender(<Controls view={{ x: 0.5, y: 0.5, zoom: 8 }} />);
    expect(button("Zoom in")).toHaveFocus();
    expect(button("Zoom in")).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Enter}");
    expect(calls.zoomBy).toHaveBeenCalledOnce();
    expect(button("Zoom out")).not.toHaveAttribute("aria-disabled", "true");
  });

  it("switches off what leads nowhere: at the whole drawing, and at its edges", () => {
    const { rerender } = render(<Controls />);
    expect(button("Zoom out")).toHaveAttribute("aria-disabled", "true");
    expect(button("Show everything")).toHaveAttribute("aria-disabled", "true");
    rerender(<Controls view={{ x: 0.25, y: 0.6, zoom: 2 }} />);
    expect(button("Move left")).toHaveAttribute("aria-disabled", "true");
    for (const way of ["right", "up", "down"]) {
      expect(button(`Move ${way}`)).not.toHaveAttribute("aria-disabled", "true");
    }
  });

  it("knows a drawing that fills only a part of its frame", () => {
    render(<Controls view={{ x: 0.5, y: 0.7, zoom: 2 }} fills={{ x: 0.4, y: 1 }} />);
    expect(button("Move left")).toHaveAttribute("aria-disabled", "true");
    expect(button("Move right")).toHaveAttribute("aria-disabled", "true");
    expect(button("Move up")).not.toHaveAttribute("aria-disabled", "true");
  });

  it("says which key zooms when the wheel turns over it, and only once", () => {
    vi.useFakeTimers();
    render(<Controls />);
    const around = screen.getByTestId("around");
    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
    // The page scrolls under a pointer that rests: nobody wants to zoom.
    fireEvent.wheel(around, { deltaY: 100 });
    wait(500);
    expect(hint()).toBeNull();
    fireEvent.pointerMove(around, { screenX: 1, screenY: 1 });
    fireEvent.pointerMove(around, { screenX: 9, screenY: 1 });
    fireEvent.wheel(around, { deltaY: 100, ctrlKey: true });
    wait(500);
    expect(hint()).toBeNull();
    fireEvent.wheel(around, { deltaY: 100 });
    wait(500);
    expect(hint()).toHaveTextContent("Hold Ctrl and scroll to zoom");
    wait(2000);
    expect(hint()).toBeNull();
    fireEvent.wheel(around, { deltaY: 100 });
    wait(500);
    expect(hint()).toBeNull();
  });

  it("says nothing once the page has scrolled the drawing away from the pointer", () => {
    vi.useFakeTimers();
    render(<Controls />);
    const around = screen.getByTestId("around");
    fireEvent.pointerMove(around, { screenX: 1, screenY: 1 });
    fireEvent.pointerMove(around, { screenX: 9, screenY: 1 });
    fireEvent.wheel(around, { deltaY: 100 });
    // React's own `pointerLeave` helper sends a pointerout, which no listener here hears.
    fireEvent(around, new Event("pointerleave"));
    act(() => vi.advanceTimersByTime(500));
    expect(hint()).toBeNull();
  });

  it("takes other words", () => {
    render(<Controls text={{ group: "Zoom: {label}", zoomIn: "Größer" }} />);
    expect(screen.getByRole("group", { name: "Zoom: Offices" })).toBeVisible();
    expect(names()).toEqual(["Größer", "Zoom out", "Show everything"]);
  });
});

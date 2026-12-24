import { act, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useHeatmapPlace } from "./use-heatmap-place.js";

function Plot({ at }: { at: number | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const place = useHeatmapPlace(ref, "x-active", at);
  return (
    <div ref={ref} data-testid="plot">
      <div data-testid="box">
        <span data-slot="x-active" />
      </div>
      <output>{JSON.stringify(place)}</output>
    </div>
  );
}

const place = () => JSON.parse(screen.getByRole("status").textContent ?? "");
afterEach(() => vi.restoreAllMocks());

it("answers where the active cell is, and again when the cells scroll", () => {
  let left = 60;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return this.getAttribute("data-slot") === "x-active"
      ? new DOMRect(left, 40, 20, 20)
      : new DOMRect(20, 0, 200, 100);
  });
  const { rerender } = render(<Plot at={null} />);
  expect(place()).toBeNull();
  rerender(<Plot at={3} />);
  expect(place()).toEqual({ x: 25, y: 50, clear: 16 });
  left = 100;
  // A scroll inside the plot doesn't bubble.
  act(() => {
    screen.getByTestId("box").dispatchEvent(new Event("scroll"));
  });
  expect(place()).toEqual({ x: 45, y: 50, clear: 16 });
  left = -500;
  act(() => {
    screen.getByTestId("box").dispatchEvent(new Event("scroll"));
  });
  expect(place().x).toBe(0);
  rerender(<Plot at={null} />);
  expect(place()).toBeNull();
});

it("has a place while nothing can be measured", () => {
  render(<Plot at={0} />);
  expect(place()).toEqual({ x: 50, y: 50, clear: 12 });
});

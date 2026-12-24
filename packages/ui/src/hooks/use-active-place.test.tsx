import { act, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useActivePlace } from "./use-active-place.js";

function Plot({ at }: { at: number | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const place = useActivePlace(ref, "x-active", at);
  return (
    <div ref={ref}>
      <div data-testid="box">
        <span data-slot="x-active" />
      </div>
      <output>{JSON.stringify(place)}</output>
    </div>
  );
}

const place = () => JSON.parse(screen.getByRole("status").textContent ?? "");
afterEach(() => vi.restoreAllMocks());

it("answers where the active mark is, and again when the marks scroll", () => {
  let mark = new DOMRect(60, 40, 20, 20);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return this.getAttribute("data-slot") === "x-active" ? mark : new DOMRect(20, 0, 200, 100);
  });
  const { rerender } = render(<Plot at={null} />);
  expect(place()).toBeNull();
  rerender(<Plot at={3} />);
  expect(place()).toEqual({ x: 25, y: 50, clear: 16 });
  const scrollTo = (next: DOMRect) => {
    mark = next;
    // A scroll inside the plot doesn't bubble.
    act(() => {
      screen.getByTestId("box").dispatchEvent(new Event("scroll"));
    });
  };
  scrollTo(new DOMRect(100, 0, 20, 90));
  expect(place()).toEqual({ x: 45, y: 45, clear: 28 });
  scrollTo(new DOMRect(-500, 0, 20, 90));
  expect(place().x).toBe(0);
  rerender(<Plot at={null} />);
  expect(place()).toBeNull();
});

it("goes with a mark that new data moves", () => {
  let left = 60;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return this.getAttribute("data-slot") === "x-active"
      ? new DOMRect(left, 40, 20, 20)
      : new DOMRect(20, 0, 200, 100);
  });
  const { rerender } = render(<Plot at={3} />);
  expect(place().x).toBe(25);
  left = 160;
  rerender(<Plot at={3} />);
  expect(place().x).toBe(75);
});

it("has a place while nothing can be measured", () => {
  render(<Plot at={0} />);
  expect(place()).toEqual({ x: 50, y: 50, clear: 12 });
});

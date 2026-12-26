import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { AxisRange, type AxisRangeProps, type AxisRangeValue } from "./axis-range.js";

const told = vi.fn();
type Props = Partial<AxisRangeProps> & { from?: AxisRangeValue | null };
function Price({ from = null, ...props }: Props) {
  const [value, setValue] = useState(from);
  return (
    <AxisRange
      label="Price"
      min={0}
      max={100}
      value={value}
      onValueChange={(next) => {
        told(next);
        setValue(next);
      }}
      formatValue={(at) => `${at} €`}
      {...props}
    />
  );
}
const low = () => screen.getByRole("slider", { name: "Price, at least" });
const high = () => screen.getByRole("slider", { name: "Price, at most" });
const root = () => screen.getByRole("group", { name: "Price" });
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="axis-range-${name}"]`));
const press = (el: HTMLElement, ...keys: string[]) => {
  for (const key of keys) fireEvent.keyDown(el, { key });
};
const last = () => told.mock.lastCall?.[0];

/** The axis is 200 pixels long: two for each euro. The pointer goes to each value in turn. */
const at = (value: number) => ({
  pointerId: 1,
  pointerType: "mouse",
  button: 0,
  buttons: 1,
  clientX: 12,
  clientY: 200 - value * 2,
});
const down = (value: number) => fireEvent.pointerDown(root(), at(value));
const move = (...values: number[]) => {
  for (const value of values) fireEvent.pointerMove(root(), at(value));
};
const up = (value: number) => fireEvent.pointerUp(root(), { ...at(value), buttons: 0 });
const drag = (from: number, ...to: number[]) => {
  down(from);
  move(...to);
  up(to.at(-1) ?? from);
};

beforeEach(() => {
  told.mockClear();
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 24, 200),
  );
});
afterEach(() => vi.restoreAllMocks());

describe("AxisRange", () => {
  it("works from the keyboard", () => {
    render(<Price />);
    expect(low()).toHaveAttribute("aria-valuetext", "0 €");
    press(low(), "ArrowUp");
    expect(last()).toEqual([1, 100]);
    press(low(), "PageUp", "ArrowRight", "ArrowLeft", "ArrowDown");
    expect(last()).toEqual([10, 100]);
    press(high(), "PageDown", "ArrowDown");
    expect(last()).toEqual([10, 89]);
    expect(high()).toHaveAttribute("aria-valuetext", "89 €");
    // To the ends of what this grip can reach.
    press(high(), "Home");
    expect(last()).toEqual([10, 10]);
    press(high(), "End");
    expect(last()).toEqual([10, 100]);
  });

  it("lets the arrow keys go as the axis is drawn", () => {
    const { unmount } = render(<Price from={[50, 60]} reversed />);
    press(low(), "ArrowDown", "ArrowDown", "ArrowUp");
    expect(last()).toEqual([51, 60]);
    unmount();
    render(<Price from={[50, 60]} reversed orientation="horizontal" />);
    press(low(), "ArrowLeft", "ArrowUp", "ArrowRight");
    expect(last()).toEqual([51, 60]);
  });

  it("leaves other keys and shortcuts alone", () => {
    render(<Price />);
    press(low(), "Tab", "a");
    fireEvent.keyDown(low(), { key: "ArrowUp", altKey: true });
    expect(told).not.toHaveBeenCalled();
  });

  it("goes to round values from a value between two", () => {
    render(<Price from={[12.34, 80]} step={5} />);
    press(low(), "ArrowUp");
    expect(last()).toEqual([15, 80]);
  });

  it("never lets the grips cross", () => {
    render(<Price from={[40, 45]} />);
    press(low(), "PageUp");
    expect(last()).toEqual([45, 45]);
    expect(low()).toHaveAttribute("max", "45");
    expect(high()).toHaveAttribute("min", "45");
    // Where they have met, the way of the pointer says which one it takes.
    drag(45, 50, 70);
    expect(last()).toEqual([45, 70]);
    drag(45, 90);
    expect(last()).toEqual([70, 70]);
    drag(70, 60);
    expect(last()).toEqual([60, 70]);
  });

  it("has no range where it covers everything", () => {
    render(<Price from={[1, 100]} />);
    expect(root()).toHaveAttribute("data-narrowed");
    expect(slots("value").map((value) => value.textContent)).toEqual(["100 €", "1 €"]);
    press(low(), "ArrowDown");
    expect(last()).toBeNull();
    expect(root()).not.toHaveAttribute("data-narrowed");
    expect(slots("bar")).toHaveLength(0);
    expect(slots("value")).toHaveLength(0);
  });

  it("draws a new range, in either direction", () => {
    render(<Price />);
    drag(30, 40, 60);
    expect(last()).toEqual([30, 60]);
    drag(80, 75, 70);
    expect(last()).toEqual([70, 80]);
  });

  it("takes a grip, and keeps the pointer's distance to it", () => {
    render(<Price from={[30, 60]} />);
    drag(63, 73);
    expect(last()).toEqual([30, 70]);
    drag(28, 8);
    expect(last()).toEqual([10, 70]);
  });

  it("takes a grip that has grown with the text by its edge", () => {
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue(
      new DOMRect(0, 0, 48, 200),
    );
    render(<Price from={[30, 60]} />);
    drag(70, 80);
    expect(last()).toEqual([30, 70]);
  });

  it("moves the bar whole, up to the ends", () => {
    render(<Price from={[30, 60]} />);
    drag(45, 50, 55);
    expect(last()).toEqual([40, 70]);
    drag(55, 99);
    expect(last()).toEqual([70, 100]);
    drag(85, 1);
    expect(last()).toEqual([0, 30]);
  });

  it("goes away with a press beside it, but not with one on it", () => {
    render(<Price from={[30, 60]} />);
    drag(45);
    drag(60);
    // A hand that shakes a little doesn't drag.
    drag(61, 60);
    expect(told).not.toHaveBeenCalled();
    drag(90);
    expect(last()).toBeNull();
  });

  it("undoes a drag on Escape", () => {
    const outside = vi.fn();
    document.addEventListener("keydown", outside);
    render(<Price from={[30, 60]} />);
    down(60);
    move(70, 80);
    expect(last()).toEqual([30, 80]);
    press(root(), "Escape");
    expect(last()).toEqual([30, 60]);
    move(90);
    expect(last()).toEqual([30, 60]);
    // The dialog around the chart doesn't hear of it.
    expect(outside).not.toHaveBeenCalled();
    document.removeEventListener("keydown", outside);
  });

  it("undoes a drag that the page takes over, and one that began without a range", () => {
    render(<Price />);
    down(30);
    move(60);
    expect(last()).toEqual([30, 60]);
    fireEvent.pointerCancel(root(), at(60));
    expect(last()).toBeNull();
  });

  it("moves at least one step for a screen reader, which sets the slider itself", () => {
    render(<Price from={[30, 60]} step={5} />);
    fireEvent.change(low(), { target: { value: "31" } });
    expect(last()).toEqual([35, 60]);
    fireEvent.change(low(), { target: { value: "52" } });
    expect(last()).toEqual([50, 60]);
  });

  it("cuts a range to the axis, and doesn't drop it", () => {
    const { rerender } = render(<Price from={[30, 60]} />);
    rerender(<Price from={[30, 60]} max={50} />);
    expect(high()).toHaveAttribute("aria-valuetext", "50 €");
    expect(low()).toHaveAttribute("aria-valuetext", "30 €");
    rerender(<Price from={[30, 60]} max={20} />);
    expect(root()).toHaveAttribute("data-narrowed");
    expect(low()).toHaveAttribute("aria-valuetext", "20 €");
    expect(told).not.toHaveBeenCalled();
  });

  it("names the categories, one step each", () => {
    const kinds = ["Small", "Medium", "Large"];
    render(<Price max={2} step={1} formatValue={(at) => kinds[at] ?? ""} />);
    press(low(), "ArrowUp");
    expect(low()).toHaveAttribute("aria-valuetext", "Medium");
    drag(98, 60);
    expect(last()).toEqual([1, 1]);
    expect(high()).toHaveAttribute("aria-valuetext", "Medium");
  });

  it("puts the ends where the axis has them", () => {
    const { rerender } = render(<Price from={[20, 70]} />);
    expect(slots("grip").map((grip) => grip.style.top)).toEqual(["80%", "30%"]);
    rerender(<Price from={[20, 70]} reversed />);
    expect(slots("grip").map((grip) => grip.style.top)).toEqual(["20%", "70%"]);
    rerender(<Price from={[20, 70]} orientation="horizontal" />);
    expect(slots("grip").map((grip) => grip.style.insetInlineStart)).toEqual(["20%", "70%"]);
  });

  it("brings back all of a range on Escape, also what lies outside the axis", () => {
    render(<Price from={[30, 160]} />);
    down(30);
    move(50);
    expect(last()).toEqual([50, 100]);
    press(root(), "Escape");
    expect(last()).toEqual([30, 160]);
  });

  it("stands still on an axis with a single value, and isn't there without any", () => {
    const error = vi.spyOn(console, "error");
    const { rerender } = render(<Price max={0} from={[0, 0]} />);
    expect(low()).toBeDisabled();
    drag(30, 60);
    expect(told).not.toHaveBeenCalled();
    rerender(<Price min={Number.NaN} max={Number.NaN} />);
    expect(screen.queryByRole("group")).toBeNull();
    expect(error).not.toHaveBeenCalled();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Price from={[20, 70]} />);
    await expectNoA11yViolations(container);
  });
});

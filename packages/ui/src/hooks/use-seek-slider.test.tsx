import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Slider } from "@base-ui/react/slider";
import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseSeekSliderOptions, useSeekSlider } from "./use-seek-slider.js";

function Seek(options: Omit<UseSeekSliderOptions, "text">) {
  const { shown, fraction, dragging, rootProps, thumbProps } = useSeekSlider({
    ...options,
    text: (time) => `at ${Math.round(time)}`,
  });
  return (
    <Slider.Root {...rootProps}>
      <Slider.Control data-testid="control">
        <Slider.Track>
          <Slider.Thumb aria-label="Seek" {...thumbProps} />
        </Slider.Track>
      </Slider.Control>
      <output>{JSON.stringify({ shown: Math.round(shown), fraction, dragging })}</output>
    </Slider.Root>
  );
}

const slider = () => screen.getByRole("slider");
const state = () => JSON.parse(screen.getByRole("status").textContent ?? "");
const press = (key: string, more = {}) => fireEvent.keyDown(slider(), { key, ...more });

/** The bar is 100px wide, so that a pixel is a hundredth of the length. */
function drag(type: "Down" | "Move" | "Up", clientX: number) {
  const target = type === "Down" ? screen.getByTestId("control") : document;
  const event = createEvent[`pointer${type}`](target, { pointerId: 1, pointerType: "mouse" });
  const facts = { clientX, clientY: 0, button: 0, buttons: type === "Up" ? 0 : 1, pointerId: 1 };
  for (const [name, value] of Object.entries(facts)) Object.defineProperty(event, name, { value });
  fireEvent(target, event);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 100, 10),
  );
  HTMLElement.prototype.setPointerCapture = () => {};
  HTMLElement.prototype.hasPointerCapture = () => false;
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useSeekSlider", () => {
  it.each([
    ["ArrowRight", {}, 65],
    ["ArrowUp", {}, 65],
    ["ArrowLeft", {}, 55],
    ["ArrowDown", {}, 55],
    ["ArrowRight", { shiftKey: true }, 80],
    ["PageUp", {}, 80],
    ["PageDown", {}, 40],
    ["Home", {}, 0],
    ["End", {}, 200],
  ])("goes by %s %j to %i", (key, more, place) => {
    const onSeek = vi.fn();
    render(<Seek time={60} end={200} onSeek={onSeek} />);
    press(key, more);
    expect(onSeek.mock.calls).toEqual([[place]]);
  });

  it("turns the arrows round with the reading direction, but not up and down", () => {
    const onSeek = vi.fn();
    render(
      <DirectionProvider direction="rtl">
        <Seek time={60} end={200} onSeek={onSeek} />
      </DirectionProvider>,
    );
    press("ArrowLeft");
    press("ArrowUp");
    expect(onSeek.mock.calls).toEqual([[65], [65]]);
  });

  it("stays inside, takes smaller steps in something short, and leaves the browser its keys", () => {
    const onSeek = vi.fn();
    const { rerender } = render(<Seek time={198} end={200} onSeek={onSeek} />);
    press("ArrowRight");
    rerender(<Seek time={3} end={10} onSeek={onSeek} />);
    press("ArrowRight");
    expect(onSeek.mock.calls).toEqual([[200], [4]]);
    expect(press("ArrowLeft", { altKey: true })).toBe(true);
    expect(onSeek).toHaveBeenCalledTimes(2);
  });

  it("is out of use without a length", () => {
    const { rerender } = render(<Seek time={5} end={null} onSeek={() => {}} />);
    expect(slider()).toBeDisabled();
    expect(state()).toEqual({ shown: 0, fraction: 0, dragging: false });
    rerender(<Seek time={5} end={Number.POSITIVE_INFINITY} onSeek={() => {}} />);
    expect(slider()).toBeDisabled();
    rerender(<Seek time={5} start={10} end={20} onSeek={() => {}} />);
    expect(slider()).toBeEnabled();
    expect(state().shown).toBe(10);
  });

  it("goes there once, when the drag ends, and shows the place until then", () => {
    const onSeek = vi.fn();
    const onPreview = vi.fn();
    render(<Seek time={60} end={200} onSeek={onSeek} onPreview={onPreview} />);
    drag("Down", 10);
    drag("Move", 20);
    drag("Move", 40);
    act(() => vi.advanceTimersByTime(5000));
    expect(onSeek).not.toHaveBeenCalled();
    expect(state()).toMatchObject({ shown: 80, dragging: true });
    expect(onPreview).toHaveBeenLastCalledWith(80);
    drag("Up", 40);
    expect(onSeek.mock.calls).toEqual([[80]]);
    expect(onPreview).toHaveBeenLastCalledWith(null);
    expect(state()).toMatchObject({ shown: 60, dragging: false });
  });

  it("goes there in mid-drag too once the pointer rests, if asked to", () => {
    const onSeek = vi.fn();
    render(<Seek time={60} end={200} onSeek={onSeek} settle={250} />);
    drag("Down", 10);
    act(() => vi.advanceTimersByTime(200));
    drag("Move", 20);
    act(() => vi.advanceTimersByTime(200));
    expect(onSeek).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(100));
    expect(onSeek.mock.calls).toEqual([[40]]);
  });

  it("gives a drag up with Escape, and goes back if it has moved already", () => {
    const onSeek = vi.fn();
    const outside = vi.fn();
    document.addEventListener("keydown", outside);
    const { rerender } = render(<Seek time={60} end={200} onSeek={onSeek} />);
    drag("Down", 10);
    drag("Move", 20);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(state()).toMatchObject({ shown: 60, dragging: false });
    drag("Move", 30);
    drag("Up", 30);
    expect(onSeek).not.toHaveBeenCalled();
    // The dialog round it stays open.
    expect(outside).not.toHaveBeenCalled();
    document.removeEventListener("keydown", outside);

    rerender(<Seek time={60} end={200} onSeek={onSeek} settle={100} />);
    drag("Down", 10);
    act(() => vi.advanceTimersByTime(150));
    fireEvent.keyDown(document.body, { key: "Escape" });
    drag("Up", 10);
    expect(onSeek.mock.calls).toEqual([[20], [60]]);
  });

  it("lets go when the length is gone in mid-drag", () => {
    const { rerender } = render(<Seek time={60} end={200} onSeek={() => {}} />);
    drag("Down", 10);
    drag("Move", 20);
    rerender(<Seek time={0} end={null} onSeek={() => {}} />);
    expect(state()).toEqual({ shown: 0, fraction: 0, dragging: false });
  });

  it("asks the next recording for no place of the last one", () => {
    const onSeek = vi.fn();
    const { rerender } = render(<Seek time={60} end={200} onSeek={onSeek} settle={250} />);
    drag("Down", 10);
    drag("Move", 20);
    rerender(<Seek time={0} end={null} onSeek={onSeek} settle={250} />);
    act(() => vi.advanceTimersByTime(300));
    rerender(<Seek time={0} end={100} onSeek={onSeek} settle={250} />);
    drag("Move", 30);
    act(() => vi.advanceTimersByTime(300));
    drag("Up", 30);
    expect(onSeek).not.toHaveBeenCalled();
    expect(state()).toMatchObject({ shown: 0, dragging: false });
  });

  it("doesn't change its words by itself while it has the focus", () => {
    const { rerender } = render(<Seek time={60} end={200} onSeek={() => {}} />);
    act(() => slider().focus());
    rerender(<Seek time={61} end={200} onSeek={() => {}} />);
    expect(slider()).toHaveAttribute("aria-valuetext", "at 60");
    press("ArrowRight");
    expect(slider()).toHaveAttribute("aria-valuetext", "at 66");
    act(() => slider().blur());
    expect(slider()).toHaveAttribute("aria-valuetext", "at 61");
  });
});

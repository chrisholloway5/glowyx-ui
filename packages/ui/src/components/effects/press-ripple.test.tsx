import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { Button } from "../ui/button.js";
import { PressRipple, type PressRippleProps } from "./press-ripple.js";

testEffectContract({
  slug: "press-ripple",
  render: (props) => <PressRipple {...props} />,
  decorative: true,
});

const waves = () => [...document.querySelectorAll<HTMLElement>("[data-press-ripple-wave]")];
const released = () => waves().map((wave) => wave.hasAttribute("data-released"));
const read = (wave: HTMLElement | undefined, name: string) =>
  Number.parseFloat(wave?.style.getPropertyValue(`--glowyx-press-ripple-${name}`) ?? "");
const place = (wave = waves()[0]) => [read(wave, "x"), read(wave, "y")];
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

function pointer(
  type: "down" | "up" | "cancel",
  target: Element = screen.getByRole("button"),
  init: PointerEventInit = {},
) {
  const event = new PointerEvent(`pointer${type}`, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    isPrimary: true,
    pointerType: "mouse",
    clientX: 120,
    clientY: 60,
    ...init,
  });
  fireEvent(target, event);
}
const touch = { pointerType: "touch" };

function Counting({ onClick }: { onClick: () => void }) {
  const [count, setCount] = useState(0);
  return (
    <Button
      onClick={() => {
        onClick();
        setCount(count + 1);
      }}
    >
      Saved {count}
      <PressRipple />
    </Button>
  );
}

describe("PressRipple", () => {
  const show = (props: PressRippleProps = {}, button: Partial<Parameters<typeof Button>[0]> = {}) =>
    render(
      <Button {...button}>
        Save
        <PressRipple {...props} />
      </Button>,
    );

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    // On the screen it is twice as large as laid out: a dialog that opens is scaled like that.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(100, 50, 200, 80),
    );
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(40);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("starts under the pointer, also in an element that is scaled, and reaches the far corner", () => {
    show();
    pointer("down");
    expect(place()).toEqual([10, 5]);
    // The light is solid over two thirds of its radius.
    expect((read(waves()[0], "size") / 2) * (2 / 3)).toBeCloseTo(Math.hypot(90, 35));
  });

  it("starts in the middle for a key, and with origin center", () => {
    const { rerender } = show();
    const button = screen.getByRole("button");
    for (const key of ["Enter", " "]) {
      fireEvent.keyDown(button, { key });
      fireEvent.keyDown(button, { key, repeat: true });
      expect(waves()).toHaveLength(1);
      expect(place()).toEqual([50, 20]);
      fireEvent.keyUp(button, { key });
      pass(600);
    }
    fireEvent.keyDown(button, { key: "a" });
    expect(waves()).toEqual([]);
    rerender(
      <Button>
        Save
        <PressRipple origin="center" />
      </Button>,
    );
    pointer("down");
    expect(place()).toEqual([50, 20]);
  });

  it("stays while it is pressed, and fades once it is let go, wherever that is", () => {
    show({ duration: 1 });
    pointer("down");
    pass(5000);
    expect(released()).toEqual([false]);
    pointer("up", document.body);
    expect(released()).toEqual([true]);
    pass(1000);
    expect(waves()).toHaveLength(1);
    pass(60);
    expect(waves()).toEqual([]);
  });

  it("is held while the press takes the focus from a field, and let go when the window loses it", () => {
    render(
      <>
        <input aria-label="Name" />
        <Button>
          Save
          <PressRipple />
        </Button>
      </>,
    );
    const field = screen.getByRole("textbox");
    act(() => field.focus());
    pointer("down");
    act(() => screen.getByRole("button").focus());
    expect(released()).toEqual([false]);
    fireEvent.blur(window);
    expect(released()).toEqual([true]);
  });

  it("answers a tap, and a finger that rests", () => {
    show();
    pointer("down", undefined, touch);
    expect(waves()).toEqual([]);
    pointer("up", undefined, touch);
    expect(released()).toEqual([true]);
    expect(place()).toEqual([10, 5]);
    pass(600);
    pointer("down", undefined, touch);
    pass(80);
    expect(released()).toEqual([false]);
  });

  it("leaves none behind when a finger scrolls the page", () => {
    show();
    pointer("down", undefined, touch);
    pass(40);
    pointer("cancel", undefined, touch);
    pass(500);
    expect(waves()).toEqual([]);
    // One that has begun when the scrolling starts fades.
    pointer("down", undefined, touch);
    pass(100);
    pointer("cancel", undefined, touch);
    expect(released()).toEqual([true]);
  });

  it("shows three at once and no more, the newest among them", () => {
    show();
    for (let i = 0; i < 5; i++) {
      pointer("down", undefined, { clientX: 100 + i * 20 });
      pointer("up");
    }
    expect(waves().map((wave) => read(wave, "x"))).toEqual([20, 30, 40]);
    pass(600);
    expect(waves()).toEqual([]);
  });

  it("lets go of a wave whose end nobody saw at the next press", () => {
    show();
    pointer("down");
    pointer("down");
    expect(released()).toEqual([true, false]);
  });

  it.each([
    ["disabled", { disabled: true }],
    ["loading", { loading: true }],
    ["aria-disabled", { "aria-disabled": true }],
  ])("shows none while the button is %s", (_, props) => {
    show({}, props);
    pointer("down");
    fireEvent.keyDown(screen.getByRole("button"), { key: "Enter" });
    expect(waves()).toEqual([]);
  });

  it("shows none for another button, a second finger, or with enabled off", () => {
    const { rerender } = show();
    pointer("down", undefined, { button: 2 });
    pointer("down", undefined, { ...touch, isPrimary: false });
    pass(100);
    rerender(
      <Button>
        Save
        <PressRipple enabled={false} />
      </Button>,
    );
    pointer("down");
    expect(waves()).toEqual([]);
  });

  it("leaves a press on a button inside its parent to that button", () => {
    render(
      <a href="#order">
        <span>Order 12</span>
        <button type="button">More</button>
        <PressRipple />
      </a>,
    );
    pointer("down");
    fireEvent.keyDown(screen.getByRole("button"), { key: "Enter" });
    // On a link, Space scrolls the page.
    fireEvent.keyDown(screen.getByRole("link"), { key: " " });
    expect(waves()).toEqual([]);
    pointer("down", screen.getByText("Order 12"));
    expect(waves()).toHaveLength(1);
  });

  it("holds the wave in a parent without a position, and gives that back", () => {
    show();
    const button = screen.getByRole("button");
    pointer("down");
    expect(button.style.position).toBe("relative");
    pointer("up");
    pass(600);
    expect(button.style.position).toBe("");
  });

  it("leaves a position of the parent's own alone", () => {
    render(
      <button type="button" style={{ position: "absolute" }}>
        <PressRipple />
      </button>,
    );
    pointer("down");
    expect(screen.getByRole("button").style.position).toBe("absolute");
  });

  it("listens to the whole of an icon button, and takes on its corners", () => {
    render(
      <Button size="icon" aria-label="Add" style={{ borderRadius: 20 }}>
        <svg aria-hidden="true" />
        <PressRipple data-testid="ripple" />
      </Button>,
    );
    pointer("down");
    expect(waves()).toHaveLength(1);
    expect(screen.getByTestId("ripple").style.borderRadius).toBe("20px");
  });

  it("lets every click through once", () => {
    const onClick = vi.fn();
    render(<Counting onClick={onClick} />);
    const button = screen.getByRole("button");
    for (let i = 0; i < 3; i++) {
      pointer("down");
      pointer("up");
      fireEvent.click(button);
    }
    expect(onClick).toHaveBeenCalledTimes(3);
    expect(button).toHaveAccessibleName("Saved 3");
  });

  it("goes with the button in the middle of a press", () => {
    const { unmount } = show();
    pointer("down");
    pointer("up");
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("takes a colour, a strength and a time, and mends a wrong one", () => {
    const { container } = render(
      <PressRipple color="var(--primary)" intensity={4} duration={-1} />,
    );
    const { style } = container.firstElementChild as HTMLElement;
    expect(style.getPropertyValue("--glowyx-press-ripple-tint")).toBe(
      "color-mix(in srgb, var(--primary) 100%, transparent)",
    );
    expect(style.getPropertyValue("--glowyx-press-ripple-time")).toBe("0s");
  });
});

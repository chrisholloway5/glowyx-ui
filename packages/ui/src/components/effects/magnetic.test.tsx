import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion } from "../../../test/observers.js";
import { Magnetic } from "./magnetic.js";

testEffectContract({
  slug: "magnetic",
  render: (props) => (
    <Magnetic {...props}>
      <button type="button">Start</button>
    </Magnetic>
  ),
});

describe("Magnetic", () => {
  /** Boxes in the viewport, by id. */
  const boxes: Record<string, DOMRect> = {
    a: new DOMRect(100, 100, 200, 100),
    b: new DOMRect(316, 100, 200, 100),
  };
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return boxes[this.id] ?? new DOMRect();
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Runs frames until nothing asks for one more. `each` runs after every frame. */
  function settle(each = () => {}): void {
    for (let i = 0; vi.getTimerCount() > 0 && i < 300; i++) {
      vi.advanceTimersByTime(16);
      each();
    }
  }
  const move = (clientX: number, clientY: number, pointerType = "mouse") =>
    document.body.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType }),
    );
  const read = (id: string, name: "x" | "y" | "light" | "light-x" | "light-y") =>
    Number.parseFloat(
      document.getElementById(id)?.style.getPropertyValue(`--glowyx-magnetic-${name}`) || "0",
    );

  it("draws what it wraps once, behind it a light that nobody hears of", () => {
    render(
      <Magnetic id="a">
        <button type="button">Start</button>
      </Magnetic>,
    );
    expect(screen.getAllByRole("button", { name: "Start" })).toHaveLength(1);
    const root = document.getElementById("a");
    expect(root?.querySelector("[data-magnetic-light]")).toHaveAttribute("aria-hidden", "true");
    expect(root?.querySelectorAll("[role], [tabindex]")).toHaveLength(0);
  });

  it("takes a colour for its light, coral by default", () => {
    const { rerender } = render(<Magnetic id="a">Start</Magnetic>);
    const color = () =>
      document.getElementById("a")?.style.getPropertyValue("--glowyx-magnetic-color");
    expect(color()).toMatch(/^var\(--glow-2, /);
    rerender(
      <Magnetic id="a" color="transparent">
        Start
      </Magnetic>,
    );
    expect(color()).toBe("transparent");
  });

  it("leans towards the pointer, the more the further it is from the middle", () => {
    render(<Magnetic id="a">Start</Magnetic>);
    move(300, 150);
    settle();
    expect(read("a", "x")).toBeCloseTo((100 / 132) * 8, 1);
    expect(read("a", "y")).toBeCloseTo(0, 1);
    expect(read("a", "light")).toBe(0.8);
    move(69, 69);
    settle();
    expect(read("a", "x")).toBeCloseTo((-131 / 132) * 8, 1);
    expect(read("a", "y")).toBeCloseTo((-81 / 82) * 8, 1);
    move(67, 150);
    settle();
    expect([read("a", "x"), read("a", "y"), read("a", "light")]).toEqual([0, 0, 0]);
  });

  it("springs past its place and back, and its light doesn't go along", () => {
    render(<Magnetic id="a">Start</Magnetic>);
    move(300, 190);
    const most = { x: 0, y: 0, lightX: 0, lightY: 0 };
    settle(() => {
      const [x, y] = [read("a", "x"), read("a", "y")];
      most.x = Math.max(most.x, x);
      most.y = Math.max(most.y, y);
      // Its shadow is counted from the button.
      most.lightX = Math.max(most.lightX, x + read("a", "light-x"));
      most.lightY = Math.max(most.lightY, y + read("a", "light-y"));
    });
    const [x, y] = [read("a", "x"), read("a", "y")];
    expect(most.x).toBeGreaterThan(x * 1.15);
    expect(most.y).toBeGreaterThan(y * 1.15);
    expect(most.lightX).toBeCloseTo(x * 1.75, 1);
    expect(most.lightY).toBeCloseTo(y * 1.75, 1);
  });

  it("never moves further than the pointer is off centre", () => {
    render(
      <Magnetic id="a" distance={64} reach={0}>
        Start
      </Magnetic>,
    );
    const root = document.getElementById("a");
    root?.dispatchEvent(
      new PointerEvent("pointerenter", { clientX: 200, clientY: 190, pointerType: "mouse" }),
    );
    let most = 0;
    settle(() => {
      most = Math.max(most, read("a", "y"));
    });
    expect(most).toBe(40);
  });

  it.each([
    [500, 64],
    [-5, 0],
    [Number.NaN, 8],
  ])("takes a distance of %s for %s", (distance, used) => {
    render(
      <Magnetic id="a" distance={distance}>
        Start
      </Magnetic>,
    );
    move(331, 150);
    settle();
    expect(read("a", "x")).toBeCloseTo((131 / 132) * used, 1);
  });

  it.each([
    [900, 400],
    [Number.NaN, 32],
  ])("takes a reach of %s for %s", (reach, used) => {
    render(
      <Magnetic id="a" reach={reach}>
        Start
      </Magnetic>,
    );
    move(300 + used + 2, 150);
    settle();
    expect(read("a", "light")).toBe(0);
    move(300 + used - 2, 150);
    settle();
    expect(read("a", "light")).toBe(0.8);
  });

  it("ignores a finger", () => {
    render(<Magnetic id="a">Start</Magnetic>);
    move(200, 150, "touch");
    settle();
    expect(read("a", "light")).toBe(0);
  });

  it("leans alone when two are near, the nearer of them", () => {
    render(
      <>
        <Magnetic id="a">One</Magnetic>
        <Magnetic id="b">Two</Magnetic>
      </>,
    );
    move(302, 150);
    settle();
    expect([read("a", "light"), read("b", "light")]).toEqual([0.8, 0]);
    move(314, 150);
    settle();
    expect([read("a", "light"), read("b", "light")]).toEqual([0, 0.8]);
  });

  it.each([{ disabled: true }, { "data-disabled": "" }, { "aria-disabled": true }])(
    "stays put round a button that can't be pressed, and so does its neighbour: %o",
    (state) => {
      render(
        <>
          <Magnetic id="a">
            <button type="button" {...state}>
              One
            </button>
          </Magnetic>
          <Magnetic id="b">Two</Magnetic>
        </>,
      );
      move(302, 150);
      settle();
      expect([read("a", "light"), read("b", "light")]).toEqual([0, 0]);
    },
  );

  it("stays put under reduced motion, and lets go when it is turned on", () => {
    render(<Magnetic id="a">Start</Magnetic>);
    const root = document.getElementById("a");
    expect(root).toHaveAttribute("data-following");
    move(300, 150);
    settle();
    act(() => setReducedMotion(true));
    expect(root).not.toHaveAttribute("data-following");
    expect([read("a", "x"), read("a", "light")]).toEqual([0, 0]);
    move(200, 150);
    settle();
    expect(read("a", "light")).toBe(0);
  });
});

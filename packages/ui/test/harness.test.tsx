import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  countCanvasCalls,
  MockIntersectionObserver,
  MockResizeObserver,
  recordAnimate,
  setAnimations,
  triggerResize,
} from "./observers.js";

const { getContext } = HTMLCanvasElement.prototype;

// What the tests of the effects lean on: jsdom has no animations, no sizes and no canvas.
describe("the test harness", () => {
  it("reaches an onAnimationEnd, with the animation's name", () => {
    const ended = vi.fn();
    render(<p data-testid="a" onAnimationEnd={(event) => ended(event.animationName)} />);
    fireEvent.animationEnd(screen.getByTestId("a"), { animationName: "glowyx-test" });
    expect(ended.mock.calls).toEqual([["glowyx-test"]]);
  });

  it("answers getAnimations with what the test sets", () => {
    setAnimations([{ animationName: "glowyx-test", currentTime: 830 }]);
    const { container } = render(<p />);
    expect(container.getAnimations({ subtree: true })).toEqual([
      { animationName: "glowyx-test", currentTime: 830 },
    ]);
  });

  it("answers getAnimations with none after a test that set some", () => {
    expect(document.body.getAnimations()).toEqual([]);
  });

  it("gets frames again after a test whose fake timers went away while jsdom waited for one", async () => {
    const { container } = render(<button type="button">Save</button>);
    const button = container.firstElementChild as HTMLButtonElement;
    // Not while one that the real timers bring is still on its way.
    await new Promise((done) => requestAnimationFrame(done));
    vi.useFakeTimers();
    button.focus();
    // jsdom takes the focus away with the next frame.
    button.disabled = true;
    vi.useRealTimers();
    const drawn = vi.fn();
    requestAnimationFrame(drawn);
    await waitFor(() => expect(drawn).toHaveBeenCalledOnce());
  });

  it("tells a ResizeObserver about a new size, and only the one that watches", () => {
    const { container } = render(
      <>
        <p />
        <i />
      </>,
    );
    const [el, other] = container.children as unknown as [Element, Element];
    const heard = vi.fn<ResizeObserverCallback>();
    const deaf = vi.fn<ResizeObserverCallback>();
    const observer = new ResizeObserver(heard);
    observer.observe(el);
    // Left behind on purpose: the next test must find neither.
    new ResizeObserver(deaf).observe(other);
    new IntersectionObserver(vi.fn()).observe(other);
    triggerResize(el, 320, 40);
    expect(heard).toHaveBeenCalledTimes(1);
    const entry = heard.mock.calls[0]?.[0][0];
    expect(entry?.target).toBe(el);
    expect([entry?.contentRect.width, entry?.contentRect.height]).toEqual([320, 40]);
    expect(entry?.borderBoxSize[0]).toEqual({ inlineSize: 320, blockSize: 40 });
    expect(deaf).not.toHaveBeenCalled();
    observer.disconnect();
    triggerResize(el, 640, 40);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("forgets the observers a test leaves behind", () => {
    expect([MockIntersectionObserver.instances.size, MockResizeObserver.instances.size]).toEqual([
      0, 0,
    ]);
  });

  it("records what is animated by script", () => {
    const made = recordAnimate();
    const { container } = render(<p />);
    const el = container.firstElementChild as Element;
    const animation = el.animate([{ opacity: 0 }], 200);
    expect(made).toHaveLength(1);
    expect(made[0]).toMatchObject({ target: el, keyframes: [{ opacity: 0 }], options: 200 });
    animation.cancel();
    expect(made[0]?.cancel).toHaveBeenCalledTimes(1);
    expect(made[0]?.play).not.toHaveBeenCalled();
  });

  it("has no animate after a test that recorded", () => {
    expect("animate" in Element.prototype).toBe(false);
  });

  it("counts what is drawn on a canvas", () => {
    const calls = countCanvasCalls();
    const context = document.createElement("canvas").getContext("2d");
    if (!context) throw new Error("No 2D context");
    context.fillStyle = "red";
    expect(context.fillStyle).toBe("red");
    context.fillRect(0, 0, 1, 1);
    context.fillRect(1, 0, 1, 1);
    context.createRadialGradient(0, 0, 0, 0, 0, 1).addColorStop(0, "red");
    expect(Object.fromEntries(calls)).toEqual({ fillRect: 2, createRadialGradient: 1 });
  });

  it("takes the canvas off again", () => {
    expect(HTMLCanvasElement.prototype.getContext).toBe(getContext);
  });
});

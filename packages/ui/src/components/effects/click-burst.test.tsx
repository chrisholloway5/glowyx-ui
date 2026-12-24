import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { type MouseEvent as Click, type ComponentType, type ReactNode, StrictMode } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion } from "../../../test/observers.js";
import { Button } from "../ui/button.js";
import { ClickBurst, type ClickBurstProps } from "./click-burst.js";

testEffectContract({
  slug: "click-burst",
  render: (props) => (
    <ClickBurst {...props}>
      <button type="button">Like</button>
    </ClickBurst>
  ),
});

/** Hides a tree and keeps its state. React 18 has none. */
const Activity = (
  React as { Activity?: ComponentType<{ mode: "visible" | "hidden"; children: ReactNode }> }
).Activity;

/** A click whose time is that of the fake clock, which also ends the burst. React swaps a time of 0 for its own. */
function click(target: Element, init: MouseEventInit = {}): MouseEvent {
  const event = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    detail: 1,
    clientX: 500,
    clientY: 300,
    ...init,
  });
  Object.defineProperty(event, "timeStamp", { value: performance.now() + 1000 });
  fireEvent(target, event);
  return event;
}
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const layers = () => [...document.querySelectorAll<HTMLElement>("[data-click-burst-layer]")];
const beads = () => [...document.querySelectorAll<HTMLElement>("[data-click-burst-bead]")];
/** A number that the effect wrote into a custom property. */
const read = (el: HTMLElement | undefined, name: string) =>
  Number.parseFloat(el?.style.getPropertyValue(`--glowyx-click-burst-${name}`) ?? "");
const place = (el: HTMLElement | undefined) =>
  [el?.style.left, el?.style.top, el?.style.width, el?.style.height].map((side) =>
    Number.parseFloat(side ?? ""),
  );

describe("ClickBurst", () => {
  const onClick = vi.fn((event: Click) => event.stopPropagation());
  const show = (props: ClickBurstProps = {}) => {
    const { unmount } = render(
      <ClickBurst data-testid="root" {...props}>
        <button type="button" onClick={onClick}>
          Like
        </button>
      </ClickBurst>,
    );
    return { button: screen.getByRole("button"), root: screen.getByTestId("root"), unmount };
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    onClick.mockClear();
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      return this.localName === "button"
        ? new DOMRect(410, 220, 100, 40)
        : new DOMRect(400, 200, 120, 80);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("answers a click with 18 beads at that point, and takes them away again", async () => {
    const { button } = show();
    const event = click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(false);
    expect([layers().length, beads().length]).toEqual([1, 18]);
    expect(layers()[0]).toHaveAttribute("aria-hidden", "true");
    expect(layers()[0]?.classList[0]).toBe("glowyx");
    expect(layers()[0]).toHaveClass(
      "pointer-events-none",
      "motion-reduce:invisible",
      "forced-colors:invisible",
    );
    // 64 px each way from the click, counted from the root's corner.
    expect(place(layers()[0])).toEqual([36, 36, 128, 128]);
    expect([read(layers()[0], "x"), read(layers()[0], "y")]).toEqual([64, 64]);
    pass(749);
    expect(layers()).toHaveLength(1);
    pass(1);
    expect(layers()).toHaveLength(0);
  });

  it("stays inside the window, and inside an ancestor that clips", () => {
    const { button, unmount } = show();
    click(button, { clientX: 990, clientY: 790 });
    const [left = 0, top = 0, width = 0, height = 0] = place(layers()[0]);
    expect([400 + left + width, 200 + top + height]).toEqual([1000, 800]);
    unmount();
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(120);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(80);
    render(
      <div style={{ overflowX: "hidden" }}>
        <ClickBurst>
          <button type="button">Save</button>
        </ClickBurst>
      </div>,
    );
    click(screen.getByRole("button"));
    expect(place(layers()[0])).toEqual([36, 36, 84, 44]);
  });

  it("sends the first colour furthest, and every bead outwards", () => {
    const { button } = show({ colors: ["red", "lime", "blue"], distance: 20 });
    click(button);
    const furthest = (colour: string) =>
      Math.max(
        ...beads()
          .filter((b) => b.style.getPropertyValue("--glowyx-click-burst-color") === colour)
          .map((b) => read(b, "reach")),
      );
    expect(furthest("red")).toBeLessThanOrEqual(20);
    expect(furthest("red")).toBeGreaterThan(furthest("lime"));
    expect(furthest("lime")).toBeGreaterThan(furthest("blue"));
    expect(Math.min(...beads().map((b) => read(b, "reach")))).toBeGreaterThan(
      read(layers()[0], "start"),
    );
    for (const bead of beads()) {
      expect(read(bead, "size")).toBeGreaterThanOrEqual(11);
      expect(read(bead, "size")).toBeLessThanOrEqual(18);
    }
  });

  it("leaves no timer when it goes in mid-burst", () => {
    const { container, unmount } = render(
      <StrictMode>
        <ClickBurst>
          <button type="button">Go</button>
        </ClickBurst>
      </StrictMode>,
    );
    click(container.querySelector("button") as HTMLElement);
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.skipIf(!Activity)("keeps no burst when it is put aside in mid-burst and comes back", () => {
    if (!Activity) return;
    const view = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <ClickBurst>
          <button type="button">Go</button>
        </ClickBurst>
      </Activity>
    );
    const { container, rerender } = render(view("visible"));
    const button = container.querySelector("button") as HTMLElement;
    click(button);
    expect(layers()).toHaveLength(1);
    rerender(view("hidden"));
    expect(vi.getTimerCount()).toBe(0);
    rerender(view("visible"));
    expect(layers()).toHaveLength(0);
    pass(100);
    click(button);
    expect(layers()).toHaveLength(1);
  });

  it("has no accessibility violations in mid-burst", async () => {
    const { button } = show();
    click(button);
    expect(layers()).toHaveLength(1);
    vi.useRealTimers();
    await expectNoA11yViolations(document.body);
  });

  it("sends no burst from the server", () => {
    const html = renderToString(
      <ClickBurst>
        <button type="button">Like</button>
      </ClickBurst>,
    );
    expect(html).toContain("Like");
    expect(html).not.toMatch(/<[^>]*data-click-burst-layer/);
  });

  it("lets every click through, and has six bursts at most", () => {
    const { button } = show();
    for (let i = 0; i < 11; i++) {
      click(button);
      pass(65);
    }
    expect(onClick).toHaveBeenCalledTimes(11);
    expect(layers()).toHaveLength(6);
  });

  it("takes two clicks within 60 ms for one", () => {
    const { button } = show();
    click(button);
    pass(59);
    click(button);
    expect(layers()).toHaveLength(1);
    pass(1);
    click(button);
    expect(layers()).toHaveLength(2);
  });

  it("starts from the middle of what a key pressed", () => {
    const { button } = show();
    click(button, { detail: 0, clientX: 0, clientY: 0 });
    const [left = 0, top = 0] = place(layers()[0]);
    expect([400 + left + read(layers()[0], "x"), 200 + top + read(layers()[0], "y")]).toEqual([
      460, 240,
    ]);
  });

  it("counts from inside a border of its own", () => {
    vi.spyOn(Element.prototype, "clientLeft", "get").mockReturnValue(3);
    vi.spyOn(Element.prototype, "clientTop", "get").mockReturnValue(2);
    click(show().button);
    expect(place(layers()[0])).toEqual([33, 34, 128, 128]);
  });

  it("draws nothing for a point that nobody can see", () => {
    const { button } = show();
    click(button, { clientX: 1100 });
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(layers()).toHaveLength(0);
  });

  it.each([[undefined], [[]]])("draws in the glow colours with colors %j", (colors) => {
    click(show({ colors }).button);
    const drawn = beads().map((b) => b.style.getPropertyValue("--glowyx-click-burst-color"));
    [1, 2, 3, 1].forEach((glow, i) => {
      expect(drawn[i]).toMatch(new RegExp(`^var\\(--glow-${glow}, oklch\\(.+\\)\\)$`));
    });
  });

  it.each([
    [200, 75],
    [-1, 0],
    [Number.NaN, 56],
  ])("a distance of %s counts as %s", (distance, reach) => {
    click(show({ distance }).button);
    expect(place(layers()[0]).slice(2)).toEqual([2 * (reach + 8), 2 * (reach + 8)]);
  });

  it.each([
    [2.6, 3],
    [100, 60],
    [-1, 0],
    [Number.NaN, 18],
  ])("a count of %s gives %s beads", (count, given) => {
    click(show({ count }).button);
    expect(beads()).toHaveLength(given);
  });

  it("adds nothing with enabled off, or under reduced motion", () => {
    const { button, unmount } = show({ enabled: false });
    click(button);
    expect(layers()).toHaveLength(0);
    unmount();
    setReducedMotion(true);
    click(show().button);
    expect(layers()).toHaveLength(0);
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("leaves alone a click beside the button, and one on a button that is disabled or busy", () => {
    const { root, unmount } = show();
    click(root);
    expect(layers()).toHaveLength(0);
    unmount();
    render(
      <ClickBurst>
        <Button loading>Saving</Button>
        <Button disabled>Save</Button>
      </ClickBurst>,
    );
    for (const button of screen.getAllByRole("button")) {
      pass(100);
      click(button);
    }
    expect(layers()).toHaveLength(0);
  });

  it("leaves alone a click in something that is drawn elsewhere", () => {
    render(
      <ClickBurst>
        {createPortal(
          <button type="button" onClick={onClick}>
            Elsewhere
          </button>,
          document.body,
        )}
      </ClickBurst>,
    );
    click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(layers()).toHaveLength(0);
  });

  it("answers a click on itself where render makes it the button", () => {
    render(<ClickBurst render={<button type="button" />}>Like</ClickBurst>);
    click(screen.getByRole("button"));
    expect(layers()).toHaveLength(1);
  });
});

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { Button } from "../ui/button.js";
import { HoverFill, type HoverFillProps } from "./hover-fill.js";

testEffectContract({
  slug: "hover-fill",
  render: (props) => (
    <button type="button" aria-label="Start">
      <HoverFill {...props} />
    </button>
  ),
  decorative: true,
});

describe("Hover Fill", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(100, 100, 200, 40),
    );
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(200);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(40);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const show = (props: Partial<HoverFillProps> = {}, disabled = false) => {
    render(
      <Button variant="outline" disabled={disabled}>
        <HoverFill {...props} />
        Start free
      </Button>,
    );
    const host = screen.getByRole("button");
    const front = host.querySelector("[data-hover-fill-front]") as HTMLElement;
    return { host, clip: () => front.style.clipPath };
  };
  const at = (clientX: number, clientY: number, pointerType = "mouse") => ({
    clientX,
    clientY,
    pointerType,
  });
  const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

  it("grows from where the pointer comes in, and drains to where it leaves", () => {
    const { host, clip } = show();
    fireEvent.pointerEnter(host, at(100, 120));
    expect(clip()).toMatch(/^circle\([\d.]+% at 0% 50%\)$/);
    // Past the farthest corner: at least the root of 200² + 20², counted from the diagonal over the root of 2.
    expect(Number.parseFloat(clip().slice(7))).toBeGreaterThan(139);
    pass(400);
    fireEvent.pointerLeave(host, at(300, 110));
    expect(clip()).toBe("circle(0% at 100% 25%)");
  });

  it("changes the words with it, and says so on the parent", () => {
    const { host } = show({ textColor: "white" });
    fireEvent.pointerEnter(host, at(100, 120));
    expect(host).not.toHaveAttribute("data-filled");
    pass(100);
    expect(host).toHaveAttribute("data-filled");
    expect(host.style.getPropertyValue("--glowyx-hover-fill-text")).toBe("white");
    fireEvent.pointerLeave(host, at(100, 120));
    pass(100);
    expect(host).not.toHaveAttribute("data-filled");
  });

  it.each([
    ["the left", 100, 120, "inset(0% 100% 0% 0%)"],
    ["the right", 299, 120, "inset(0% 0% 0% 100%)"],
    ["the top", 200, 101, "inset(0% 0% 100%)"],
    ["the bottom", 200, 140, "inset(100% 0% 0%)"],
  ])("leaves with a straight front over %s", (_, x, y, shut) => {
    const { host, clip } = show({ shape: "edge" });
    fireEvent.pointerEnter(host, at(200, 120));
    expect(clip()).toBe("inset(0%)");
    pass(400);
    fireEvent.pointerLeave(host, at(x, y));
    expect(clip()).toBe(shut);
  });

  it.each([
    ["start", "circle(0% at 0% 50%)"],
    ["bottom", "circle(0% at 50% 100%)"],
    ["center", "circle(0% at 50% 50%)"],
  ] as const)("goes back to the %s when it always comes from there", (from, shut) => {
    const { host, clip } = show({ from });
    fireEvent.pointerEnter(host, at(300, 100));
    fireEvent.pointerLeave(host, at(300, 100));
    expect(clip()).toBe(shut);
  });

  it("leaves nothing behind after a tap", () => {
    const { host, clip } = show();
    fireEvent.pointerEnter(host, at(150, 120, "touch"));
    fireEvent.pointerMove(host, at(151, 120, "touch"));
    pass(400);
    expect(clip()).toBe("");
    expect(host).not.toHaveAttribute("data-filled");
  });

  it("doesn't fill a disabled button", () => {
    const { host, clip } = show({}, true);
    fireEvent.pointerEnter(host, at(150, 120));
    fireEvent.pointerMove(host, at(151, 120));
    expect(clip()).toBe("");
  });

  it("fills from the middle for the keyboard, and stays while the focus does", () => {
    const { host, clip } = show();
    act(() => host.focus());
    expect(clip()).toMatch(/at 50% 50%\)$/);
    pass(400);
    fireEvent.pointerEnter(host, at(100, 120));
    fireEvent.pointerLeave(host, at(100, 120));
    expect(clip()).not.toMatch(/^circle\(0%/);
    act(() => host.blur());
    expect(clip()).toBe("circle(0% at 50% 50%)");
  });

  it("fills for a focus that was there before it", () => {
    render(
      <Button variant="outline" autoFocus>
        <HoverFill />
        Start free
      </Button>,
    );
    expect(screen.getByRole("button")).toHaveFocus();
    pass(400);
    expect(screen.getByRole("button")).toHaveAttribute("data-filled");
  });

  it("stays filled when its colours change under the pointer", () => {
    const fill = (textColor: string) => (
      <button type="button">
        <HoverFill textColor={textColor} />
        Follow
      </button>
    );
    const { rerender } = render(fill("white"));
    const host = screen.getByRole("button");
    fireEvent.pointerEnter(host, at(100, 120));
    pass(400);
    rerender(fill("black"));
    expect(host).toHaveAttribute("data-filled");
    expect(host.style.getPropertyValue("--glowyx-hover-fill-text")).toBe("black");
  });

  it("notices a pointer that was there before it", () => {
    const { host, clip } = show();
    fireEvent.pointerMove(host, at(200, 120));
    expect(clip()).toMatch(/at 50% 50%\)$/);
  });

  it("finds the button behind a part without a box", () => {
    render(
      <button type="button" aria-label="Add">
        <span style={{ display: "contents" }}>
          <HoverFill />
        </span>
      </button>,
    );
    expect(screen.getByRole("button")).toHaveAttribute("data-hover-fill-host");
  });

  it("gives the parent back as it was", () => {
    const { rerender } = render(
      <button type="button">
        <HoverFill />
        Start
      </button>,
    );
    const host = screen.getByRole("button");
    fireEvent.pointerEnter(host, at(100, 120));
    pass(400);
    rerender(<button type="button">Start</button>);
    expect(screen.getByRole("button")).toBe(host);
    expect(host.getAttributeNames()).not.toContain("data-hover-fill-host");
    expect(host).not.toHaveAttribute("data-filled");
    expect(host.style).toHaveLength(0);
  });

  it("stays filled for the current page only when it may", () => {
    const { container, rerender } = render(
      <a href="/" aria-current="page">
        <HoverFill />
        Home
      </a>,
    );
    const fill = container.querySelector("[data-glowyx-hover-fill]");
    expect(fill).toHaveAttribute("data-current");
    expect(screen.getByRole("link")).toHaveAttribute("data-hover-fill-host", "current");
    rerender(
      <a href="/" aria-current="page">
        <HoverFill current={false} />
        Home
      </a>,
    );
    expect(fill).not.toHaveAttribute("data-current");
    expect(screen.getByRole("link")).toHaveAttribute("data-hover-fill-host", "");
  });
});

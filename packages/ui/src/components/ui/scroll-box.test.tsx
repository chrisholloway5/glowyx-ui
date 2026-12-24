import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerResize } from "../../../test/observers.js";
import { ScrollBox } from "./scroll-box.js";

const box = () => document.querySelector("[data-slot=scroll-box]") as HTMLElement;

/** Sizes that jsdom doesn't work out: 100px of room, and this much in it. */
function fill(width: number, height = 100) {
  for (const [name, value] of Object.entries({
    clientWidth: 100,
    clientHeight: 100,
    scrollWidth: width,
    scrollHeight: height,
  })) {
    Object.defineProperty(box(), name, { value, configurable: true });
  }
  act(() => {
    triggerResize(box());
    vi.advanceTimersByTime(16);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("ScrollBox", () => {
  it("is a plain div on a server and while all of it fits", () => {
    const html = renderToString(<ScrollBox label="Install command">npm</ScrollBox>);
    expect(html).not.toMatch(/tabindex|role=|aria-label|data-overflows/);
    render(<ScrollBox label="Install command">npm</ScrollBox>);
    expect(box()).not.toHaveAttribute("tabindex");
    expect(box()).not.toHaveAttribute("role");
    expect(box()).not.toHaveAttribute("aria-label");
  });

  it("is a stop with a name while something is hidden", async () => {
    render(<ScrollBox label="Install command">npm</ScrollBox>);
    fill(500);
    const group = screen.getByRole("group", { name: "Install command" });
    expect(group).toHaveAttribute("tabindex", "0");
    expect(group).toHaveAttribute("data-overflows", "x");
    expect(group).toHaveAttribute("data-start");
    expect(group).not.toHaveAttribute("data-end");
    vi.useRealTimers();
    await expectNoA11yViolations(group);
    vi.useFakeTimers();
    fill(100);
    expect(box()).not.toHaveAttribute("tabindex");
    expect(box()).not.toHaveAttribute("data-start");
  });

  it("notices text that gets longer without a change of size", async () => {
    const code = (text: string) => (
      <ScrollBox label="Install command">
        <pre>
          <code>{text}</code>
        </pre>
      </ScrollBox>
    );
    const { rerender } = render(code("npm"));
    fill(100);
    Object.defineProperty(box(), "scrollWidth", { value: 500, configurable: true });
    rerender(code("npm install glowyx-ui"));
    // The observer tells of it in a microtask, and the box looks in the frame after that.
    await act(async () => {});
    act(() => {
      vi.advanceTimersByTime(32);
    });
    expect(box()).toHaveAttribute("tabindex", "0");
  });

  it("only looks along its own axis", () => {
    const { rerender } = render(<ScrollBox label="Log" axis="x" />);
    fill(100, 500);
    expect(box()).not.toHaveAttribute("tabindex");
    rerender(<ScrollBox label="Log" axis="y" />);
    expect(box()).toHaveAttribute("data-overflows", "y");
    rerender(<ScrollBox label="Log" axis="both" />);
    expect(box()).toHaveAttribute("tabindex", "0");
  });

  it("stays a stop until the focus leaves", () => {
    render(<ScrollBox label="Log">text</ScrollBox>);
    fill(500);
    act(() => box().focus());
    fill(100);
    expect(box()).toHaveFocus();
    expect(screen.getByRole("group", { name: "Log" })).toHaveAttribute("tabindex", "0");
    expect(box()).not.toHaveAttribute("data-overflows");
    act(() => box().blur());
    expect(box()).not.toHaveAttribute("tabindex");
  });

  it("isn't a stop because of the focus of something in it", () => {
    render(
      <ScrollBox label="Log">
        <button type="button">Copy</button>
      </ScrollBox>,
    );
    act(() => screen.getByRole("button").focus());
    expect(box()).not.toHaveAttribute("tabindex");
  });

  it("takes a heading's id, a role, another element, handlers and a class", () => {
    const onFocus = vi.fn();
    const ref = createRef<HTMLElement>();
    render(
      <>
        <h2 id="title">Changes</h2>
        <ScrollBox
          ref={ref}
          role="region"
          aria-labelledby="title"
          render={<pre />}
          className="overflow-x-scroll"
          onFocus={onFocus}
        />
      </>,
    );
    // A role of the caller's is always there, and so its name is.
    expect(screen.getByRole("region", { name: "Changes" })).toBe(ref.current);
    expect(ref.current?.tagName).toBe("PRE");
    expect(ref.current).toHaveClass("overflow-x-scroll");
    expect(ref.current).not.toHaveClass("overflow-x-auto");
    fill(500);
    act(() => box().focus());
    expect(onFocus).toHaveBeenCalledOnce();
  });

  it("asks for a name", () => {
    // @ts-expect-error: a stop of the Tab key without a name says nothing.
    render(<ScrollBox>text</ScrollBox>);
    expect(box()).toHaveTextContent("text");
  });
});

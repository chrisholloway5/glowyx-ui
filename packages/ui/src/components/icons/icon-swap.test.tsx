import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IconSwap } from "./icon-swap.js";

const icons = {
  first: <svg data-testid="first" aria-hidden />,
  second: <svg data-testid="second" aria-hidden />,
  third: <svg data-testid="third" aria-hidden />,
};
const root = () => document.querySelector("[data-slot=icon-swap]") as HTMLElement;
const items = () => Array.from(root().children);
const shown = () => root().querySelectorAll("[data-selected]");

afterEach(() => vi.restoreAllMocks());

describe("IconSwap", () => {
  it("keeps every icon in the page and shows one", () => {
    const { rerender } = render(<IconSwap icons={icons} value="first" />);
    const first = screen.getByTestId("first");
    expect(shown()).toHaveLength(1);
    expect(shown()[0]).toContainElement(first);
    rerender(<IconSwap icons={icons} value="third" />);
    expect(shown()).toHaveLength(1);
    expect(shown()[0]).toContainElement(screen.getByTestId("third"));
    // The same element, so its transition goes on from where it is.
    expect(screen.getByTestId("first")).toBe(first);
    expect(first.parentElement).toHaveClass("invisible", "opacity-0");
  });

  it("puts the earlier icons on one side and the later ones on the other", () => {
    const { rerender } = render(<IconSwap icons={icons} value="second" effect="slide" />);
    expect(items()[0]).toHaveClass("-translate-y-1/2");
    expect(items()[2]).toHaveClass("translate-y-1/2");
    rerender(<IconSwap icons={icons} value="second" effect="slide" direction="down" />);
    expect(items()[0]).toHaveClass("translate-y-1/2");
    expect(items()[2]).toHaveClass("-translate-y-1/2");
  });

  it("shows nothing for an unknown value, and says so once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const other = "forth" as "first";
    const { rerender } = render(<IconSwap icons={icons} value={other} />);
    rerender(<IconSwap icons={icons} value={other} size="lg" />);
    expect(shown()).toHaveLength(0);
    expect(items()).toHaveLength(3);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('no icon named "forth"');
  });

  it("takes only the names of its icons as a value", () => {
    // @ts-expect-error "forth" isn't one of them.
    const wrong = () => <IconSwap icons={icons} value="forth" />;
    expect(wrong).toBeTypeOf("function");
  });

  it("is hidden without a label, and one image with it, whatever the icons say", () => {
    const named = {
      on: (
        <svg role="img">
          <title>Sun</title>
        </svg>
      ),
      off: <svg aria-hidden />,
    };
    const { rerender } = render(<IconSwap icons={named} value="on" />);
    expect(root()).toHaveAttribute("aria-hidden", "true");
    rerender(<IconSwap icons={named} value="on" label="Day" />);
    expect(root()).not.toHaveAttribute("aria-hidden");
    expect(screen.getAllByRole("img")).toEqual([root()]);
    expect(root()).toHaveAccessibleName("Day");
  });

  it("is an image with an aria-label too", () => {
    render(<IconSwap icons={{ off: <svg aria-hidden /> }} value="off" aria-label="Night" />);
    expect(root()).not.toHaveAttribute("aria-hidden");
    expect(screen.getByRole("img", { name: "Night" })).toBe(root());
  });

  it("takes a size, a duration in seconds, props, a ref, classes and styles", () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <IconSwap
        ref={ref}
        icons={icons}
        value="first"
        size={32}
        duration={0.5}
        id="swap"
        className="text-primary"
        style={{ opacity: 0.5 }}
      />,
    );
    expect(ref.current).toBe(root());
    expect(root()).toHaveAttribute("id", "swap");
    expect(root()).toHaveClass("text-primary");
    expect(root()).toHaveStyle({ opacity: "0.5" });
    expect([root().style.width, root().style.height]).toEqual(["2rem", "2rem"]);
    expect(root().style.getPropertyValue("--glowyx-icon-swap-duration")).toBe("0.5s");
  });

  it("is drawn by the server with the right icon", () => {
    const html = renderToString(<IconSwap icons={icons} value="second" />);
    expect(html).toMatch(/data-selected=""[^>]*><svg data-testid="second"/);
  });
});

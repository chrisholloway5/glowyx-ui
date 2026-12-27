import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Heading, type HeadingProps } from "./heading.js";

const heading = () => screen.getByRole("heading");
/** The text style whose variables the heading reads. */
const styleOf = (props: HeadingProps) => {
  const { unmount } = render(<Heading {...props}>Billing</Heading>);
  const [, style] = /--glowyx-text-([a-z-]+)-size/.exec(heading().className) ?? [];
  unmount();
  return style;
};

afterEach(() => vi.restoreAllMocks());

describe("level and size", () => {
  it("the level picks the element, and the size does not", () => {
    const { rerender } = render(<Heading>Billing</Heading>);
    expect(screen.getByRole("heading", { level: 2 }).localName).toBe("h2");
    rerender(
      <Heading level={3} size="display-lg">
        Billing
      </Heading>,
    );
    expect(screen.getByRole("heading", { level: 3 }).localName).toBe("h3");
    expect(heading()).toHaveAttribute("data-size", "display-lg");
  });

  it("the size follows the level until one is given", () => {
    const levels = [1, 2, 3, 4, 5, 6] as const;
    expect(levels.map((level) => styleOf({ level }))).toEqual([
      "title-xl",
      "title-lg",
      "title-md",
      "title-sm",
      "title-sm",
      "title-sm",
    ]);
    expect(styleOf({ level: 6, size: "display-sm" })).toBe("display-sm");
  });
});

describe("another element", () => {
  it("is a heading of the same level when it is none by itself", () => {
    render(
      <Heading level={3} render={<div />}>
        Billing
      </Heading>,
    );
    expect(screen.getByRole("heading", { level: 3 }).localName).toBe("div");
  });

  it("keeps the level it has by itself", () => {
    render(<Heading render={<h4 />}>Billing</Heading>);
    expect(heading().localName).toBe("h4");
    expect(heading()).not.toHaveAttribute("aria-level");
  });
});

describe("without words", () => {
  it("draws nothing, and says so once in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container, rerender } = render(<Heading level={3}>{""}</Heading>);
    expect(container).toBeEmptyDOMElement();
    // A name that is still on its way is no mistake.
    expect(warn).not.toHaveBeenCalled();
    rerender(<Heading level={3} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Heading>{[" ", null, false]}</Heading>);
    expect(container).toBeEmptyDOMElement();
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]?.[0]).toContain("level 3 has no words");
    rerender(<Heading>{0}</Heading>);
    expect(heading()).toHaveTextContent("0");
  });

  it("draws what the other element brings", () => {
    render(<Heading render={<h2>Billing</h2>} />);
    expect(heading()).toHaveTextContent("Billing");
  });
});

it("cuts only what is seen, and leaves the last line's tails alone", () => {
  render(
    <Heading size="display-lg" lines={8} trim>
      A long title
    </Heading>,
  );
  expect(heading().style.getPropertyValue("--glowyx-text-lines")).toBe("8");
  expect(heading()).toHaveClass("pb-[0.08em]");
  expect(heading().className).not.toContain("text-box");
  expect(heading()).toHaveAccessibleName("A long title");
});

it("lets the caller's classes win, and hands on the ref and attributes", () => {
  const ref = createRef<HTMLElement>();
  render(
    <Heading ref={ref} id="billing" className="text-4xl text-red-600">
      Billing
    </Heading>,
  );
  expect(ref.current).toBe(heading());
  expect(heading()).toHaveAttribute("id", "billing");
  expect(heading()).toHaveClass("text-4xl", "text-red-600");
  expect(heading()).not.toHaveClass("text-foreground");
  expect(heading().className).not.toContain("title-lg-size");
});

import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { PullQuote } from "./pull-quote.js";

const sentence = "The harbour only closes when the last boat is in.";
const root = () => document.querySelector<HTMLElement>("[data-slot=pull-quote]");
const text = () => document.querySelector("[data-slot=pull-quote-text]");

describe("a sentence that also stands in the text", () => {
  it("is hidden from screen readers and search engines, and nothing in it takes the focus", () => {
    render(
      <PullQuote source="Page 3">
        The harbour <a href="#closes">only closes</a> late.
      </PullQuote>,
    );
    expect(screen.queryByRole("complementary", { hidden: true })).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    // Search engines know data-nosnippet on this element, and not on an aside.
    expect(root()?.localName).toBe("div");
    expect(root()).toHaveAttribute("data-nosnippet");
    expect(root()).toHaveAttribute("aria-hidden", "true");
    expect(root()).toHaveAttribute("inert");
    expect(root()).not.toHaveTextContent("Page 3");
  });
});

describe("a sentence of its own", () => {
  it("is an aside with a name, and shows its source", () => {
    render(
      <PullQuote repeats={false} source="From the harbour rules">
        {sentence}
      </PullQuote>,
    );
    const aside = screen.getByRole("complementary", { name: "Quote" });
    expect(aside).toHaveTextContent(`${sentence}From the harbour rules`);
    expect(aside).not.toHaveAttribute("data-nosnippet");
    expect(aside).not.toHaveAttribute("inert");
  });

  it("takes a name in another language", () => {
    render(
      <PullQuote repeats={false} label="Zitat">
        {sentence}
      </PullQuote>,
    );
    expect(screen.getByRole("complementary", { name: "Zitat" })).toBeInTheDocument();
  });
});

describe("the size", () => {
  const sizeOf = (props: Parameters<typeof PullQuote>[0]) => {
    const { unmount } = render(<PullQuote {...props} />);
    const [, size] = /--glowyx-text-([a-z-]+)-size/.exec(text()?.className ?? "") ?? [];
    unmount();
    return size;
  };

  it("goes down a step beside the text, and one more after 140 characters", () => {
    const long = "word ".repeat(29);
    expect(sizeOf({ children: sentence, size: "xl" })).toBe("display-md");
    expect(sizeOf({ children: sentence, size: "xl", side: "end" })).toBe("display-sm");
    expect(sizeOf({ children: long, size: "xl", side: "end" })).toBe("title-xl");
    expect(sizeOf({ children: long, side: "start" })).toBe("title-md");
  });

  it("counts the letters inside elements too", () => {
    const children = [<em key="a">{"word ".repeat(20)}</em>, "word ".repeat(20)];
    expect(sizeOf({ children })).toBe("title-lg");
  });
});

it("hangs an opening mark in the margin", () => {
  const { rerender } = render(<PullQuote>“Nobody books in winter.”</PullQuote>);
  expect(text()).toHaveClass("-indent-[0.45em]");
  rerender(<PullQuote>Nobody books in winter.</PullQuote>);
  expect(text()).not.toHaveClass("-indent-[0.45em]");
});

it("hands on the ref, attributes and classes", () => {
  const ref = createRef<HTMLElement>();
  render(
    <PullQuote ref={ref} id="late" className="my-2" side="wide" variant="mark" size="lg">
      {sentence}
    </PullQuote>,
  );
  expect(ref.current).toBe(root());
  expect(root()).toHaveAttribute("id", "late");
  expect(root()).toHaveClass("my-2");
  expect(root()).not.toHaveClass("my-10");
  expect(root()?.dataset).toMatchObject({ side: "wide", variant: "mark", size: "lg" });
});

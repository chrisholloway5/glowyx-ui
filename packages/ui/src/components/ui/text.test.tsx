import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Text } from "./text.js";

const text = () => screen.getByText("Renews in May");

afterEach(() => vi.restoreAllMocks());

it("without props it is a paragraph that looks like the text around it", () => {
  render(<Text>Renews in May</Text>);
  expect(text().localName).toBe("p");
  expect(text().className).toBe("wrap-break-word min-w-0");
  expect(text()).not.toHaveAttribute("style");
});

it("gives a lead and an eyebrow the quiet tone until one is given", () => {
  const { rerender } = render(<Text size="lead">Renews in May</Text>);
  expect(text()).toHaveClass("text-muted-foreground", "text-pretty");
  rerender(
    <Text size="lead" tone="inherit" wrap="balance">
      Renews in May
    </Text>,
  );
  expect(text()).toHaveClass("text-inherit", "text-balance");
  expect(text()).not.toHaveClass("text-muted-foreground");
  rerender(<Text size="eyebrow">Renews in May</Text>);
  expect(text()).toHaveClass("text-muted-foreground", "uppercase");
  rerender(<Text size="body">Renews in May</Text>);
  expect(text()).not.toHaveAttribute("data-tone");
});

describe("the measure", () => {
  it("takes a name or a number of characters", () => {
    const { rerender } = render(<Text measure="narrow">Renews in May</Text>);
    expect(text()).toHaveClass("max-w-[45ch]");
    rerender(<Text measure={52}>Renews in May</Text>);
    expect(text().style.getPropertyValue("--glowyx-text-measure")).toBe("52");
    rerender(<Text measure={Number.NaN}>Renews in May</Text>);
    expect(text().className).not.toContain("max-w");
  });

  it("moves the lines to the side they are aligned to", () => {
    const { rerender } = render(
      <Text measure="narrow" align="center">
        Renews in May
      </Text>,
    );
    expect(text()).toHaveClass("mx-auto", "text-center");
    rerender(<Text align="center">Renews in May</Text>);
    expect(text()).not.toHaveClass("mx-auto");
  });
});

it("puts typed words in a direction of their own", () => {
  render(
    <Text isolate render={<span />}>
      Renews in May
    </Text>,
  );
  expect(text().localName).toBe("span");
  expect(text()).toHaveAttribute("dir", "auto");
});

it("warns once of a block inside the paragraph, and not when it is a div", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  // React has its own words for it, which don't say what to do.
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { rerender } = render(
    <Text render={<div />}>
      <div>Renews</div>
    </Text>,
  );
  expect(warn).not.toHaveBeenCalled();
  rerender(
    <Text>
      Renews{" "}
      <span>
        <ul />
      </span>
    </Text>,
  );
  expect(warn).toHaveBeenCalledOnce();
  expect(warn.mock.calls[0]?.[0]).toContain("a <ul> in it");
  expect(warn.mock.calls[0]?.[0]).toContain("render={<div />}");
});

it("lets the caller's classes and style win, and hands on the ref", () => {
  const ref = createRef<HTMLElement>();
  render(
    <Text ref={ref} size="caption" lines={9} className="max-w-xs text-lg" style={{ color: "red" }}>
      Renews in May
    </Text>,
  );
  expect(ref.current).toBe(text());
  expect(text()).toHaveClass("text-lg", "max-w-xs");
  expect(text().className).not.toContain("caption-size");
  expect(text().style.color).toBe("red");
  expect(text().style.getPropertyValue("--glowyx-text-lines")).toBe("9");
});

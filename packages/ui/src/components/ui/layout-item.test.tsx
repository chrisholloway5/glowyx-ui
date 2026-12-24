import { render, screen } from "@testing-library/react";
import { type ComponentProps, createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Card } from "./card.js";
import { LayoutItem, type LayoutItemProps } from "./layout-item.js";
import { Stack } from "./stack.js";

const item = () => screen.getByTestId("item");

describe("LayoutItem", () => {
  it("is a plain element that adds nothing by itself", () => {
    render(<LayoutItem data-testid="item">x</LayoutItem>);
    expect(item()).toHaveAttribute("data-slot", "layout-item");
    expect(item()).not.toHaveAttribute("role");
    expect(item()).not.toHaveAttribute("style");
    expect(item().className).toBe("");
  });

  it("keeps its own props off the element", () => {
    render(
      <LayoutItem
        data-testid="item"
        width="fill"
        height={4}
        minWidth={1}
        maxWidth={2}
        minHeight={1}
        maxHeight={2}
        grow={2}
        alignSelf="center"
        justifySelf="end"
        columnSpan={2}
        rowSpan={2}
        columnStart={1}
        respondTo="container"
      />,
    );
    expect(item().getAttributeNames().sort()).toEqual([
      "class",
      "data-slot",
      "data-testid",
      "style",
    ]);
  });

  it("lends its sizes to another component without an element more", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <LayoutItem ref={ref} data-testid="item" width="fill" render={<Card className="p-0" />} />,
    );
    expect(container.querySelectorAll("*")).toHaveLength(1);
    expect(item()).toHaveClass("bg-card", "p-0", "w-(--glowyx-width)", "flex-(--glowyx-flex)");
    expect(ref.current).toBe(item());
  });

  it("merges className last, and keeps the caller's style", () => {
    render(<LayoutItem data-testid="item" width={4} className="w-9" style={{ color: "red" }} />);
    expect(item()).toHaveClass("w-9");
    expect(item()).not.toHaveClass("w-(--glowyx-width)");
    expect(item().style.color).toBe("red");
  });

  it("tells its parent when it is out of the flow, and stays in the order of reading", () => {
    render(
      <Stack data-testid="stack">
        <button type="button">Messages</button>
        <LayoutItem data-testid="item" place="top-end">
          3 new
        </LayoutItem>
      </Stack>,
    );
    expect(item()).toHaveAttribute("data-placed");
    expect(screen.getByTestId("stack")).toHaveClass("[:where(&:has(>[data-placed]))]:relative");
    expect(screen.getByTestId("stack")).toHaveTextContent("Messages3 new");
  });

  it("stands in the middle of an edge as large as its content, unless it has a size", () => {
    const { rerender } = render(<LayoutItem data-testid="item" place="top" />);
    expect(item()).toHaveClass("mx-auto", "w-fit");
    rerender(<LayoutItem data-testid="item" place="top" width={8} />);
    expect(item()).not.toHaveClass("w-fit");
  });

  it("has a props type for a wrapper to take", () => {
    expectTypeOf<LayoutItemProps>().toEqualTypeOf<Omit<ComponentProps<typeof LayoutItem>, "ref">>();
    // @ts-expect-error -- a place that isn't one
    const wrong: LayoutItemProps = { place: "middle" };
    expect(wrong).toBeDefined();
  });

  it("server-renders", () => {
    expect(
      renderToString(<LayoutItem width={{ base: "fill", md: "20rem" }}>x</LayoutItem>),
    ).toContain("--glowyx-width-md:var(--glowyx-at-md) 20rem");
  });

  it("has no axe violations", async () => {
    const { container } = render(<LayoutItem width="fill">Text</LayoutItem>);
    await expectNoA11yViolations(container);
  });
});

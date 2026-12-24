import { render, screen } from "@testing-library/react";
import { type ComponentProps, createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Card } from "./card.js";
import { Grid, type GridProps } from "./grid.js";

const grid = () => screen.getByTestId("grid");
const cssVar = (name: string) => grid().style.getPropertyValue(`--glowyx-${name}`);
const show = (props: GridProps = {}) => render(<Grid data-testid="grid" {...props} />);

describe("Grid", () => {
  it("is one column with a gap of 1.5rem, and is no grid to a screen reader", () => {
    show();
    expect(grid()).toHaveClass("grid", "grid-cols-[minmax(0,1fr)]", "gap-6");
    expect(grid()).toHaveAttribute("data-slot", "grid");
    expect(grid()).not.toHaveAttribute("role");
  });

  it("keeps its own props off the element", () => {
    show({
      columns: 2,
      minItemWidth: 40,
      maxColumns: 3,
      fit: "fit",
      rows: 2,
      rowHeight: "equal",
      gap: 2,
      columnGap: 1,
      rowGap: 1,
      padding: 1,
      align: "start",
      justify: "center",
      dense: true,
      respondTo: "container",
      columnSpan: "full",
    });
    expect(grid().getAttributeNames().sort()).toEqual([
      "class",
      "data-slot",
      "data-testid",
      "style",
    ]);
  });

  it.each([
    [3, "repeat(3, minmax(0, 1fr))"],
    ["4", "repeat(4, minmax(0, 1fr))"],
    ["16rem 1fr", "16rem minmax(0, 1fr)"],
    ["repeat(2, 1.5fr) auto", "repeat(2, minmax(0, 1.5fr)) auto"],
    ["minmax(10rem, 1fr) 2fr", "minmax(10rem, 1fr) minmax(0, 2fr)"],
    ["minmax(min(10rem, 100%), 1fr) .5fr", "minmax(min(10rem, 100%), 1fr) minmax(0, .5fr)"],
    ["[main-1fr] 1fr", "[main-1fr] minmax(0, 1fr)"],
  ])("makes columns of %j", (columns, css) => {
    show({ columns });
    expect(cssVar("grid-columns")).toBe(css);
  });

  it.each([0, -2, 1.5, Number.NaN, "", "1fr; color: red"])("takes %j as not given", (columns) => {
    show({ columns });
    expect(cssVar("grid-columns")).toBe("");
  });

  it("is one column below the first width that was given", () => {
    show({ columns: { md: 2, lg: "1fr 20rem" } });
    expect(cssVar("grid-columns")).toBe(
      "var(--glowyx-grid-columns-lg, var(--glowyx-grid-columns-md, minmax(0, 1fr)))",
    );
    // A list may have any number of columns, so nothing is cut there.
    expect(cssVar("count")).toBe("var(--glowyx-count-lg, var(--glowyx-count-md, 1))");
    expect(cssVar("count-md")).toBe("var(--glowyx-at-md) 2");
    expect(cssVar("count-lg")).toBe("var(--glowyx-at-lg) 1000");
  });

  it("makes as many columns as fit, none wider than the grid", () => {
    show({ minItemWidth: "20rem", columns: 3 });
    expect(cssVar("grid-columns")).toBe("repeat(auto-fill, minmax(min(20rem, 100%), 1fr))");
    // A span isn't cut to a number nobody knows, nor to that of a grid further out.
    expect(cssVar("count")).toBe("1000");
  });

  it("limits them by the share of each, with the gap that lies between columns", () => {
    const { unmount } = show({ minItemWidth: 40, maxColumns: 3, fit: "fit" });
    expect(cssVar("grid-columns")).toBe(
      "repeat(auto-fit, minmax(max(min(calc(var(--spacing, 0.25rem) * 40), 100%), (100% - calc(var(--spacing, 0.25rem) * 6) * 2) / 3 - 0.1px), 1fr))",
    );
    unmount();
    const other = show({ minItemWidth: 40, maxColumns: 2, gap: 2 });
    expect(cssVar("grid-columns")).toContain("var(--glowyx-gap) * 1) / 2");
    other.unmount();
    show({ minItemWidth: 40, maxColumns: 2, gap: 2, columnGap: 1 });
    expect(cssVar("grid-columns")).toContain("var(--glowyx-column-gap) * 1) / 2");
  });

  it("leaves a limit out that is none", () => {
    show({ minItemWidth: 40, maxColumns: 0 });
    expect(cssVar("grid-columns")).not.toMatch(/[^n]max\(/);
  });

  it("counts under another name when it spans columns of a grid around it", () => {
    show({ columns: 2, columnSpan: 3 });
    expect(cssVar("count")).toBe("");
    expect(cssVar("inner-count")).toBe("2");
    expect(cssVar("grid-column")).toContain("span min(3, var(--glowyx-columns, 3))");
  });

  it("makes rows, and rows of one height that still grow", () => {
    const { unmount } = show({ rows: 2, rowHeight: "equal" });
    expect(cssVar("grid-rows")).toBe("repeat(2, 1fr)");
    expect(cssVar("row-height")).toBe("1fr");
    unmount();
    show({ rows: "auto 1fr", rowHeight: { base: "auto", md: 20 } });
    expect(cssVar("grid-rows")).toBe("auto 1fr");
    expect(cssVar("row-height-md")).toBe(
      "var(--glowyx-at-md) minmax(calc(var(--spacing, 0.25rem) * 20), auto)",
    );
  });

  it("aligns its children, and passes over a name that is none", () => {
    const { unmount } = show({ align: "end", justify: "center", dense: true });
    expect(grid()).toHaveClass("items-end", "justify-items-center", "grid-flow-row-dense");
    unmount();
    show({ align: { md: "center" }, justify: "middle" as never });
    expect(cssVar("align")).toBe("var(--glowyx-align-md, stretch)");
    expect(grid().className).not.toMatch(/undefined|justify-items/);
  });

  it("merges className last and keeps the caller's style", () => {
    show({ columns: 2, gap: 2, className: "grid-cols-4 gap-9", style: { color: "red" } });
    expect(grid()).toHaveClass("grid-cols-4", "gap-9");
    expect(grid()).not.toHaveClass("grid-cols-(--glowyx-grid-columns)");
    expect(grid().style.color).toBe("red");
  });

  it("lends its classes to a list or a component", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <Grid ref={ref} columns={2} render={<ul />}>
        <li>One</li>
        <li>Two</li>
      </Grid>,
    );
    expect(ref.current).toBe(screen.getByRole("list"));
    await expectNoA11yViolations(container);
    show({ gap: 3, render: <Card /> });
    expect(grid()).toHaveClass("bg-card", "grid", "gap-(--glowyx-gap)");
  });

  it("has a props type for a wrapper, and renders on a server", () => {
    expectTypeOf<GridProps>().toEqualTypeOf<Omit<ComponentProps<typeof Grid>, "ref">>();
    expect(renderToString(<Grid columns={{ base: 1, sm: 2 }} />)).toContain("--glowyx-count-sm");
  });
});

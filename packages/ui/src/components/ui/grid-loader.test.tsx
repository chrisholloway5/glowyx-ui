import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { wordsOf } from "../../../test/words-of.js";
import { GridLoader, type GridLoaderProps } from "./grid-loader.js";

const root = () => document.querySelector("[data-slot=grid-loader]") as HTMLElement;
const grid = () => document.querySelector("[data-slot=grid-loader-grid]") as HTMLElement;
const cells = () => [...document.querySelectorAll<HTMLElement>("[data-slot=grid-loader-cell]")];
/** The cells row by row, in the order in which their turns come: 0 for the first. */
const order = () => {
  const starts = cells().map((cell) => Number.parseFloat(cell.style.animationDelay));
  const sorted = [...new Set(starts)].sort((a, b) => a - b);
  return starts.map((start) => sorted.indexOf(start));
};
const px = (rem: string) => Number.parseFloat(rem) * 16;

describe("GridLoader", () => {
  it("is a status region with nine squares that run over the corner", () => {
    render(<GridLoader />);
    expect(wordsOf(screen.getByRole("status"))).toBe("Loading");
    expect(order()).toEqual([0, 1, 2, 1, 2, 3, 2, 3, 4]);
  });

  it("winds the spiral inwards, through every cell once", () => {
    const { rerender } = render(<GridLoader pattern="spiral" columns={4} />);
    expect(order()).toEqual([0, 1, 2, 3, 11, 12, 13, 4, 10, 15, 14, 5, 9, 8, 7, 6]);
    for (const columns of [2, 3, 5] as const) {
      rerender(<GridLoader pattern="spiral" columns={columns} />);
      expect([...order()].sort((a, b) => a - b)).toEqual(cells().map((_, index) => index));
    }
  });

  it("runs line by line, to and fro, and out from the middle", () => {
    const { rerender } = render(<GridLoader pattern="rows" />);
    expect(order()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    rerender(<GridLoader pattern="snake" />);
    expect(order()).toEqual([0, 1, 2, 5, 4, 3, 6, 7, 8]);
    rerender(<GridLoader pattern="center" />);
    expect(order()).toEqual([2, 1, 2, 1, 0, 1, 2, 1, 2]);
    // Four cells are equally far from the middle, and all at full strength where nothing moves.
    rerender(<GridLoader pattern="center" columns={2} />);
    expect(order()).toEqual([0, 0, 0, 0]);
    expect(cells().map((cell) => cell.style.opacity)).toEqual(["1", "1", "1", "1"]);
  });

  it("stands on whole pixels in every size, within its box", () => {
    const boxes = { sm: 16, md: 24, lg: 40 };
    const { rerender } = render(<GridLoader />);
    for (const size of ["sm", "md", "lg"] as const) {
      for (const columns of [2, 3, 4, 5] as const) {
        const name = `${size} ${columns}`;
        rerender(<GridLoader size={size} columns={columns} />);
        const [, side = ""] = /repeat\(\d, (.+)\)/.exec(grid().style.gridTemplateColumns) ?? [];
        const [cell, gap, width] = [px(side), px(grid().style.gap), px(grid().style.width)];
        expect(cell % 1, name).toBe(0);
        expect(gap % 1, name).toBe(0);
        // The space on both sides of the grid.
        expect(((boxes[size] - width) / 2) % 1, name).toBe(0);
        expect(columns * cell + (columns - 1) * gap, name).toBeLessThanOrEqual(width);
        expect(width, name).toBeLessThanOrEqual(boxes[size]);
      }
    }
  });

  it("shuffles three squares, whatever the columns", () => {
    const { container, rerender } = render(<GridLoader pattern="shuffle" columns={2} />);
    expect(cells()).toHaveLength(3);
    expect(new Set(cells().map((cell) => cell.style.transform)).size).toBe(3);
    const html = container.innerHTML;
    rerender(<GridLoader pattern="shuffle" columns={5} />);
    expect(container.innerHTML).toBe(html);
  });

  it("brings columns outside 2 to 5 back into it", () => {
    const { rerender } = render(<GridLoader />);
    for (const [columns, drawn] of [
      [40, 25],
      [0, 9],
      [1, 4],
      [Number.NaN, 9],
    ] as const) {
      rerender(<GridLoader columns={columns as GridLoaderProps["columns"]} />);
      expect(cells(), String(columns)).toHaveLength(drawn);
    }
  });

  it("passes props, classes and a ref to the root", () => {
    const ref = createRef<HTMLElement>();
    render(<GridLoader ref={ref} id="grid" className="text-primary" shape="dot" decorative />);
    expect(ref.current).toBe(root());
    expect(root()).toHaveAttribute("id", "grid");
    expect(root()).toHaveClass("text-primary", "h-6", "aspect-square");
    expect(cells()[0]).toHaveClass("rounded-full");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("renders on a server with its keyframes", () => {
    const css = /<style[^>]*>([^<]*)</.exec(renderToString(<GridLoader />))?.[1] ?? "";
    expect(css).toContain("@keyframes glowyx-grid-loader-light");
    expect(css).not.toMatch(/[&"']/);
  });

  it("has no axe violations", async () => {
    render(<GridLoader pattern="snake" />);
    await expectNoA11yViolations(document.body);
  });
});

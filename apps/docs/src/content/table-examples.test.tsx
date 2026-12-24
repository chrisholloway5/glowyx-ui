// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, describe, expect, it } from "vitest";
import TableBasic from "../examples/table-basic";
import TableSelectable from "../examples/table-selectable";
import TableSortable from "../examples/table-sortable";

afterEach(cleanup);

describe("the Table examples", () => {
  // Someone who moves down a column with a screen reader hears whose order each cell is in.
  it.each<[string, ComponentType]>([
    ["basic", TableBasic],
    ["sortable", TableSortable],
    ["selectable", TableSelectable],
  ])("name each order's row by its number: %s", (_, Example) => {
    render(<Example />);
    const headers = within(screen.getByRole("table")).getAllByRole("rowheader");
    expect(headers.map((header) => header.textContent)).toEqual([
      "#1042",
      "#1041",
      "#1040",
      "#1039",
    ]);
  });
});

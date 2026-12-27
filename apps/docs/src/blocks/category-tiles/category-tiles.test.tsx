// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { CategoryTiles } from "./category-tiles";
import * as data from "./category-tiles-data";

afterEach(cleanup);

testSectionContract(CategoryTiles, {
  looks: [{ look: "row" }, { look: "list" }],
  optional: { more: null },
  data,
  // The words of a picture are said by the name beside it, and the arrows belong to the row.
  later: [
    ...textsIn(data.categories.map(({ picture }) => picture)),
    data.labels.previous,
    data.labels.next,
  ],
});

it.each(["grid", "row", "list"] as const)("links each department once, as %s", (look) => {
  render(<CategoryTiles look={look} more={null} />);
  const links = screen.getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual(
    data.categories.map(({ href }) => href),
  );
  expect(links[0]?.textContent).toContain(data.categories[0]?.name);
});

it("says how much is in a department only where it is told, and nought is a number", () => {
  render(
    <CategoryTiles
      more={null}
      categories={[
        { name: "Lamps", href: "/lamps", count: 0 },
        { name: "Chairs", href: "/chairs" },
      ]}
    />,
  );
  expect(screen.getByRole("link", { name: "Lamps 0 things" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Chairs" })).toBeTruthy();
});

it("draws nothing at all without departments", () => {
  expect(render(<CategoryTiles categories={[]} />).container.innerHTML).toBe("");
});

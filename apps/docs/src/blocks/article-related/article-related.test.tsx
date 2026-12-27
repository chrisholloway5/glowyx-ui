// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ArticleRelated } from "./article-related";
import * as data from "./article-related-data";

testSectionContract(ArticleRelated, {
  looks: [{ look: "one" }, { look: "text" }],
  optional: { picks: [], exclude: ["a-boat-in-the-kitchen"] },
  data,
  // Pieces to choose from that weren't chosen.
  later: data.pieces
    .slice(1)
    .flatMap(({ title, summary }) => [title, summary])
    .concat("Workshop", "People", "Marta Ellingrud"),
});

afterEach(cleanup);
const { article, pieces } = data;
const titles = () =>
  screen.queryAllByRole("heading", { level: 3 }).map((title) => title.textContent);
const titleOf = (id: string) => pieces.find((piece) => piece.id === id)?.title;

describe("ArticleRelated", () => {
  it("puts those chosen by hand first, and says why each is there", () => {
    const { container } = render(<ArticleRelated />);
    expect(titles()).toEqual([
      "Back in the water",
      "The last chandler on Weir Street",
      "A boat in the kitchen",
    ]);
    const reasons = [...container.querySelectorAll("p.order-first")].map((el) => el.textContent);
    expect(reasons).toEqual([
      "Part 5 of The boat in the barn",
      "Our editor's choice",
      "Also in Boats",
    ]);
  });

  it("never offers the piece itself, nor one that stands on the page already", () => {
    const own = { ...pieces[0], id: article.id, title: "Two new planks" } as data.NextPiece;
    render(
      <ArticleRelated
        pieces={[own, ...pieces]}
        picks={[article.id, "back-in-the-water"]}
        exclude={["back-in-the-water"]}
        count={9}
      />,
    );
    expect(titles()).not.toContain("Two new planks");
    expect(titles()).not.toContain("Back in the water");
  });

  it("goes on with a series, and offers its earlier parts last", () => {
    render(<ArticleRelated picks={[]} count={9} />);
    expect(titles()[0]).toBe("Back in the water");
    expect(titles().at(-1)).toBe(titleOf("drying-a-hull"));
    // It shares neither subject nor series.
    expect(titles()).not.toContain(titleOf("the-last-chandler"));
  });

  it("shows fewer rather than others that don't fit", () => {
    render(
      <ArticleRelated pieces={pieces.filter(({ id }) => /kitchen|chandler/.test(id))} picks={[]} />,
    );
    expect(titles()).toEqual(["A boat in the kitchen"]);
  });

  it("leads to the subject when nothing fits, and is gone without one", () => {
    const { container, rerender } = render(<ArticleRelated pieces={[]} />);
    expect(screen.getByRole("link", { name: "All of Boats" }).getAttribute("href")).toBe(
      "#topic-boats",
    );
    expect(titles()).toEqual([]);
    rerender(<ArticleRelated pieces={[]} article={{ ...article, topics: [] }} />);
    expect(container.innerHTML).toBe("");
  });
});

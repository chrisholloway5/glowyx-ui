// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ArticleHeader } from "./article-header";
import * as data from "./article-header-data";

afterEach(cleanup);

testSectionContract(ArticleHeader, {
  level: 1,
  looks: [{ look: "centered" }, { look: "split" }, { look: "cover" }],
  optional: { back: null, picture: null, caption: null, credit: null, portraits: null },
  data,
});

const byline = () => document.querySelector("[data-slot=article-byline]")?.textContent ?? "";
const show = (more: Partial<typeof data.article>) => {
  cleanup();
  render(<ArticleHeader article={{ ...data.article, ...more }} />);
};

it("says who wrote it, on which day, when it changed, and how long it takes", () => {
  show({});
  for (const fact of ["Ines Haddad", "Mar 3, 2026", "Updated Apr 9, 2026", "9 min read"])
    expect(byline()).toContain(fact);
});

it("keeps quiet about a change on the next day, and about minutes that nobody knows", () => {
  show({ updated: "2026-03-04", words: undefined });
  expect(byline()).not.toContain("Updated");
  expect(byline()).not.toContain("min read");
});

it("names three authors, and of five two", () => {
  const authors = ["Ines", "Marta", "Tomas", "Lena", "Joao"].map((name) => ({ id: name, name }));
  show({ authors: authors.slice(0, 3) });
  expect(byline()).toContain("Ines, Marta, and Tomas");
  show({ authors });
  expect(byline()).toContain("Ines, Marta, and 3 others");
});

it("writes a long title smaller, and one in a wide script as if it were long", () => {
  const sizes = ["The barn", "One ".repeat(16), "One ".repeat(24), "会".repeat(30)].map((title) => {
    show({ title });
    return screen.getByRole("heading", { level: 1 }).className.match(/(?:^|\s)(text-\dxl)/)?.[1];
  });
  expect(new Set(sizes.slice(0, 3)).size).toBe(3);
  expect(sizes[3]).toBe(sizes[1]);
});

it("has one heading, and no words on a picture that isn't there", () => {
  render(<ArticleHeader look="cover" picture={null} caption={null} credit={null} />);
  expect(screen.getAllByRole("heading")).toHaveLength(1);
  expect(document.querySelector("figure")).toBeNull();
  expect(document.querySelector("[class*=linear-gradient]")).toBeNull();
});

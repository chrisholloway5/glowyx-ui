// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { BlogAuthor } from "./blog-author";
import * as data from "./blog-author-data";

const { labels, person, pieces } = data;
const { desk: _desk, feed: _feed, links: _links, picture: _picture, bio: _bio, ...bare } = person;

testSectionContract(BlogAuthor, {
  level: 1,
  optional: { person: bare },
  data,
  later: [labels.none, labels.more, labels.less],
});

afterEach(() => {
  // What was chosen last is still on its way into the address.
  fireEvent.click(document.body);
  cleanup();
  window.history.replaceState(null, "", "/");
});
const titles = () =>
  within(document.body)
    .getAllByRole("listitem")
    .filter((item) => item.querySelector("time"))
    .map((item) => item.querySelector("a")?.textContent);

describe("BlogAuthor", () => {
  it("counts what is in the list", () => {
    const { rerender } = render(<BlogAuthor />);
    expect(titles()).toHaveLength(pieces.length);
    expect(screen.getByText(`${pieces.length} pieces since 2021`)).toBeTruthy();
    rerender(<BlogAuthor pieces={pieces.slice(0, 1)} />);
    expect(screen.getByText("1 piece, from 2026")).toBeTruthy();
    // One subject is no choice.
    expect(screen.queryByRole("radiogroup")).toBeNull();
    rerender(<BlogAuthor pieces={[]} />);
    expect(screen.getByText(labels.none)).toBeTruthy();
  });

  // The place of its button would be kept free until the page has woken up, and then go.
  it("folds only a long text about the person", () => {
    const { container, rerender } = render(<BlogAuthor />);
    expect(container.querySelector("[data-slot=show-more]")).toBeNull();
    rerender(
      <BlogAuthor person={{ ...person, bio: "She repairs boats, and more. ".repeat(20) }} />,
    );
    expect(container.querySelector("[data-slot=show-more]")?.textContent).toContain("She repairs");
  });

  it("names the others who wrote a piece, and leads to them", () => {
    render(<BlogAuthor />);
    const [planks, oars] = screen.getAllByRole("link", { name: "with Marta Ellingrud" });
    expect(planks?.getAttribute("href")).toBe("#marta");
    expect(planks?.closest("li")?.textContent).toContain("Two new planks");
    expect(oars?.closest("li")?.textContent).toContain("No two pairs of oars are alike");
  });

  it("keeps the page of somebody who has left, without the ways to reach them", () => {
    render(<BlogAuthor person={{ ...person, until: "2024-06" }} />);
    expect(screen.getByText("Wrote here until June 2024")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Write to|Website|feed/ })).toBeNull();
    expect(screen.queryByText(labels.desk)).toBeNull();
    expect(titles()).toHaveLength(pieces.length);
  });

  it("shows one subject, and every piece as it was before", () => {
    render(<BlogAuthor />);
    const group = screen.getByRole("radiogroup", { name: labels.topics });
    expect(within(group).getAllByRole("radio")).toHaveLength(4);
    fireEvent.click(within(group).getByRole("radio", { name: /^People/ }));
    expect(titles()).toEqual([
      "The man who mends umbrellas for nothing",
      "Her father built the boats. She sells the wood",
    ]);
    // None of them is among the newest, so that heading is gone.
    expect(screen.queryByRole("heading", { name: labels.newest })).toBeNull();
    fireEvent.click(within(group).getByRole("radio", { name: /^Everything/ }));
    expect(titles()).toHaveLength(pieces.length);
  });
});

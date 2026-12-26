// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { BlogTopic } from "./blog-topic";
import * as data from "./blog-topic-data";

const { labels, pieces, picks, parts } = data;
const { home, pageHref, ...words } = data;

testSectionContract(BlogTopic, {
  level: 1,
  looks: [{ page: 2, pageSize: 2 }],
  optional: { description: null, trail: [], follow: null, picks: [], parts: [], near: [] },
  data: words,
  later: [
    labels.none,
    labels.only,
    labels.more,
    labels.less,
    labels.start,
    labels.pages,
    labels.previous,
    labels.next,
    labels.between,
  ],
});

afterEach(cleanup);
/** The titles of the pieces, in the order of the page. */
const titles = () =>
  screen
    .getAllByRole("listitem")
    .map((item) => item.querySelector("a")?.textContent)
    .filter((title) => pieces.some((piece) => piece.title === title));
const heads = () =>
  screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);

describe("BlogTopic", () => {
  it("shows every piece once, and counts them", () => {
    // One that is picked and stands in two parts as well.
    const twice = parts.map((part) => ({
      ...part,
      pieces: [...part.pieces, picks[0]?.id as string, "ice-on-the-slip"],
    }));
    render(<BlogTopic parts={twice} />);
    expect(titles()).toHaveLength(pieces.length);
    expect(new Set(titles()).size).toBe(pieces.length);
    expect(screen.getByText(`${pieces.length} pieces since 2016`)).toBeTruthy();
  });

  // The place of its button would be kept free until the page has woken up, and then go.
  it("folds a long introduction only", () => {
    const { container, rerender } = render(<BlogTopic />);
    expect(container.querySelector("[data-slot=show-more]")).toBeNull();
    rerender(<BlogTopic description={"All about boats, and more. ".repeat(20)} />);
    expect(container.querySelector("[data-slot=show-more]")?.textContent).toContain("All about");
  });

  it("keeps the order of whoever wrote the page, and sorts only the rest by date", () => {
    render(<BlogTopic />);
    expect(heads()).toEqual([
      labels.begin,
      ...parts.map(({ title }) => title),
      labels.rest,
      labels.near,
    ]);
    expect(titles().slice(0, 4)).toEqual([
      "How to tell a good boat from the quay",
      "Three knots worth an evening",
      "Caulking, or how to listen to a seam",
      "A boat that waited thirty years",
    ]);
    expect(titles().slice(-4)).toEqual([
      "A boat in the kitchen",
      "What the tide brings to a workshop",
      "A winter cover from a lorry's tarpaulin",
      "She has a name. Don't paint over it",
    ]);
  });

  it("makes one list of fewer than six", () => {
    render(<BlogTopic pieces={pieces.slice(0, 5)} near={[]} />);
    expect(heads()).toEqual([labels.only]);
    expect(titles()).toHaveLength(5);
  });

  it("goes on by date from the second page, without what stands on the first", () => {
    render(<BlogTopic page={2} pageSize={3} />);
    expect(screen.getByText("Page 2 of 2", { selector: "p" })).toBeTruthy();
    expect(heads()).toEqual([labels.only, labels.near]);
    expect(titles()).toEqual(["She has a name. Don't paint over it"]);
    expect(screen.getByRole("link", { name: labels.start }).getAttribute("href")).toBe(home);
    const nav = screen.getByRole("navigation", { name: labels.pages });
    expect(within(nav).getAllByRole("link")[0]?.getAttribute("href")).toBe(home);
  });

  it("stays among its pages, whatever number an address holds", () => {
    const first = render(<BlogTopic pageSize={3} />).container.textContent;
    for (const page of [0, -2, Number.NaN, 0.5]) {
      cleanup();
      expect(render(<BlogTopic page={page} pageSize={3} />).container.textContent).toBe(first);
    }
    cleanup();
    render(<BlogTopic page={99} pageSize={3} />);
    expect(screen.getByText("Page 2 of 2", { selector: "p" })).toBeTruthy();
    expect(titles()).toEqual(["She has a name. Don't paint over it"]);
  });

  it("leads to the other pages with addresses of your own", () => {
    render(<BlogTopic pageSize={3} pageHref="/topics/boats/{page}" />);
    const nav = screen.getByRole("navigation", { name: labels.pages });
    const hrefs = within(nav)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("/topics/boats/2");
    expect(pageHref).toContain("{page}");
  });

  it("says when a subject has nothing yet", () => {
    render(<BlogTopic pieces={[]} />);
    expect(screen.getByText(labels.none)).toBeTruthy();
  });
});

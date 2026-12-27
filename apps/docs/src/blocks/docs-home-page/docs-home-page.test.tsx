// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { installObserverMocks } from "../../../../../packages/ui/test/observers";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { DocsHomePage } from "./docs-home-page";
import * as data from "./docs-home-page-data";
import { foldPages, placesIn } from "./docs-home-page-places";

beforeEach(() => {
  installObserverMocks();
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

const { labels, tree } = data;
const older = tree.map((subject) => ({
  ...subject,
  pages: subject.pages
    .filter(({ href }) => !/write-together|from-2/.test(href))
    .map((page) => ({ ...page, href: page.href.replace("/docs/", "/docs/2/") })),
}));

testSectionContract(DocsHomePage, {
  landmark: "none",
  level: 1,
  looks: [
    { tree: older },
    { tree: tree.slice(0, 1), steps: [], help: [] },
    { top: { counted: null, pages: [] }, inMain: true },
  ],
  optional: {
    lead: null,
    results: null,
    questions: [],
    steps: [],
    top: { counted: null, pages: [] },
    choices: [],
    changes: [],
    help: [],
    tree: [],
  },
  data,
  addresses: ["main"],
  later: [labels.last, labels.opened],
});

describe("the places", () => {
  it("get their title and address from the list of pages", () => {
    expect(placesIn(tree, [{ page: "keys", at: "all" }, { page: "/install/" }])).toEqual([
      { page: "keys", at: "all", title: "Keyboard shortcuts", href: "/docs/keys#all" },
      { page: "/install/", title: "Install it", href: "/docs/install" },
    ]);
    // Not every address that ends in the same letters.
    expect(placesIn(tree, [{ page: "stall" }, { page: "docs" }])).toEqual([]);
  });

  it("hold for the version that is read: no link leaves it, and none leads nowhere", () => {
    const { container } = render(<DocsHomePage tree={older} help={[]} />);
    const links = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));
    expect(links.length).toBeGreaterThan(15);
    for (const href of links) expect(href).toMatch(/^\/docs\/2\//);
    expect(screen.queryByText("Write together")).toBeNull();
    // Three of the four steps are left, and the time is theirs.
    expect(screen.getByText(labels.startLead("13"))).toBeDefined();
  });
});

describe("the subjects", () => {
  it("show up to five pages, and four and a fold where there are more", () => {
    const pages = Array.from({ length: 7 }, (_, at) => ({ title: `${at}`, href: `/${at}` }));
    expect(foldPages(pages.slice(0, 5))).toMatchObject({ shown: { length: 5 }, more: [] });
    expect(foldPages(pages)).toMatchObject({ shown: { length: 4 }, more: { length: 3 } });
    render(<DocsHomePage tree={[{ title: "Many", pages }]} />);
    expect(screen.getByText(labels.more("3")).tagName).toBe("SUMMARY");
    // All of them are in the page for a search in it, and without scripts.
    expect(screen.getByText("6").getAttribute("href")).toBe("/6");
  });

  it("have no link in a link", () => {
    const { container } = render(<DocsHomePage />);
    expect(container.querySelector("a a")).toBeNull();
    expect(container.querySelector("h1 a, h2 a, h3 a")).toBeNull();
  });
});

describe("the way on", () => {
  const read = (last: string, seen: string[]) =>
    localStorage.setItem("docs-read", JSON.stringify({ value: { last, seen }, at: Date.now() }));

  it("says nothing to somebody who has read nothing, or a page that this version lacks", () => {
    const { unmount } = render(<DocsHomePage />);
    expect(screen.queryByText(labels.last, { exact: false })).toBeNull();
    unmount();
    read("/docs/write-together", ["/docs/write-together"]);
    render(<DocsHomePage tree={older} />);
    expect(screen.queryByText(labels.last, { exact: false })).toBeNull();
    expect(screen.queryByText(labels.opened)).toBeNull();
  });

  it("offers the last page of this version, whatever was read in another one since", () => {
    read("/docs/2/start", ["/docs/2/start", "/docs/comments", "/docs/keys"]);
    render(<DocsHomePage />);
    const line = screen.getByText(labels.last, { exact: false });
    expect(within(line).getByRole("link").getAttribute("href")).toBe("/docs/comments");
  });

  it("offers the page that was read last, and ticks the steps that were opened", () => {
    read("/docs/comments", ["/docs/start", "/docs/comments"]);
    render(<DocsHomePage />);
    const line = screen.getByText(labels.last, { exact: false });
    expect(within(line).getByRole("link", { name: "Comments and suggestions" })).toBeDefined();
    expect(screen.getAllByText(labels.opened)).toHaveLength(1);
  });
});

describe("the search", () => {
  it("is a form that goes to the results without a script", () => {
    render(<DocsHomePage results="/find" />);
    const field = screen.getByRole("searchbox", { name: labels.search }) as HTMLInputElement;
    expect(field.name).toBe("q");
    expect(field.form?.getAttribute("action")).toBe("/find");
    expect(field.form?.method).toBe("get");
  });

  it("keeps what the address of the results asks for already", () => {
    render(<DocsHomePage results="/find?in=docs" />);
    const { form } = screen.getByRole("searchbox", { name: labels.search }) as HTMLInputElement;
    expect(form?.getAttribute("action")).toBe("/find");
    expect(form && new FormData(form).get("in")).toBe("docs");
  });
});

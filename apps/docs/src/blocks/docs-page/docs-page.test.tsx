// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { installObserverMocks } from "../../../../../packages/ui/test/observers";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { DocsPage } from "./docs-page";
import * as data from "./docs-page-data";
import { pagesIn, placeInTree } from "./docs-page-places";
import { DocsPageText } from "./docs-page-text";

beforeEach(() => {
  installObserverMocks();
});
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
});

const { labels, tree } = data;
const many: data.DocsTreeGroup[] = ["One", "Two", "Three"].map((title) => ({
  title,
  pages: Array.from({ length: 20 }, (_, at) => ({
    title: `${title} ${at + 1}`,
    href: `/docs/${title.toLowerCase()}/${at + 1}`,
    ...(at === 4 && {
      pages: [{ title: `Under ${title}`, href: `/docs/${title.toLowerCase()}/5/under` }],
    }),
  })),
}));

testSectionContract(DocsPage, {
  landmark: "none",
  level: 1,
  looks: [
    { notice: { text: "This page is a draft.", link: { label: "Help with it", href: "/draft" } } },
    {
      tree: many.map(({ title, pages }) => ({ title, pages: pages.slice(5) })),
      path: "/docs/two/9",
    },
  ],
  optional: { tree: [], lead: null, headings: [], notice: null, handbook: null, foot: null },
  // The text is no data: it stands in a file of its own, and your own comes in its place.
  data: { ...data, children: <DocsPageText level={2} /> },
  addresses: ["main", ...data.headings.map(({ id }) => id)],
  later: [labels.tree, labels.unfold, labels.close, labels.notice],
});

describe("the place in the list", () => {
  it("gives the way to the page, and the pages before and after it", () => {
    expect(placeInTree(tree, "/docs/write-together/?from=mail#options")).toEqual({
      section: "Write",
      above: [],
      previous: { title: "How a document is stored", href: "/docs/storage", section: "Start" },
      next: { title: "Comments and suggestions", href: "/docs/comments" },
    });
    expect(placeInTree(many, "/docs/two/5/under").above).toEqual([
      { title: "Two 5", href: "/docs/two/5" },
    ]);
    expect(placeInTree(many, "/docs/two/6").previous?.title).toBe("Under Two");
    expect(placeInTree(tree, "/docs/start").previous).toBeNull();
    expect(placeInTree(tree, "/docs/nowhere")).toMatchObject({ previous: null, next: null });
    expect(pagesIn(many)).toHaveLength(63);
  });

  it("is told above the title, with the version", () => {
    render(<DocsPage tree={many} path="/docs/two/5/under" />);
    const trail = screen.getByRole("navigation", { name: labels.trail });
    expect(trail.textContent).toBe("Guide 3.2/Two/Two 5");
  });
});

describe("the list of pages", () => {
  const list = () => within(screen.getByRole("navigation", { name: "Guide" }));

  it("shows a short one whole, and marks the page people are on", () => {
    render(<DocsPage />);
    expect(list().getAllByRole("link")).toHaveLength(14);
    expect(list().queryByRole("button")).toBeNull();
    expect(list().getByRole("link", { current: "page" }).textContent).toBe("Write together");
  });

  it("folds a long one, with the way to the page open, from the server on", () => {
    const html = renderToString(<DocsPage tree={many} path="/docs/two/5/under" />);
    expect(html).toContain("/docs/three/20");
    render(<DocsPage tree={many} path="/docs/two/5/under" />);
    const state = (name: string) =>
      list().getByRole("button", { name }).getAttribute("aria-expanded");
    expect([state("One"), state("Two"), state("Three")]).toEqual(["false", "true", "false"]);
    expect(state(`${labels.unfold} Two 5`)).toBe("true");
  });

  it("keeps on the next page what was open on this one", () => {
    const { unmount } = render(<DocsPage tree={many} path="/docs/two/1" />);
    fireEvent.click(list().getByRole("button", { name: "Three" }));
    const link = list().getByRole("link", { name: "Three 2" });
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);
    unmount();
    render(<DocsPage tree={many} path="/docs/three/2" />);
    const isOpen = (name: string) =>
      list().getByRole("button", { name }).getAttribute("aria-expanded");
    expect([isOpen("One"), isOpen("Two"), isOpen("Three")]).toEqual(["false", "true", "true"]);
  });

  it("keeps it too where no link of the list was pressed, with a router and without", () => {
    const isOpen = (name: string) =>
      list().getByRole("button", { name }).getAttribute("aria-expanded");
    const { rerender, unmount } = render(<DocsPage tree={many} path="/docs/two/1" />);
    fireEvent.click(list().getByRole("button", { name: "Three" }));
    rerender(<DocsPage tree={many} path="/docs/two/2" />);
    expect([isOpen("One"), isOpen("Two"), isOpen("Three")]).toEqual(["false", "true", "true"]);
    unmount();
    render(<DocsPage tree={many} path="/docs/one/1" />);
    expect([isOpen("One"), isOpen("Two"), isOpen("Three")]).toEqual(["true", "true", "true"]);
  });

  it("keeps a group folded that people have folded, also in a short list", () => {
    const short = many.map(({ title, pages }) => ({ title, pages: pages.slice(3, 6) }));
    const under = () => list().getByRole("button", { name: `${labels.unfold} One 5` });
    const { unmount } = render(<DocsPage tree={short} path="/docs/two/4" />);
    expect(under().getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(under());
    unmount();
    render(<DocsPage tree={short} path="/docs/two/6" />);
    expect(under().getAttribute("aria-expanded")).toBe("false");
  });

  it("takes the link that jumps over the list for no page of it", () => {
    const { unmount } = render(<DocsPage tree={many} path="/docs/two/1" />);
    const jump = screen.getByRole("link", { name: labels.skipTree });
    fireEvent.click(jump);
    unmount();
    expect(JSON.stringify(Object.values(sessionStorage))).not.toContain("top");
  });
});

describe("the text", () => {
  it("has each heading of the list, with its words", () => {
    const { container } = render(<DocsPage />);
    const inText = [...container.querySelectorAll("main :is(h2,h3)")].map(
      ({ id, textContent, tagName }) => ({ id, label: textContent, level: Number(tagName[1]) }),
    );
    expect(inText).toEqual(data.headings.map((heading) => ({ level: 2, ...heading })));
  });

  it("is your own, whose headings are found where nobody lists them", async () => {
    render(
      <DocsPage title="Links that stay">
        <h2>Move a page</h2>
        <p>The old address leads to the new one.</p>
        <h2>Take a page away</h2>
      </DocsPage>,
    );
    const contents = await screen.findByRole("navigation", { name: labels.contents });
    expect(within(contents).getAllByRole("link")).toHaveLength(2);
    expect(screen.queryByText("Turn it on")).toBeNull();
  });

  it("reads the name of an option with what it does", () => {
    render(<DocsPage />);
    const table = screen.getByRole("table", { name: "The options of together()" });
    const names = within(table).getAllByRole("rowheader");
    expect(names[0]?.textContent).toBe("serverstringRequired");
    expect(within(table).getAllByRole("columnheader")).toHaveLength(2);
  });

  it("sends all tabs from the server", () => {
    const html = renderToString(<DocsPage />);
    for (const command of ["npm install", "pnpm add", "yarn add"]) {
      expect(html.replace(/<[^>]+>/g, "")).toContain(`${command} @quillfen/together`);
    }
  });
});

it("is no second main in a layout that has one", () => {
  render(
    <main>
      <DocsPage inMain />
    </main>,
  );
  expect(screen.getAllByRole("main")).toHaveLength(1);
});

it("notes that it was opened only where it is asked to, as the list writes its address", async () => {
  const noted = () => JSON.parse(localStorage.getItem("docs-read") ?? "null")?.value;
  const { unmount } = render(<DocsPage path="/docs/keys" />);
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(noted()).toBeUndefined();
  unmount();
  const { rerender } = render(<DocsPage remember path="/docs/install/?from=mail" />);
  await waitFor(() => expect(noted()?.last).toBe("/docs/install"));
  rerender(<DocsPage remember path="/docs/keys" />);
  rerender(<DocsPage remember path="/docs/install" />);
  await waitFor(() => expect(noted()?.seen).toEqual(["/docs/install", "/docs/keys"]));
  // A page that the list lacks isn't one to come back to.
  rerender(<DocsPage remember path="/docs/nowhere" />);
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(noted()?.last).toBe("/docs/install");
});

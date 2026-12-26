// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ArticlePage } from "./article-page";
import * as sample from "./article-page-data";
import * as words from "./article-page-words";

const data = { ...words, ...sample };
const { labels, article, parts } = data;
const { id } = article;
const short = {
  opening: "In the beginning.",
  parts: [
    { title: "One", content: "First." },
    { title: "Two", content: "Then." },
  ],
  corrections: [],
};

// A device that can share: where it can't, its button goes when the script arrives.
beforeAll(() => {
  Object.defineProperty(navigator, "share", { value: async () => {}, configurable: true });
});

testSectionContract(ArticlePage, {
  level: 1,
  looks: [short],
  optional: {
    seriesHref: null,
    picture: null,
    caption: null,
    credit: null,
    portraits: null,
    opening: null,
    parts: [],
    corrections: [],
    previous: null,
    next: null,
  },
  data,
  addresses: [
    id,
    `${id}-text`,
    `${id}-corrections`,
    "how-to-tell-that-a-plank-has-gone",
    "why-larch",
    "a-steam-box-made-of-drainpipe",
    "the-first-plank",
    "what-went-wrong",
    "the-second-plank",
    "what-went-wrong-2",
    "what-it-came-to",
    "one",
    "two",
  ],
  later: [labels.copied, labels.notCopied, labels.allNotes],
});

afterEach(cleanup);
const contents = () => screen.queryByRole("navigation", { name: labels.contents });

describe("ArticlePage", () => {
  it("leads from the contents to every heading, and gives two of one name two addresses", () => {
    render(<ArticlePage />);
    const links = within(contents() as HTMLElement).getAllByRole("link");
    const places = links.map((link) => link.getAttribute("href")?.slice(1) as string);
    expect(places).toHaveLength(parts.length);
    expect(new Set(places).size).toBe(parts.length);
    for (const [at, place] of places.entries()) {
      const heading = document.getElementById(place);
      expect(heading?.tagName).toBe(parts[at]?.sub ? "H3" : "H2");
      expect(heading?.textContent).toBe(parts[at]?.title);
    }
    expect(places).toContain("what-went-wrong-2");
  });

  it("has no contents for fewer than three headings", () => {
    render(<ArticlePage {...short} />);
    expect(contents()).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "One" })).toBeTruthy();
  });

  it("leaves out no level, wherever it begins", () => {
    render(<ArticlePage headingLevel={2} />);
    const levels = screen.getAllByRole("heading").map(({ tagName }) => Number(tagName[1]));
    expect(levels[0]).toBe(2);
    for (const [at, level] of levels.entries())
      expect(level - (levels[at - 1] ?? 2), `${at}`).toBeLessThanOrEqual(1);
  });

  it("has a note for every mark, with the way back", () => {
    render(<ArticlePage />);
    const list = screen.getByRole("doc-endnotes", { name: labels.notes });
    const notes = within(list).getAllByRole("listitem");
    expect(notes).toHaveLength(3);
    for (const back of within(list).getAllByRole("doc-backlink")) {
      const mark = document.getElementById(back.getAttribute("href")?.slice(1) as string);
      expect(mark).toBeTruthy();
      expect(list.contains(mark)).toBe(false);
    }
  });

  it("leads from the title to what was put right, if anything was", () => {
    const { rerender } = render(<ArticlePage />);
    const link = screen.getByRole("link", { name: labels.corrected });
    const place = document.getElementById(link.getAttribute("href")?.slice(1) as string);
    expect(place?.textContent).toContain("28 May 2026");
    rerender(<ArticlePage corrections={[]} />);
    expect(screen.queryByRole("link", { name: labels.corrected })).toBeNull();
  });

  it("takes a text in one, with contents that you have already", () => {
    const headings = ["one", "two", "three"].map((word) => ({ id: word, label: `Part ${word}` }));
    render(
      <ArticlePage contents={headings}>
        <p>Whatever comes out of MDX.</p>
        {headings.map((heading) => (
          <h2 key={heading.id} id={heading.id}>
            {heading.label}
          </h2>
        ))}
      </ArticlePage>,
    );
    expect(screen.getByText("Whatever comes out of MDX.")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: parts[0]?.title })).toBeNull();
    expect(within(contents() as HTMLElement).getAllByRole("link")).toHaveLength(3);
  });

  it("brings nothing of the sample to an article of your own", () => {
    const own = {
      ...article,
      summary: "",
      id: "mine",
      title: "Mine",
      topics: [],
      authors: [],
      series: undefined,
    };
    const { container } = render(
      <ArticlePage article={own}>
        <p>My own words.</p>
      </ArticlePage>,
    );
    expect(screen.queryByText(labels.corrections)).toBeNull();
    expect(screen.queryByRole("navigation", { name: labels.series })).toBeNull();
    expect(container.querySelector("figure, [data-slot=avatar]")).toBeNull();
    cleanup();
    render(<ArticlePage article={own} />);
    expect(screen.queryByText(/larch/i)).toBeNull();
  });

  it("collects the contents of an article whose id is a number", async () => {
    render(
      <ArticlePage article={{ ...article, id: "2026.17" }}>
        <h2>One</h2>
        <h2>Two</h2>
        <h2>Three</h2>
      </ArticlePage>,
    );
    await waitFor(() =>
      expect(within(contents() as HTMLElement).getAllByRole("link")).toHaveLength(3),
    );
  });

  it("gives no part the address of another one that has its own", () => {
    const { container } = render(
      <ArticlePage
        parts={[
          { title: "Larch", content: "First." },
          { title: "Why it is larch", id: "larch", content: "Then." },
          { title: "Oak", content: "Last." },
        ]}
      />,
    );
    const ids = Array.from(container.querySelectorAll("h2[id]"), ({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("larch");
  });

  it("takes two corrections of one day", () => {
    const noise = vi.spyOn(console, "error").mockImplementation(() => {});
    const date = "2026-05-28" as const;
    render(
      <ArticlePage
        corrections={[
          { date, text: "One." },
          { date, text: "Two." },
        ]}
      />,
    );
    expect(screen.getByText("Two.")).toBeTruthy();
    expect(noise).not.toHaveBeenCalled();
    noise.mockRestore();
  });

  it("makes a paragraph of a text that is only words", () => {
    render(<ArticlePage {...short} />);
    expect(screen.getByText("In the beginning.").tagName).toBe("P");
    expect(screen.getByText("Then.").tagName).toBe("P");
  });

  it("leaves the line on top to a header that has one", () => {
    const { container, rerender } = render(<ArticlePage />);
    expect(container.querySelector("[data-slot=scroll-progress]")).toBeTruthy();
    rerender(<ArticlePage progress={false} />);
    expect(container.querySelector("[data-slot=scroll-progress]")).toBeNull();
  });
});

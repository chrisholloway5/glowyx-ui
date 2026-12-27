import { render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { Article } from "../../lib/article-data.js";
import {
  ArticleByline,
  ArticleCard,
  ArticleDate,
  ArticleMedia,
  ArticleSummary,
  ArticleTitle,
  ArticleTopics,
} from "./article-parts.js";
import { Section, SectionTitle } from "./section-parts.js";

// React says a thing once only, whichever test it is in, so all of them look.
const errors = vi.spyOn(console, "error");
afterEach(() => expect(errors).not.toHaveBeenCalled());

const person = (name: string, href?: string) => ({ id: name.toLowerCase(), name, href });

const article: Article = {
  id: "two-new-planks",
  href: "/planks",
  title: "Two new planks",
  summary: "Larch, a steam box, and four minutes.",
  topics: [
    { id: "boats", name: "Boats", href: "/boats" },
    { id: "wood", name: "Wood", href: "/wood" },
  ],
  authors: [person("Ines", "/ines"), person("Marta")],
  published: "2026-04-09T21:30:00Z",
  words: 1840,
};

const slots = (container: Element, slot: string) =>
  Array.from(container.querySelectorAll(`[data-slot=${slot}]`));

describe("ArticleCard", () => {
  it("has one link to the article, and one each to its topic and to an author with a page", async () => {
    const { container } = render(<ArticleCard article={article} />);
    const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(links).toEqual(["/planks", "/boats", "/ines"]);
    expect(screen.getByRole("link", { name: "Two new planks" }).dataset.slot).toBe("link-overlay");
    await expectNoA11yViolations(container);
  });

  it("puts the heading first, though the picture is seen first", () => {
    render(<ArticleCard article={article} />);
    const card = screen.getByRole("article");
    const [title, media] = [slots(card, "article-title")[0], slots(card, "article-media")[0]];
    if (!title || !media) throw new Error("A part is missing");
    expect(title.compareDocumentPosition(media)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(card.textContent?.startsWith("Two new planks")).toBe(true);
  });

  it("takes its heading's level from the section, or from headingLevel", () => {
    const { rerender } = render(
      <Section headingLevel={3}>
        <SectionTitle>News</SectionTitle>
        <ArticleCard article={article} />
      </Section>,
    );
    expect(screen.getByRole("heading", { name: "Two new planks", level: 4 })).toBeTruthy();
    rerender(<ArticleCard article={article} headingLevel={2} />);
    expect(screen.getByRole("heading", { name: "Two new planks", level: 2 })).toBeTruthy();
    rerender(<ArticleCard article={article} />);
    expect(screen.getByRole("heading", { name: "Two new planks", level: 3 })).toBeTruthy();
  });

  it("shows what is asked for, and nothing for what the article hasn't got", () => {
    const { container, rerender } = render(
      <ArticleCard article={article} show={["date", "time"]} layout="text" />,
    );
    expect(slots(container, "article-topics")).toHaveLength(0);
    expect(slots(container, "article-summary")).toHaveLength(0);
    expect(slots(container, "article-media")).toHaveLength(0);
    expect(screen.getByText("8 min read")).toBeTruthy();
    rerender(
      <ArticleCard
        article={{ ...article, summary: "", topics: [], authors: [], words: undefined }}
        show={["topic", "summary", "authors", "date", "time"]}
      />,
    );
    expect(slots(container, "article-topics")).toHaveLength(0);
    expect(slots(container, "article-summary")).toHaveLength(0);
    expect(slots(container, "article-authors")).toHaveLength(0);
    expect(slots(container, "article-meta")[0]?.children).toHaveLength(1);
  });

  it("draws the article's picture, one of its own without any, or what it is given", () => {
    const { container, rerender } = render(
      <ArticleCard article={{ ...article, picture: "/planks.jpg", pictureAlt: "Steam" }} />,
    );
    const image = screen.getByRole("img", { name: "Steam" });
    expect(image.getAttribute("src")).toBe("/planks.jpg");
    expect(image.getAttribute("loading")).toBe("lazy");
    rerender(<ArticleCard article={article} />);
    expect(slots(container, "article-media")[0]?.querySelector("svg")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
    rerender(
      <ArticleCard
        article={article}
        media={
          <ArticleMedia>
            <img src="/own.jpg" alt="Own" />
          </ArticleMedia>
        }
      />,
    );
    expect(screen.getByRole("img", { name: "Own" })).toBeTruthy();
  });

  it("loads a picture at once with priority", () => {
    render(
      <ArticleMedia article={{ ...article, picture: "/a.jpg", pictureAlt: "First" }} priority />,
    );
    const picture = screen.getByRole("img");
    expect(picture.getAttribute("loading")).toBe("eager");
    expect(picture.getAttribute("fetchpriority")).toBe("high");
  });

  it("says in a word that it is a film or a sound", () => {
    const { rerender } = render(<ArticleCard article={{ ...article, kind: "film" }} />);
    expect(screen.getByText("Film")).toBeTruthy();
    rerender(
      <ArticleCard article={{ ...article, kind: "sound" }} labels={{ sound: "Zum Hören" }} />,
    );
    expect(screen.getByText("Zum Hören")).toBeTruthy();
  });

  it("is a plain article without its cover", () => {
    const ref = createRef<HTMLElement>();
    render(<ArticleCard ref={ref} article={article} cover={false} className="p-4" />);
    expect(ref.current?.tagName).toBe("ARTICLE");
    expect(ref.current?.dataset.slot).toBe("article-card");
    expect(ref.current?.hasAttribute("data-link-area")).toBe(false);
    expect(ref.current?.className).toContain("p-4");
  });

  it("takes parts of its own in place of the text", () => {
    const { container } = render(
      <ArticleCard article={article}>
        <ArticleTitle lines={2} />
        <ArticleSummary lines={2} />
        <ArticleTopics />
        <ArticleByline minutes={6} />
      </ArticleCard>,
    );
    expect(slots(container, "article-title")[0]?.className).toContain("line-clamp-2");
    expect(slots(container, "article-summary")[0]?.className).toContain("line-clamp-2");
    const list = screen.getByRole("list", { name: "Topics" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(slots(container, "article-byline")[0]?.textContent).toBe(
      "Ines and MartaApr 9, 20266 min read",
    );
  });
});

describe("ArticleByline", () => {
  const names = (count: number) =>
    ["Ines", "Marta", "Tomas", "Amara", "Jonas"].slice(0, count).map((name) => person(name));
  const said = (container: Element) => slots(container, "article-authors")[0]?.textContent;

  it("names up to three authors, and two and the number of the others from four on", () => {
    const { container, rerender } = render(<ArticleByline authors={names(3)} locale="en-GB" />);
    expect(said(container)).toBe("Ines, Marta and Tomas");
    rerender(<ArticleByline authors={names(4)} locale="en-GB" />);
    expect(said(container)).toBe("Ines, Marta and 2 others");
    rerender(
      <ArticleByline
        authors={names(5)}
        locale="de"
        labels={{ others: (count) => `${count} weitere` }}
      />,
    );
    expect(said(container)).toBe("Ines, Marta und 3 weitere");
  });

  it("writes a change only when it is more than a day later", () => {
    const { container, rerender } = render(
      <ArticleByline published="2026-03-01" updated="2026-03-02" />,
    );
    expect(container.textContent).toBe("Mar 1, 2026");
    rerender(<ArticleByline published="2026-03-01" updated="2026-03-03" />);
    expect(container.textContent).toBe("Mar 1, 2026Updated Mar 3, 2026");
    rerender(<ArticleByline published="2026-03-01" updated="2026-02-01" />);
    expect(container.textContent).toBe("Mar 1, 2026");
  });

  it("has a portrait for each of the first three, hidden beside their names", async () => {
    const { container } = render(
      <ArticleByline size="md" authors={names(5)} published="2026-03-01" />,
    );
    const group = slots(container, "avatar-group")[0];
    expect(group?.getAttribute("aria-hidden")).toBe("true");
    expect(group?.children).toHaveLength(3);
    await expectNoA11yViolations(container);
  });
});

describe("ArticleDate", () => {
  it("is on the site's calendar, whatever the reader's zone is", () => {
    const { container, rerender } = render(<ArticleDate value="2026-04-09T21:30:00Z" />);
    const time = () => container.querySelector("time");
    expect(time()?.dateTime).toBe("2026-04-09");
    rerender(<ArticleDate value="2026-04-09T21:30:00Z" timeZone="Asia/Tokyo" locale="en-GB" />);
    expect(time()?.dateTime).toBe("2026-04-10");
    expect(time()?.textContent).toBe("10 Apr 2026");
  });

  it("draws nothing without a value, and words when they are asked for", () => {
    const { container, rerender } = render(<ArticleDate />);
    expect(container.innerHTML).toBe("");
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    rerender(<ArticleDate value={yesterday} relative />);
    expect(container.textContent).toBe("yesterday");
  });
});

it("is the same from a server as in the browser", () => {
  const page = (
    <>
      <ArticleCard article={article} />
      <ArticleCard article={article} layout="start" size="lg" />
      <ArticleByline
        size="md"
        authors={article.authors}
        published={article.published}
        updated="2026-05-01"
      />
    </>
  );
  const errors: unknown[] = [];
  const container = document.createElement("div");
  container.innerHTML = renderToString(page);
  render(page, {
    container,
    hydrate: true,
    onRecoverableError: (error: unknown) => errors.push(error),
  });
  expect(errors).toEqual([]);
});

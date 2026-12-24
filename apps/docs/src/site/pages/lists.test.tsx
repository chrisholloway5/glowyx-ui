// @vitest-environment jsdom
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { hasWords } from "../../content/category-words.ts";
import { categories, hasPage, isDrawn, itemHref } from "../../content/kinds.ts";
import { allPages } from "../../content/pages.ts";
import { items } from "../../lists/items.ts";
import { AllComponents } from "./all-components";
import { CategoryPage } from "./category-page";

/** next/link keeps the slash at the end of an address, as next.config.ts asks for. */
vi.hoisted(() => {
  process.env.__NEXT_TRAILING_SLASH = "true";
});

vi.mock("next/navigation", () => ({ usePathname: () => "/docs/components/" }));

const drawn = items.filter(isDrawn);
const hooks = items.filter((item) => hasPage(item) && item.kind === "hook");
const read = (html: string) => new DOMParser().parseFromString(html, "text/html");
const hrefs = (page: Document, links = "main a, a") =>
  new Set([...page.querySelectorAll(links)].map((a) => a.getAttribute("href")));

describe("the page of all components", () => {
  const html = renderToString(<AllComponents />);
  const page = read(html);

  it("leads to every piece, and to every category by its old address", () => {
    const links = hrefs(page);
    for (const item of drawn) expect(links, item.id).toContain(itemHref(item));
    for (const { category } of drawn) {
      expect(page.getElementById(category)?.tagName, category).toBe("H2");
      expect(links).toContain(`/docs/categories/${category}/`);
    }
  });

  it("shows two rows of each category and no more", () => {
    for (const list of page.querySelectorAll(".piece-grid"))
      expect(list.querySelectorAll("li").length).toBeLessThanOrEqual(8);
  });
});

describe("the page of a category", () => {
  const ids = Object.keys(categories).filter(hasWords);
  for (const id of ids) {
    const pieces = id === "hooks" ? hooks : drawn.filter(({ category }) => category === id);
    if (pieces.length === 0) continue;
    it(`${id} has each of its pieces with its sentence, and none of another`, () => {
      const page = read(renderToString(<CategoryPage category={id} />));
      expect(page.querySelectorAll("h1")).toHaveLength(1);
      expect(page.querySelector("h1")?.textContent).toMatch(new RegExp(`^${pieces.length} React `));
      const tiles = [...page.querySelectorAll<HTMLElement>("[data-piece]")];
      expect(tiles.map(({ dataset }) => dataset.piece)).toEqual(pieces.map((item) => item.id));
      for (const [i, item] of pieces.entries()) {
        expect(tiles[i]?.querySelector("a")?.getAttribute("href")).toBe(itemHref(item));
        expect(tiles[i]?.textContent).toContain(item.description);
      }
    });
    it(`${id} is a page that search engines and the sitemap know`, () => {
      const path = id === "hooks" ? "/docs/hooks/" : `/docs/categories/${id}/`;
      const own = allPages(items).filter((page) => page.path === path);
      expect(own).toHaveLength(1);
      expect(own[0]?.soon).toBeFalsy();
    });
  }
});

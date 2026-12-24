import { describe, expect, it } from "vitest";
import { items } from "../lists/items.ts";
import { hasPage, itemHref } from "./kinds.ts";
import { allPages, type SitePage } from "./pages.ts";

const pages = allPages(items);
const twice = (of: (page: SitePage) => string) => {
  const seen = new Set<string>();
  return pages.map(of).filter((value) => seen.size === seen.add(value).size);
};

describe("the pages", () => {
  it("are each there once, with a slash at both ends", () => {
    expect(twice(({ path }) => path)).toEqual([]);
    expect(pages.filter(({ path }) => !/^\/(?:[\w-]+\/)*$/.test(path))).toEqual([]);
  });

  it("hold every piece with a page", () => {
    const paths = new Set<string>(pages.map(({ path }) => path));
    expect(items.filter(hasPage).filter((item) => !paths.has(itemHref(item)))).toEqual([]);
  });

  it("have titles that fit a search result and are nobody else's", () => {
    const long = pages.filter(({ searchTitle }) => `${searchTitle} | Glowyx UI`.length > 60);
    expect(long.map(({ searchTitle }) => searchTitle)).toEqual([]);
    expect(twice(({ searchTitle }) => searchTitle)).toEqual([]);
  });

  it("have descriptions of 70 to 155 characters, each its own", () => {
    const wrong = pages.filter(({ description: { length } }) => length < 70 || length > 155);
    expect(wrong.map(({ path, description }) => `${path} ${description.length}`)).toEqual([]);
    expect(twice(({ description }) => description)).toEqual([]);
  });

  it("have names to find them by", () => {
    expect(pages.filter(({ names }) => names.length === 0).map(({ path }) => path)).toEqual([]);
  });
});

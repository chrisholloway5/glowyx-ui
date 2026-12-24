import { describe, expect, it } from "vitest";
import {
  drawingFiles,
  drawingRows,
  searchFiles,
} from "../../../../../scripts/docs/assets/search.ts";
import { notHere } from "../../content/not-here";
import { allPages } from "../../content/pages.ts";
import { doors, examples } from "../../generated/search";
import { items } from "../../lists/items.ts";
import { entriesOf, sayCount } from "./entries";
import { missing, noteOn } from "./notes";
import { type HitGroup, type Library, rank } from "./rank";
import { folders } from "./rows";

const files = await searchFiles(items);
const file = (name: string) => JSON.parse(files.get(`search/${name}.json`) as string);
const library: Library = {
  rows: Object.fromEntries(folders.map((folder) => [folder, file(folder)])),
  texts: file("texts"),
  parts: file("parts"),
};
const group = (folder: HitGroup["folder"], hits: number, count: number): HitGroup => ({
  folder,
  hits: Array.from({ length: hits }, (_, n) => ({
    row: [`${folder}-${n}`, `Number ${n}`, "", "", ""] as const,
    folder,
    href: `/docs/${folder}/${n}/`,
    score: 100 - n,
  })),
  all: { count, query: "pri cing" },
});

describe("the start", () => {
  it("leads only to pages that are there, with something on them", () => {
    const pages = new Set(
      allPages(items).flatMap(({ path, soon }) => (soon ? [] : [path as string])),
    );
    expect(doors.length).toBeGreaterThan(5);
    for (const { title, href, count, icon } of doors) {
      expect(pages, title).toContain(href.replace(/[?#].*/, ""));
      expect(count, title).toBeGreaterThan(0);
      expect(icon.join(""), title).not.toBe("");
    }
  });

  it("offers words that find something", () => {
    expect(examples).toContain("modal");
    for (const words of examples) expect(rank(library, words), words).not.toEqual([]);
  });
});

describe("the rows", () => {
  it("are five of a kind and the way to the others, which starts with the same words", () => {
    const [blocks, pages] = entriesOf([group("blocks", 9, 34), group("pages", 7, 7)]);
    expect(blocks?.items).toHaveLength(6);
    expect(blocks?.items.at(-1)).toMatchObject({
      label: "All 34 templates for “pri cing”",
      href: "/docs/blocks/?q=pri%20cing",
    });
    // The other pages have no gallery.
    expect(pages?.items).toHaveLength(5);
  });

  it("are counted by their kind, or as results", () => {
    expect(sayCount([])).toBe("No results");
    expect(sayCount([group("blocks", 9, 34)])).toBe("5 of 34 templates");
    expect(sayCount([group("icons", 1, 1)])).toBe("1 icon");
    expect(sayCount([group("blocks", 9, 34), group("icons", 2, 1200)])).toBe("7 of 1,234 results");
  });
});

it("every drawing is in the file of its row's tag", () => {
  const drawn = drawingFiles();
  const ofTag = new Map<string, Record<string, readonly string[]>>();
  for (const [id, , , tag] of drawingRows()) {
    if (!ofTag.has(tag)) {
      ofTag.set(tag, JSON.parse(drawn.get(`search/drawings/${tag.toLowerCase()}.json`) ?? "{}"));
    }
    expect(ofTag.get(tag)?.[id]?.join(""), id).toBeTruthy();
  }
});

describe("the notes", () => {
  it("lead to a component by its title", () => {
    const titles = new Map(items.map(({ id, title }) => [id, title]));
    for (const { to, title } of notHere) expect(titles.get(to), to).toBe(title);
  });

  it("speak of what we lack until a piece goes by that name", () => {
    const none = rank({ rows: {} }, "calendar");
    expect(missing(none, "Calendar")?.title).toBe("Input");
    expect(missing(none, "button")).toBeUndefined();
    const some = rank(
      { rows: { components: [["calendar", "Calendar", "date picker", "", ""]] } },
      "date picker",
    );
    expect(missing(some, "date picker")).toBeUndefined();
  });

  it("say which words a page doesn't have", () => {
    const note = (query: string) => noteOn(library, rank(library, query), query);
    expect(note("button onclick")).toMatchObject({
      text: "“onclick” isn’t in Button’s own props. The page says what else it takes.",
      href: "/docs/components/button/#props",
    });
    for (const query of ["button", "alert dialog", "slider max", "dialog props", "xyzzy plugh"]) {
      expect(note(query), query).toBeUndefined();
    }
  });
});

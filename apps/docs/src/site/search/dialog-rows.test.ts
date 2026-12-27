import { describe, expect, it } from "vitest";
import { drawingRows, searchFiles } from "../../../../../scripts/docs/assets/search.ts";
import { iconFacts } from "../../../../../scripts/docs/icons.ts";
import { iconCategory } from "../../content/icon-word.ts";
import { notHere } from "../../content/not-here";
import { allPages } from "../../content/pages.ts";
import { doors, examples } from "../../generated/search";
import { items } from "../../lists/items.ts";
import { entriesOf, sayCount } from "./entries";
import { normalise } from "./fit";
import { missing, noteOn } from "./notes";
import { type HitGroup, type Library, rank } from "./rank";
import { folders } from "./rows";

const files = await searchFiles(items);
const file = (name: string) => JSON.parse(files.get(`search/${name}.json`) as string);
const library: Library = {
  rows: Object.fromEntries(
    folders.map((folder) => [folder, folder === "icons" ? drawingRows() : file(folder)]),
  ),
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
      label: "All 34 sections for “pri cing”",
      href: "/docs/blocks/?q=pri%20cing",
    });
    // The other pages have no gallery.
    expect(pages?.items).toHaveLength(5);
  });

  it("are counted by their kind, or as results", () => {
    expect(sayCount([])).toBe("No results");
    expect(sayCount([group("blocks", 9, 34)])).toBe("5 of 34 sections");
    expect(sayCount([group("icons", 1, 1)])).toBe("1 icon");
    expect(sayCount([group("blocks", 9, 34), group("icons", 2, 1200)])).toBe("7 of 1,234 results");
  });
});

it("every drawing's row says in which files its shapes are", () => {
  const categories = new Map(iconFacts().map(({ id, category }) => [id, category]));
  const rows = drawingRows();
  expect(rows).toHaveLength(categories.size);
  for (const [id, , , tag] of rows) expect(iconCategory(tag), id).toBe(categories.get(id));
});

describe("the notes", () => {
  it("lead to a page by its title, or to another site", () => {
    const titles = new Map(allPages(items).map(({ path, title }) => [path as string, title]));
    for (const { href, title } of notHere) {
      if (href.startsWith("/")) expect(titles.get(href), href).toBe(title);
      else expect(href).toMatch(/^https:\/\//);
    }
  });

  it("speak of what we lack until a piece goes by that name", () => {
    const words = "markdown editor";
    expect(missing(rank({ rows: {} }, words), "Markdown editor")?.title).toBe("Rich Text Editor");
    expect(missing(rank({ rows: {} }, "button"), "button")).toBeUndefined();
    const row = ["editor", "Editor", words, "", ""] as const;
    expect(missing(rank({ rows: { components: [row] } }, words), words)).toBeUndefined();
    // A heading on another piece's page is no such piece.
    const heading = ["message-editor", "Message Editor", "", "", ""] as const;
    const parts = { "message-editor": ["", "", "", [["markdown", "Markdown editor"]]] } as const;
    const hits = rank({ rows: { components: [heading] }, parts }, words);
    expect(hits[0]?.hits[0]?.section).toBe("Markdown editor");
    expect(missing(hits, words)?.title).toBe("Rich Text Editor");
  });

  it("never say that we lack what is there", () => {
    const names = notHere.flatMap((note) => note.names);
    expect(names.filter((name) => normalise(name) !== name)).toEqual([]);
    // One of these has a piece of its own now: take the name out of the list, or the whole note.
    expect(names.filter((name) => !missing(rank(library, name), name))).toEqual([]);
  });

  it("lead to the search of the variables for the name of one", () => {
    const note = (query: string) => noteOn(library, rank(library, query), query);
    expect(note("--primary")?.href).toBe("/docs/variables/?q=--primary");
    expect(note(" var(--glowyx-button-height, 2rem)")?.href).toBe(
      "/docs/variables/?q=--glowyx-button-height",
    );
    for (const query of ["--", "primary", "a--b"]) expect(note(query), query).toBeUndefined();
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

import { describe, expect, it } from "vitest";
import { drawingRows, searchFiles } from "../../../../../scripts/docs/assets/search.ts";
import { items } from "../../lists/items.ts";
import { findPieces, type NameRow } from "../find-pieces";
import { leadsTo, queries } from "./queries";
import { type Hit, type Library, makeReady, rank } from "./rank";
import { folders } from "./rows";

const row = (id: string, title: string, ...words: string[]): NameRow => [
  id,
  title,
  words.join(", "),
  "",
  "",
];
const small: Library = {
  rows: {
    components: [
      row("alert-dialog", "Alert Dialog", "confirm"),
      row("dialog", "Dialog", "modal", "popup window"),
      row("slider", "Slider", "range"),
      row("spinner", "Spinner", "loading"),
      row("table", "Table"),
      row("tabs", "Tabs"),
    ],
    blocks: [row("pricing-plans", "Pricing: three plans", "plans"), row("sign-in", "Sign in")],
    icons: [row("dialog", "Dialog"), row("trash", "Trash", "delete"), row("bin", "Bin", "delete")],
    pages: [row("/docs/right-to-left/", "Right to left", "rtl")],
  },
  texts: { slider: "Chooses a number, or a range of dates.", dialog: "Asks for an answer first." },
  parts: {
    dialog: [
      "ipa",
      "Dialog:onOpenChange;DialogContent:showCloseButton",
      "DialogTrigger",
      [["payload", "What to pass as a payload"]],
    ],
    slider: ["ip", "Slider:max min step", "", []],
  },
};
const top = (library: Library, query: string): Hit | undefined => rank(library, query)[0]?.hits[0];
const title = (query: string) => top(small, query)?.row[1];

describe("rank", () => {
  it("puts the best fit first: the name, nearly the name, its start, a word in it", () => {
    expect(rank(small, "dialog")[0]?.hits.map((hit) => hit.row[1])).toEqual([
      "Dialog",
      "Alert Dialog",
    ]);
    expect(rank(small, "tab")[0]?.hits.map((hit) => hit.row[1])).toEqual(["Tabs", "Table"]);
    expect(title("modal")).toBe("Dialog");
    expect(top(small, "modal")?.via).toBe("modal");
  });

  it("puts a name as it was typed before an earlier one in the plural", () => {
    const bars: Library = {
      rows: {
        components: [
          row("bars-loader", "Bars Loader", "loading bars"),
          row("progress", "Progress", "percentage", "loading bar"),
        ],
      },
    };
    expect(top(bars, "loading bar")?.row[1]).toBe("Progress");
    expect(top(bars, "loading bars")?.row[1]).toBe("Bars Loader");
  });

  it("wants every word, and says nothing rather than something else", () => {
    expect(rank(small, "date xyzzy")).toEqual([]);
    expect(rank(small, "")).toEqual([]);
    expect(rank(small, " ?")).toEqual([]);
  });

  it("forgives one slip from five letters on, when nothing fits as it was typed", () => {
    expect(title("dailog")).toBe("Dialog");
    expect(title("dailo")).toBe("Dialog");
    expect(title("dail")).toBeUndefined();
  });

  it("leads to the prop, and says whose it is", () => {
    for (const query of ["slider max", "max slider", "max of a slider"]) {
      expect(top(small, query)).toMatchObject({
        href: "/docs/components/slider/#props",
        section: "Props",
        detail: "max on Slider",
      });
    }
    expect(top(small, "dialog close button")?.detail).toBe("showCloseButton on DialogContent");
    expect(top(small, "dialog on open change")?.detail).toBe("onOpenChange on Dialog");
    expect(top(small, "modal trigger")?.detail).toBe("DialogTrigger");
    expect(top(small, "payload")).toMatchObject({ href: "/docs/components/dialog/#payload" });
  });

  it("leads to a section that the page has, else to its top", () => {
    expect(top(small, "dialog props")?.href).toBe("/docs/components/dialog/#props");
    expect(top(small, "dialog keyboard")?.href).toBe("/docs/components/dialog/#accessibility");
    expect(top(small, "dialog motion")?.href).toBe("/docs/components/dialog/");
    expect(top(small, "install sign in")?.href).toBe("/docs/blocks/sign-in/#installation");
  });

  it("finds a page by its title and another of its names together", () => {
    expect(title("loading spinner")).toBe("Spinner");
  });

  it("reads the words of a description last, and only when nothing else fits", () => {
    expect(title("range dates")).toBe("Slider");
    expect(rank(small, "answer")[0]?.hits).toHaveLength(1);
  });

  it("puts the group with the best answer first, and a component before a drawing", () => {
    expect(rank(small, "dialog").map(({ folder }) => folder)).toEqual(["components", "icons"]);
    expect(rank(small, "delete").map(({ folder }) => folder)).toEqual(["icons"]);
  });

  it("puts a category before what fits as well, and a part of a list last until it is named in full", () => {
    const named: Library = {
      rows: {
        components: [row("text-highlight", "Text Highlight")],
        pages: [
          row("/docs/icons/text/", "Text icons"),
          row("/docs/categories/text-effects/", "Text effects"),
        ],
      },
    };
    const titles = (query: string) =>
      rank(named, query).flatMap(({ hits }) => hits.map((hit) => hit.row[1]));
    expect(titles("text")).toEqual(["Text effects", "Text icons", "Text Highlight"]);
    expect(titles("text icons")).toEqual(["Text icons"]);
  });

  it("understands which kind a word means, and gives the gallery the words that are left", () => {
    expect(top(small, "dialog icon")?.folder).toBe("icons");
    expect(rank(small, "delete icon")[0]).toMatchObject({ all: { count: 2, query: "delete" } });
    expect(top(small, "pricing page")?.row[0]).toBe("pricing-plans");
  });

  it("puts a full title first, where a word of it means a kind too", () => {
    const named: Library = {
      rows: { icons: [row("file", "File"), row("file-svg", "SVG file")] },
    };
    expect(rank(named, "svg file")[0]?.hits.map((hit) => hit.row[1])).toEqual(["SVG file", "File"]);
  });

  it("works before the later files are there", () => {
    const early = { rows: small.rows };
    expect(top(early, "modal")?.row[1]).toBe("Dialog");
    expect(top(early, "slider max")).toBeUndefined();
    expect(top({ rows: {} }, "modal")).toBeUndefined();
  });
});

const files = await searchFiles(items);
const file = (name: string) => JSON.parse(files.get(`search/${name}.json`) as string);
const library: Library = {
  rows: Object.fromEntries(
    folders.map((folder) => [folder, folder === "icons" ? drawingRows() : file(folder)]),
  ),
  texts: file("texts"),
  parts: file("parts"),
};
const nameOf = ({ folder, row: [id] }: Hit) => (folder === "icons" ? `icon:${id}` : id);
const there = new Set(
  folders.flatMap((folder) =>
    (library.rows[folder] ?? []).map(([id]) => (folder === "icons" ? `icon:${id}` : id)),
  ),
);

/** Whether its own name, or the first of the others, is what was typed. */
const isCalled = ({ row: [, title, words] }: Hit, typed: string) =>
  findPieces([["", title, words.split(", ")[0] ?? "", "", ""]], typed).length > 0 &&
  [title, words.split(", ")[0]].some(
    (name) =>
      name?.toLowerCase().replaceAll(/\W/g, "") === typed.toLowerCase().replaceAll(/\W/g, ""),
  );

describe("what people type", () => {
  it.each(queries)("“%s”", (typed, wanted) => {
    const [first] = [wanted ?? []].flat().filter((id) => there.has(id));
    const answer = top(library, typed);
    if (answer && isCalled(answer, typed)) return;
    if (first) expect(answer && nameOf(answer)).toBe(first);
    // Nothing that is there is meant. The best is then no answer at all, or no more than a hint.
    else if (wanted === null) expect(answer).toBeUndefined();
  });

  it.each(Object.entries(leadsTo))("“%s” leads to %s", (typed, href) => {
    expect(top(library, typed)?.href).toBe(href);
  });
});

describe("the search files", () => {
  makeReady(library);

  // In parts, each with a time of its own: every title is looked for among all pages.
  const some = 2000;
  const parts = folders.flatMap((folder) => {
    const rows = library.rows[folder] ?? [];
    return Array.from({ length: Math.ceil(rows.length / some) }, (_, index) => {
      const from = index * some;
      return { folder, from: from + 1, rows: rows.slice(from, from + some) };
    });
  });
  it.each(parts)("find every page by its own title: $folder from $from on", ({ folder, rows }) => {
    const lost = rows
      .filter(([, title]) => {
        const group = rank(library, title).find((each) => each.folder === folder);
        const best = group?.hits[0]?.score ?? 0;
        return !group?.hits.some((hit) => hit.row[1] === title && hit.score === best);
      })
      .map(([id]) => id);
    expect(lost).toEqual([]);
  });

  it("find a prop by its page's title and its name, and lead to it", () => {
    const wrong: string[] = [];
    for (const [id, title] of library.rows.components ?? []) {
      const props = library.parts?.[id]?.[1].split(";")[0]?.split(":")[1]?.split(" ") ?? [];
      const [prop] = props;
      if (!prop) continue;
      const hits = rank(library, `${title} ${prop}`).flatMap((group) => group.hits);
      if (!hits.some((hit) => hit.row[0] === id && hit.folder === "components")) {
        wrong.push(`${title} ${prop}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("hold nothing that two rows share, and only plain values", () => {
    for (const folder of folders) {
      const rows = library.rows[folder] ?? [];
      expect(new Set(rows.map(([id]) => id)).size).toBe(rows.length);
      for (const each of rows) expect(each.every((value) => typeof value === "string")).toBe(true);
    }
  });

  it("answer a keystroke quickly", () => {
    const typed = queries.flatMap(([query]) => [query.slice(0, 3), query]);
    for (const query of typed) rank(library, query);
    const times = typed.map((query) => {
      const start = performance.now();
      rank(library, query);
      return performance.now() - start;
    });
    times.sort((a, b) => a - b);
    // Half of them, so that a busy machine doesn't decide: 1 ms on a quiet one, with 3,300 pages.
    expect(times[times.length >> 1]).toBeLessThan(16);
  });
});

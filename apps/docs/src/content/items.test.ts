import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { items } from "../lists/items";
import { propsTableId } from "../site/props-table";
import { hasPage, isDrawn, itemHref } from "./kinds";
import { allPages } from "./pages";
import { chartColoursCode, chartColoursNote } from "./shared/charts";
import { baseUi, partsNote, renderNote } from "./shared/parts";
import { SITE_URL } from "./site";
import { usageSnippet } from "./snippets";
import { plainThemeCss, readThemeCss } from "./theme-css";

const docsRoot = join(import.meta.dirname, "..", "..");
const drawn = items.filter(isDrawn);
const paths: string[] = allPages(items).map(({ path }) => path);
const withUsage = items.flatMap((item) => (isDrawn(item) || item.kind === "hook" ? [item] : []));
/** Every name that people import, with the piece whose file it comes from. */
const homes = new Map(
  Array.from(
    readFileSync(join(docsRoot, "../../packages/ui/src/index.ts"), "utf8").matchAll(
      /export (?:type )?\{([^}]*)\} from "[^"]*\/([^"/]+)\.js"/g,
    ),
    ([, names = "", id = ""]) =>
      names.split(",").map((name) => [name.replace(/^\s*type /, "").trim(), id] as const),
  ).flat(),
);
const blocks = items.flatMap((item) => (item.kind === "block" ? [item] : []));
/** Addresses on a piece's page that stand outside its sections: the frame's, the panel's, the foot's. */
const taken = ["content", "on-this-page", "playground", "built-with", "used-in", "more"];

/** What an entry says in sentences, wherever it stands in it. Between backticks is code. */
function textsIn(value: unknown, key = ""): string[] {
  if (typeof value === "string")
    return /^(?:text|description|action|accessibility|motion)$/.test(key) ? [value] : [];
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([name, inner]) => textsIn(inner, name));
}

describe("every entry", () => {
  it.each(items)("$id: says what it is in one sentence", ({ description, title }) => {
    expect(title.trim()).toBe(title);
    expect(description).toMatch(/^[A-Z0-9].*[.!?]$/);
  });

  it.each(items.filter(hasPage))("$id: has other names for the search", ({ keywords, title }) => {
    expect(keywords.length).toBeGreaterThanOrEqual(3);
    expect(keywords.length).toBeLessThanOrEqual(8);
    expect(new Set(keywords).size).toBe(keywords.length);
    expect(keywords.filter((word) => word !== word.trim() || word === title)).toEqual([]);
  });

  it.each(items)(
    "$id: closes every backtick that marks code, and writes no other Markdown",
    (item) => {
      for (const text of textsIn(item)) {
        expect(text.split("`").length % 2, text).toBe(1);
        expect(text).not.toMatch(/\]\((?:\/|#|https?:)|\*\*\w/);
      }
    },
  );

  it.each(withUsage)(
    "$id: gives no note an address that its page has already",
    ({ notes = [] }) => {
      expect(notes.map(({ id }) => id).filter((id) => taken.includes(id))).toEqual([]);
    },
  );

  it("uses every example file on exactly one page, and names it after that page's piece", () => {
    const files = readdirSync(join(docsRoot, "src", "examples"))
      .filter((file) => file.endsWith(".tsx"))
      .map((file) => file.slice(0, -".tsx".length));
    const shown = items.flatMap((item) => ("examples" in item ? [item] : []));
    expect(shown.flatMap((item) => [...item.examples]).sort()).toEqual(files.sort());
    for (const { id, examples } of shown)
      for (const example of examples) expect(example.startsWith(`${id}-`), example).toBe(true);
  });

  it.each(withUsage)("$id: imports every component its usage renders", (item) => {
    const code = usageSnippet(item);
    const imported = [...code.matchAll(/^import \{([^}]*)\}/gm)].flatMap(([, names = ""]) =>
      names.split(",").map((name) => name.trim()),
    );
    const declared = [...code.matchAll(/(?:function|const)\s+([A-Z]\w*)/g)].map(([, name]) => name);
    const used = [...code.matchAll(/<([A-Z]\w*)[\s/>]/g)].map(([, name]) => name);
    // A type between angle brackets, as in useRef<HTMLDivElement>, is no component.
    const missing = used.filter(
      (name = "") =>
        !imported.includes(name) && !declared.includes(name) && !/^HTML\w*Element$/.test(name),
    );
    expect(missing).toEqual([]);
  });

  it.each(drawn)("$id: has rows in each of its props tables", ({ props }) => {
    for (const { component, rows } of props)
      expect(Object.keys(rows).length, component).toBeGreaterThan(0);
  });

  it.each(drawn)("$id: leads from its props tables to what is there", (item) => {
    const { props, notes = [] } = item;
    const tables = props.map(({ component }) => propsTableId(component));
    const parts = ["props", ...tables, ...notes.map(({ id }) => id)];
    // Two with one address, and a link would lead to the wrong one.
    expect(new Set(parts).size).toBe(parts.length);
    for (const href of props.flatMap(({ inherits }) => inherits?.href ?? [])) {
      const { origin, pathname, hash } = new URL(href, `${SITE_URL}${itemHref(item)}`);
      if (origin !== SITE_URL) continue;
      expect(paths).toContain(pathname);
      if (hash && pathname === itemHref(item)) expect(parts).toContain(hash.slice(1));
    }
  });
});

describe("blocks", () => {
  // shadcn/ui's own greys are 1.5:1 on a white card, and the CLI keeps them.
  it("give chart colours to paste for the dashboard's charts", () => {
    const dashboard = blocks.find(({ id }) => id === "analytics-dashboard");
    const colours = dashboard?.makeItYours.find(({ code }) => code === chartColoursCode);
    expect(colours?.lang).toBe("css");
    expect(colours?.text).toContain("shadcn/ui's default chart colours are greys");
  });

  it.each(blocks)("$id: links every piece it is built with, and no other", ({ id, builtWith }) => {
    if (!builtWith) return; // The page then lists what the files import.
    const folder = join(docsRoot, "src", "blocks", id);
    const names = readdirSync(folder)
      .filter((file) => !file.includes(".test."))
      .map((file) => readFileSync(join(folder, file), "utf8"))
      .flatMap((code) => [...code.matchAll(/import \{([^}]*)\} from "glowyx-ui"/g)])
      .flatMap(([, list = ""]) => list.split(",").map((name) => name.trim()));
    const known = new Set(withUsage.map((item) => item.id));
    const used = new Set(names.map((name) => homes.get(name) ?? "").filter((id) => known.has(id)));
    expect([...new Set(builtWith.flatMap(({ components }) => components))].sort()).toEqual(
      [...used].sort(),
    );
    expect(existsSync(join(folder, `${id}.tsx`))).toBe(true);
  });
});

describe("props tables and keyboard tables", () => {
  const page = (id: string) => drawn.find((item) => item.id === id);

  // flex and gap on these parts do nothing for the children, and in shadcn/ui they do.
  it("says on both pages that a panel's className doesn't lay out its children", () => {
    for (const [slug, part] of [
      ["accordion", "AccordionContent"],
      ["collapsible", "CollapsibleContent"],
    ] as const) {
      const table = page(slug)?.props.find(({ component }) => component === part);
      expect(table?.rows.className?.description, part).toMatch(
        /children sit in an element of ours.*such as flex and gap-\d/,
      );
    }
  });

  it("gives the same keys for a menu item on both menus' pages", () => {
    const chooses = (slug: string) =>
      page(slug)?.keyboard?.find(({ action }) => action === "Chooses the item.")?.keys;
    expect(chooses("menu")).toBe("Enter or Space");
    expect(chooses("context-menu")).toBe(chooses("menu"));
  });
});

describe("effect pages", () => {
  const page = (id: string) => drawn.find((item) => item.id === id);

  // Without Tailwind, relative isolate overflow-hidden does nothing on an element of the reader's own.
  it("shows Aurora in a parent that holds the light in, with and without Tailwind", () => {
    const aurora = page("aurora");
    expect(aurora?.usage).toContain(
      '<section style={{ position: "relative", isolation: "isolate", overflow: "hidden" }}>',
    );
    expect(aurora?.notes?.[0]?.text).toContain(
      "`position: relative`, `isolation: isolate` and `overflow: hidden`",
    );
  });

  it("says what Gradient Text does to emoji and to the tails of a whole heading", () => {
    const notes = page("gradient-text")?.notes;
    expect(notes?.map((note) => note.id)).toEqual(["emoji", "whole-headings"]);
    expect(notes?.[0]?.text).toMatch(/flat shapes.*next to it/);
    expect(notes?.[1]?.text).toMatch(/render.*padding at the bottom/);
  });
});

describe("chart pages", () => {
  const charts = drawn.filter((item) => item.kind === "chart");
  const layoutOf = (id: string) =>
    charts.find((doc) => doc.id === id)?.notes?.find((note) => note.id === "layout")?.text;

  // Notes of its own stand before them. A part of a chart, such as the legend, says in a note called
  // "In a chart" how a chart takes it, and has neither.
  it("ends every chart page with its layout and chart colours notes", () => {
    const whole = charts.filter(({ notes }) => !notes?.some((note) => note.id === "in-a-chart"));
    expect(whole.length).toBeGreaterThan(0);
    for (const doc of whole) {
      expect(
        doc.notes?.slice(-2).map((note) => note.id),
        doc.id,
      ).toEqual(["layout", "chart-colours"]);
      expect(doc.notes?.at(-1), doc.id).toEqual(chartColoursNote);
    }
  });

  it("explains the chart colours in the words the plan gives", () => {
    expect(chartColoursNote).toEqual({
      id: "chart-colours",
      title: "Chart colours",
      text: "Charts draw their series in five colour tokens, `--chart-1` to `--chart-5`. The Glowyx theme sets each one in light and dark mode at a contrast of 3:1 or more against the card, background and popover colours, and adding a chart brings them. If your app already defines shadcn's chart tokens, the CLI keeps yours. shadcn/ui's default chart colours are greys, and some are too faint for charts: put the ones below in their place, or check each of yours at 3:1 against the surface your charts sit on. Charts need whole colours, such as `hsl(12 76% 61%)`, in these variables and in `--muted-foreground`. A theme that came from Tailwind CSS v3 may hold bare numbers, such as `12 76% 61%`, which leave the charts without colours: move `hsl()` from `@theme` into the variables.",
      code: chartColoursCode,
      lang: "css",
    });
  });

  it("gives the theme's own chart colours to paste, light and dark", () => {
    const { light, dark } = readThemeCss(
      readFileSync(
        join(docsRoot, "..", "..", "packages", "ui", "src", "styles", "tokens.css"),
        "utf8",
      ),
    );
    const charts = [light, dark].map((values) =>
      Object.fromEntries(Object.entries(values).filter(([name]) => /^chart-[1-5]$/.test(name))),
    );
    expect(Object.keys({ ...charts[1] })).toHaveLength(5);
    expect(`${chartColoursCode}\n`).toBe(
      plainThemeCss({ light: charts[0] ?? {}, dark: charts[1] ?? {} }),
    );
    expect(chartColoursCode).toMatch(
      /^:root \{(\n {2}--chart-.*){5}\n\}\n\n\.dark \{(\n {2}--chart-.*){5}\n\}$/,
    );
  });

  it("describes only parts that the page's chart has", () => {
    const text = (slug: string) =>
      `${layoutOf(slug)} ${charts.find((chart) => chart.id === slug)?.motion}`;
    expect(text("donut-chart")).not.toMatch(/\b(lines|axes|arrow keys|tooltip|bars|columns)\b/i);
    expect(text("line-chart")).not.toMatch(/\b(bars|columns|segments)\b/i);
    expect(text("bar-chart")).not.toMatch(/\b(lines|segments)\b/i);
  });

  it("calls the plot's one tab stop what the accessibility text calls it", () => {
    expect(JSON.stringify(charts)).not.toMatch(/data cursor/i);
  });

  it("gives a centred donut a width, which auto margins take away in a grid or a flex column", () => {
    const text = layoutOf("donut-chart");
    expect(text).toContain('`className="mx-auto w-full max-w-sm"`');
    expect(text).toContain('`style={{ width: "100%", maxWidth: "24rem", marginInline: "auto" }}`');
  });

  it("says how to size a sparkline with and without Tailwind", () => {
    // styles.css has no w-16, so without Tailwind that class would leave a sparkline no width.
    expect(layoutOf("sparkline")).toContain(
      "Pass `className` to change that, such as `h-6 w-16`. Without Tailwind, set `width` and `height` in `style` instead.",
    );
  });

  it("names the figure a chart renders", () => {
    expect(renderNote("figure").text).toBe("Also takes any figure attribute. More on render in");
  });
});

describe("props table notes", () => {
  const useRender = {
    label: "Base UI's useRender",
    href: "https://base-ui.com/react/utils/use-render",
  };

  it("names the element a part renders", () => {
    expect(renderNote("nav")).toEqual({
      text: "Also takes any nav attribute. More on render in",
      ...useRender,
    });
  });

  it("gives a component whose parts render different elements one note for them all", () => {
    expect(partsNote).toEqual({
      text: "Every part also takes render, className and any attribute of its element. More on render in",
      ...useRender,
    });
  });

  it("lead only to parts that Base UI has", () => {
    const { exports } = createRequire(import.meta.url)("@base-ui/react/package.json");
    const addresses = JSON.stringify(items)
      .split(/["()\s]/)
      .filter((word) => word.startsWith(baseUi("")));
    const parts = new Set(
      addresses.map((address) => `./${address.slice(baseUi("").length).split("#")[0]}`),
    );
    expect(parts.size).toBeGreaterThan(20);
    expect(Array.from(parts).filter((part) => !(part in exports))).toEqual([]);
  });
});

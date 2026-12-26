import { describe, expect, it } from "vitest";
import { loadLibrary } from "../items/library.ts";
import { entry, folderOf } from "../items/made-up.ts";
import { fill, groups, pageParts } from "./front-pages.ts";
import { picks } from "./front-picks.ts";

describe("fill", () => {
  const parts = { components: { words: "46 components" }, groups: { lines: "- a\n- b" } };

  it("writes between the marks, and nowhere else", () => {
    const page = `# 12 components

A library of <!-- sync:components -->old<!-- /sync:components -->, all <!-- sync:components --><!-- /sync:components --> free.

<!-- sync:groups -->
old
<!-- /sync:groups -->
<!-- a note -->
`;
    const { text, problems } = fill(page, parts);
    expect(problems).toEqual([]);
    expect(text).toBe(`# 12 components

A library of <!-- sync:components -->46 components<!-- /sync:components -->, all <!-- sync:components -->46 components<!-- /sync:components --> free.

<!-- sync:groups -->

- a
- b

<!-- /sync:groups -->
<!-- a note -->
`);
    expect(fill(text, parts).text).toBe(text);
  });

  it("names a mark that is unknown, open or closed twice", () => {
    const said = (text: string) => fill(text, parts).problems;
    expect(said("A <!-- sync:wat -->1<!-- /sync:wat -->")).toEqual([
      "no part is called sync:wat. It has components, groups",
    ]);
    // A name that every object has is unknown as well.
    expect(said("A <!-- sync:constructor -->1<!-- /sync:constructor -->")).toHaveLength(1);
    expect(said("A <!-- sync:components -->1")).toEqual(["the mark sync:components has no end"]);
    expect(said("A 1<!-- /sync:components -->")).toEqual([
      "the mark sync:components ends without a start",
    ]);
    expect(said("A <!-- sync:components -->1<!-- sync:groups -->2<!-- /sync:groups -->")).toEqual([
      "the mark sync:components has no end",
    ]);
  });

  it("refuses words that start their line, where Markdown would show the line as it's typed", () => {
    const words = "<!-- sync:components -->1<!-- /sync:components -->";
    const problem = "the mark sync:components starts its line: put a word before it";
    expect(fill(`${words} for [React](x)`, parts).problems).toEqual([problem]);
    expect(fill(`- ${words}`, parts).problems).toEqual([problem]);
    expect(fill(`All ${words}`, parts).problems).toEqual([]);
  });
});

describe("pageParts", () => {
  const site = "https://glowyx-ui.com/docs";
  const partsOf = async (...files: object[]) =>
    pageParts(await loadLibrary(folderOf(Object.assign({}, ...files))));

  it("lists every category that has pieces, and counts", async () => {
    const parts = await partsOf(
      entry("component", "menu", { title: "Menu", category: "overlays" }),
      entry("component", "field", {
        title: "Field",
        description: "One | two, or <b>.",
        variants: { axes: { size: ["sm", "md"], state: ["on", "off"] } },
      }),
      entry("hook", "use-open", { title: "useOpen" }),
      entry("lib", "round"),
    );
    expect(parts["README.md"]).toMatchObject({
      components: { words: "2 components" },
      looks: { words: "5 components and variants" },
      groups: {
        lines: `| Group | For example |
|:---|:---|
| [Forms&nbsp;and&nbsp;inputs&nbsp;(1)](${site}/categories/forms/) | [Field](${site}/components/field/) |
| [Overlays&nbsp;(1)](${site}/categories/overlays/) | [Menu](${site}/components/menu/) |
| [Hooks&nbsp;(1)](${site}/hooks/) | [useOpen](${site}/hooks/use-open/) |`,
      },
    });
    expect(parts["packages/ui/README.md"]?.groups).toEqual({
      lines: `- [**Forms and inputs** (1)](${site}/categories/forms/): Field
- [**Overlays** (1)](${site}/categories/overlays/): Menu
- [**Hooks** (1)](${site}/hooks/): useOpen`,
    });
    expect(parts["wiki/Component-Catalogue.md"]).toMatchObject({
      contents: {
        lines: `[Forms and inputs](#forms-and-inputs) (1) ·
[Overlays](#overlays) (1) ·
[Hooks](#hooks) (1)`,
      },
      catalogue: {
        lines: expect.stringContaining(`## Forms and inputs

| Name | What it is |
|---|---|
| [Field](${site}/components/field/) | One \\| two, or &lt;b>. |

## Overlays
`),
      },
    });
  });

  it("counts each kind, and the drawings", async () => {
    const parts = await partsOf(
      entry("component", "field"),
      entry("chart", "line-chart"),
      entry("effect", "aurora"),
      entry("effect", "beams"),
      entry("icon", "theme-icon"),
      entry("hook", "use-open"),
      entry("font", "font-inter"),
      entry("font", "font-pairing-calm", { pairing: {} }),
      {
        "packages/ui/icons/bell.json": "{}",
        "packages/ui/icons/house.json": "{}",
        "packages/ui/icons/parts/roof.json": "{}",
        "packages/ui/icons/README.md": "",
      },
    );
    expect(parts["wiki/Home.md"]).toEqual({
      components: { words: "5 components" },
      looks: { words: "5 components and variants" },
      charts: { words: "1 charts" },
      effects: { words: "2 effects" },
      "animated-icons": { words: "1 animated icons" },
      icons: { words: "2 icons" },
      fonts: { words: "1 fonts" },
      pairings: { words: "1 pairings" },
      hooks: { words: "1 hooks" },
    });
  });

  it("shows the counts as badges at the top of both READMEs", async () => {
    const parts = await partsOf(entry("component", "field"), entry("icon", "theme-icon"));
    const { badges } = parts["README.md"] ?? {};
    expect(badges).toBe(parts["packages/ui/README.md"]?.badges);
    const { lines } = badges as { lines: string };
    expect(lines.split("\n")).toHaveLength(7);
    expect(lines).toContain(
      `[![1 animated icons](https://img.shields.io/badge/animated%20icons-1-7c3aed)](${site}/categories/icons/)`,
    );
  });

  it("names eight of a group: its picks, then the first of the list", async () => {
    const pieces = Array.from({ length: 9 }, (_, i) =>
      entry("component", `a${i + 1}`, { title: `A${i + 1}` }),
    );
    const picked = [
      entry("component", "slider", { title: "Slider" }),
      entry("component", "button", { title: "Button" }),
    ];
    const forms = async (...files: object[]) =>
      (await partsOf(...files))["packages/ui/README.md"]?.groups;
    const start = (count: number) =>
      `- [**Forms and inputs** (${count})](${site}/categories/forms/): `;
    expect(await forms(...pieces, ...picked)).toEqual({
      lines: `${start(11)}Button, Slider, A1, A2, A3, A4, A5, A6`,
    });
    // One left over takes less room than a word about it.
    expect(await forms(...pieces.slice(0, 8), picked[0] ?? {})).toEqual({
      lines: `${start(9)}Slider, A1, A2, A3, A4, A5, A6, A7, A8`,
    });
  });

  it("gives the fonts a group of their own, and leads to the page of each kind", async () => {
    const parts = await partsOf(
      entry("font", "font-inter", { title: "Inter" }),
      entry("component", "link", { title: "Link", category: "typography" }),
      entry("theme", "theme", { title: "Our theme" }),
      entry("block", "dashboard", { title: "Dashboard" }),
    );
    expect(parts["packages/ui/README.md"]?.groups).toEqual({
      lines: `- [**App templates** (1)](${site}/blocks/): Dashboard
- [**Themes and styles** (1)](${site}/themes/): Our theme
- [**Typography** (1)](${site}/categories/typography/): Link
- [**Fonts and pairings** (1)](${site}/fonts/): Inter`,
    });
  });
});

const all = groups((await loadLibrary()).items);

describe("the picks", () => {
  it.each(Object.entries(picks))("%s has them all", (group, ids) => {
    const own = all.find(({ id }) => id === group)?.own.map(({ id }) => id) ?? [];
    expect(ids.filter((id) => !own.includes(id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("are enough for every group that a README doesn't name in full", () => {
    const short = all.filter(({ id, own }) => own.length > 9 && picks[id]?.length !== 8);
    const todo = short.map(({ id }) => `name the eight best known of "${id}" in front-picks.ts`);
    expect(todo).toEqual([]);
  });
});

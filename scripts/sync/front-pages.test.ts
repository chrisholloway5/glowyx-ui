import { describe, expect, it } from "vitest";
import { loadLibrary } from "../items/library.ts";
import { entry, folderOf } from "../items/made-up.ts";
import { fill, pageParts } from "./front-pages.ts";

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
  it("lists every category that has pieces, and counts", async () => {
    const { items } = await loadLibrary(
      folderOf({
        ...entry("component", "menu", { title: "Menu", category: "overlays" }),
        ...entry("component", "field", {
          title: "Field",
          description: "One | two, or <b>.",
          variants: { axes: { size: ["sm", "md"], state: ["on", "off"] } },
        }),
        ...entry("hook", "use-open", { title: "useOpen" }),
        ...entry("lib", "round"),
      }),
    );
    const parts = pageParts({ items });
    const site = "https://chrisholloway5.github.io/glowyx-ui/docs";
    expect(parts["README.md"]).toEqual({
      components: { words: "2 components" },
      looks: { words: "5 components and variants" },
      groups: {
        lines: `| Group | What is in it |
|:---|:---|
| Forms and inputs&nbsp;(1) | [Field](${site}/components/field/) |
| Overlays&nbsp;(1) | [Menu](${site}/components/menu/) |
| Hooks&nbsp;(1) | [useOpen](${site}/hooks/use-open/) |`,
      },
    });
    expect(parts["packages/ui/README.md"]?.groups).toEqual({
      lines:
        "- **Forms and inputs** (1): Field\n- **Overlays** (1): Menu\n- **Hooks** (1): useOpen",
    });
    expect(parts["wiki/Component-Catalogue.md"]?.catalogue).toEqual({
      lines: expect.stringContaining(`## Forms and inputs

| Name | What it is |
|---|---|
| [Field](${site}/components/field/) | One \\| two, or &lt;b>. |

## Overlays
`),
    });
  });

  it("names twelve of a category, and says how many more there are", async () => {
    const pieces = Array.from({ length: 13 }, (_, i) =>
      entry("component", `p${i + 10}`, { title: `P${i + 10}` }),
    );
    const group = async (files: object[]) => {
      const { items } = await loadLibrary(folderOf(Object.assign({}, ...files)));
      return pageParts({ items })["packages/ui/README.md"]?.groups;
    };
    const twelve = "P10, P11, P12, P13, P14, P15, P16, P17, P18, P19, P20, P21";
    expect(await group(pieces.slice(0, 12))).toEqual({
      lines: `- **Forms and inputs** (12): ${twelve}`,
    });
    expect(await group(pieces)).toEqual({
      lines: `- **Forms and inputs** (13): ${twelve} [and 1 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#forms)`,
    });
  });

  it("leads to each page that lists some of the rest", async () => {
    const made = (kind: "component" | "font" | "hook", count: number) =>
      Array.from({ length: count }, (_, at) =>
        entry(kind, `${kind}-${at + 10}`, { category: "typography" }),
      );
    const library = await loadLibrary(
      folderOf(Object.assign({}, ...made("component", 14), ...made("font", 3), ...made("hook", 1))),
    );
    const site = "https://chrisholloway5.github.io/glowyx-ui/docs";
    const { groups } = pageParts(library)["packages/ui/README.md"] ?? {};
    expect(groups).toEqual({
      lines: expect.stringMatching(
        /^- \*\*Typography\*\* \(18\): component-10, .*, component-21, and more: /,
      ),
    });
    expect(JSON.stringify(groups)).toContain(
      `component-21, and more: 2 under [Components](${site}/components/#typography), 3 under [Fonts](${site}/fonts/#typography), 1 under [Hooks](${site}/hooks/#typography)"`,
    );
  });

  it("lead to the rest on the page that lists their kind", async () => {
    const more = Array.from({ length: 13 }, (_, at) => `page-${at + 10}`);
    const library = await loadLibrary(
      folderOf(Object.assign({}, ...more.map((id) => entry("block", id)))),
    );
    expect(JSON.stringify(pageParts(library))).toContain("/docs/blocks/#app-templates)");
  });
});

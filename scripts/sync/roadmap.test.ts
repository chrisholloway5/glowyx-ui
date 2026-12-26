import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadLibrary } from "../items/library.ts";
import { entry, example, folderOf, shell } from "../items/made-up.ts";
import { writeFiles } from "./files.ts";
import { fill } from "./front-pages.ts";
import { lists } from "./lists.ts";
import { recordRelease, roadmapParts } from "./roadmap.ts";

const docs = "https://glowyx-ui.com/docs";
const released = (version: string, pieces: object, counts = {}) => ({
  "scripts/release/released.json": JSON.stringify({ version, pieces, counts }),
});
const made = (...files: object[]) => loadLibrary(folderOf(Object.assign({}, shell, ...files)));
const textOf = (part: object) => ("lines" in part ? String(part.lines) : "");

describe("the roadmap's section on the version that is being built", () => {
  it("counts what the library holds, and what of it the last version doesn't have", async () => {
    const library = await made(
      released(
        "0.4.2",
        { component: ["field", "gone"], hook: ["use-open"], theme: ["theme"] },
        { icons: 1, styles: 0 },
      ),
      entry("component", "field", { title: "Field" }),
      entry("component", "dial", { title: "Dial", variants: { axes: { size: ["sm", "md"] } } }),
      entry("chart", "bar-chart", { title: "Bar Chart" }),
      entry("hook", "use-open", { title: "useOpen" }),
      entry("hook", "use-undo", { title: "useUndo" }),
      entry("theme", "theme"),
      entry("theme", "effect-lines", { examples: ["effect-lines-all"] }),
      entry("font", "inter"),
      entry("font", "inter-lora", { pairing: {} }),
      {
        "packages/ui/icons/arrow.json": "{}",
        "packages/ui/icons/heart.json": "{}",
        "packages/ui/icons/parts/tail.json": "{}",
        "packages/ui/src/themes/effect-lines.css":
          "@utility edge-dots {\n}\n@utility edge-dashes {\n}\n@utility rule-dots {\n}\n",
      },
    );
    const { next = {} } = roadmapParts(library);
    const body = `| In 0.5.0 | In all | New | What they are |
|:---|---:|---:|:---|
| [Components, charts, effects and animated icons](${docs}/components/) | 3 | 2 | Each with a live preview, its code, its props and accessibility notes |
| The same in every variant, size and state | 4 |  | Every combination that you can ask for with props |
| [Icons](${docs}/icons/) | 2 | 1 | Each in 5 styles: outline, thin, bold, solid and duotone |
| [Hooks](${docs}/hooks/) | 2 | 1 | Among the new ones: [useUndo](${docs}/hooks/use-undo/) |
| [Fonts](${docs}/fonts/) | 2 | 2 | 1 typefaces, and 1 pairings of them |
| [Ready-made styles](${docs}/themes/) | 3 | 3 | 2 [edges](${docs}/themes/effect-lines/) and 1 [dividers](${docs}/themes/effect-lines/) |
| [CSS variables to set](${docs}/variables/) | 2 |  | Colours, sizes, corners, shadows and motion, for the whole theme or for one component |

<details>
<summary>The 3 by group</summary>

| Group | In all | New | Among the new ones |
|:---|---:|---:|:---|
| [Forms and inputs](${docs}/categories/forms/) | 2 | 1 | [Dial](${docs}/components/dial/) |
| [Charts](${docs}/categories/charts/) | 1 | 1 | [Bar Chart](${docs}/components/bar-chart/) |

</details>

The [Component Catalogue](https://github.com/chrisholloway5/glowyx-ui/wiki/Component-Catalogue) names them all.`;
    expect(textOf(next)).toBe(
      `**Ready so far, and not released yet: from 2 components to 3.** Until it is out, \`npm install glowyx-ui\` gives you 0.4.2.\n\n${body}`,
    );
  });

  it("is empty while nothing is new, however many variants and variables there are", async () => {
    const library = await made(
      released("0.4.2", { component: ["field"] }, { looks: 1, icons: 0, styles: 0, variables: 1 }),
      entry("component", "field", { variants: { axes: { size: ["sm", "md"] } } }),
    );
    const parts = roadmapParts(library);
    expect(parts.next).toEqual({ lines: "" });
    const page = "<!-- sync:next -->\n<!-- /sync:next -->\n";
    expect(fill(page, parts)).toEqual({ text: page, problems: [] });
  });

  it("says what is new when no component is", async () => {
    const library = await made(
      released(
        "0.4.2",
        { component: ["field"], block: ["price-list"], theme: ["theme"] },
        { icons: 0, styles: 0 },
      ),
      entry("component", "field"),
      entry("hook", "use-open"),
      entry("block", "price-list"),
      entry("block", "team-list"),
      entry("theme", "theme"),
      entry("theme", "preset-night", { title: "Night presets" }),
      entry("theme", "preset-text", { title: "Text size presets" }),
      entry("theme", "mode-print", { title: "Print mode" }),
      { "packages/ui/icons/arrow.json": "{}" },
    );
    const text = textOf(roadmapParts(library).next ?? {});
    expect(text).toMatch(
      /^\*\*Ready so far, and not released yet: more icons, hooks, sections, theme presets and theme modes\.\*\*/,
    );
    expect(text).toContain(`| [Sections](${docs}/blocks/) | 2 | 1 | `);
    expect(text).toContain(`| [Theme presets](${docs}/themes/#presets) | 2 | 2 | `);
    expect(text).toContain(`| [Theme modes](${docs}/themes/#modes) | 1 | 1 | `);
    // Nothing is new in these.
    expect(text).not.toContain("| [Themes](");
    expect(text).not.toContain("| [Components, charts");
    expect(text).not.toContain("| Group |");
  });

  it("names six of a group: its picks, the ones with the most examples, the shortest names", async () => {
    const field = (id: string, examples = 1) =>
      entry("component", id, { title: id, examples: Array.from({ length: examples }, () => id) });
    const library = await made(
      released("0.4.2", { component: ["button", "menu"] }),
      ...[field("button"), field("slider"), field("input"), field("long-name"), field("short")],
      ...[field("three", 3), field("two", 2), field("longest-name"), field("tiny")],
      entry("component", "menu", { category: "overlays" }),
    );
    const text = textOf(roadmapParts(library).next ?? {});
    const names = ["input", "slider", "three", "two", "tiny", "short"];
    const links = names.map((id) => `[${id}](${docs}/components/${id}/)`).join(", ");
    expect(text).toContain(
      `<summary>The groups with something new</summary>

| Group | In all | New | Among the new ones |
|:---|---:|---:|:---|
| [Forms and inputs](${docs}/categories/forms/) | 9 | 8 | ${links} |

`,
    );
  });

  it("asks for the later side of a merge that has left its marks in the list", async () => {
    const library = await made({ "scripts/release/released.json": "<<<<<<< HEAD\n{}" });
    expect(() => roadmapParts(library)).toThrow(
      "scripts/release/released.json: isn't JSON any more. Take the side with the later version.",
    );
  });
});

describe("the numbers beside the goals", () => {
  it("are those of the last version, and those of the library as it is", async () => {
    const pieces = {
      component: ["field"],
      block: ["price-list"],
      theme: ["theme", "preset-night"],
      font: ["inter", "inter-lora"],
    };
    const library = await made(
      released("0.4.2", pieces, { looks: 1, icons: 0, styles: 0, variables: 1 }),
      entry("component", "field"),
      entry("chart", "bar-chart", { title: "Bar Chart" }),
      entry("block", "price-list"),
      entry("block", "team-list"),
      entry("hook", "use-open", { title: "useOpen" }),
      entry("theme", "theme"),
      entry("theme", "theme-night", { title: "Night" }),
      entry("theme", "preset-night", { title: "Night presets" }),
      entry("font", "inter"),
      entry("font", "inter-lora", { pairing: {} }),
      { "packages/ui/icons/arrow.json": "{}" },
    );
    const parts = roadmapParts(library);
    const words = Object.entries(parts).flatMap(([name, part]) =>
      "words" in part ? [[name, part.words]] : [],
    );
    expect(Object.fromEntries(words)).toEqual({
      version: "0.4.2",
      "next-version": "0.5.0",
      "components-released": "2",
      "components-ready": "4",
      "templates-released": "0",
      "templates-ready": "0",
      "icons-released": "0",
      "icons-ready": "1",
      "fonts-released": "1",
      "fonts-ready": "1",
      "variables-released": "1",
      "variables-ready": "2",
      "hooks-released": "0",
      "hooks-ready": "1",
      "themes-released": "1",
      "themes-ready": "2",
    });
  });
});

describe("a release", () => {
  const ROADMAP = "ROADMAP.md";
  const RELEASED = "scripts/release/released.json";
  const EMPTY = "<!-- sync:next -->\n<!-- /sync:next -->";
  const piece = (id: string, name: string) => ({
    ...entry("component", id, { title: name }),
    ...example(`${id}-basic`),
    [`packages/ui/src/components/ui/${id}.tsx`]: `export const ${name} = 1;`,
  });
  const files = {
    ...shell,
    ...released("0.1.0", { component: ["field"] }, { icons: 0, styles: 0 }),
    ...piece("field", "Field"),
    ...piece("dial", "Dial"),
    [ROADMAP]: `# Roadmap

Out now: <!-- sync:version -->0.1.0<!-- /sync:version -->

<!-- sync:versions -->
<!-- /sync:versions -->

## What comes next

Nothing here is released.

### 0.1.1: fixes

**Goal:** repairs.

- [x] A lamp

### 0.2.0: more parts

**Goal:** 2 components.

- [x] A dial

<!-- sync:next -->
<!-- /sync:next -->

### 0.3.0: trees

- [ ] A tree

### Something missing?

Tell us.

## What is out

See [the log](packages/ui/CHANGELOG.md) and [the wiki](https://github.com/chrisholloway5/glowyx-ui/wiki/Home).

### 0.1.0: the first release

One component
`,
  };
  const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
  const sync = async (root: string) => writeFiles((await lists(root)).outOfDate, root);

  it("moves the version to those that are out, and makes room for the numbers of the next", async () => {
    const root = folderOf(files);
    await sync(root);
    const built = read(root, ROADMAP);
    expect(built).toContain(
      "\n\n- [0.1.1: fixes](#011-fixes)\n- [0.2.0: more parts](#020-more-parts)\n- [0.3.0: trees](#030-trees)\n\n",
    );
    const [, body = ""] =
      built.match(/<!-- sync:next -->\n\n.+? 0\.1\.0\.\n\n([\s\S]+)\n\n<!-- \/sync:next -->/) ?? [];
    expect(body).toMatch(/^\| In 0\.2\.0 \|/);

    const written = recordRelease(await loadLibrary(root), "0.2.0");
    expect(written.map(([path]) => path)).toEqual([ROADMAP, RELEASED]);
    writeFiles(written, root);
    expect(JSON.parse(read(root, RELEASED))).toEqual({
      version: "0.2.0",
      pieces: { component: ["dial", "field"] },
      counts: { looks: 2, icons: 0, styles: 0, variables: 2 },
    });
    await sync(root);
    const out = read(root, ROADMAP);
    expect(out).toContain("Out now: <!-- sync:version -->0.2.0<!-- /sync:version -->");
    expect(out.slice(out.indexOf("## What comes next"))).toBe(`## What comes next

Nothing here is released.

### 0.1.1: fixes

**Goal:** repairs.

- [x] A lamp

### 0.3.0: trees

- [ ] A tree

${EMPTY}

### Something missing?

Tell us.

## What is out

See [the log](packages/ui/CHANGELOG.md) and [the wiki](https://github.com/chrisholloway5/glowyx-ui/wiki/Home).

### 0.2.0: from 1 components to 2

- A dial

${body}

### 0.1.0: the first release

One component
`);

    // The next piece changes nothing but the part on its own version.
    writeFiles(Object.entries(piece("knob", "Knob")), root);
    await sync(root);
    const [above = "", below = ""] = out.split(EMPTY);
    const later = read(root, ROADMAP);
    expect(later.startsWith(above)).toBe(true);
    expect(later.endsWith(below)).toBe(true);
    expect(later.slice(above.length)).toMatch(
      /^<!-- sync:next -->\n\n\*\*Ready so far, and not released yet: from 2 components to 3\.\*\* .* gives you 0\.2\.0\.\n/,
    );
  });

  it("moves a version that only repairs things, and leaves a page without it alone", async () => {
    const same = released("0.1.0", { component: ["dial", "field"] }, { icons: 0, styles: 0 });
    const library = await loadLibrary(folderOf({ ...files, ...same }));
    const [[path, text = ""] = [], ...others] = recordRelease(library, "0.1.1");
    expect(path).toBe(ROADMAP);
    expect(text).toContain("\n\n### 0.1.1: fixes\n\n- A lamp\n\n### 0.1.0: the first release\n");
    expect(text).toContain(
      `### 0.2.0: more parts\n\n**Goal:** 2 components.\n\n- [x] A dial\n\n${EMPTY}`,
    );
    expect(others.map(([path]) => path)).toEqual([RELEASED]);
    expect(recordRelease(library, "0.1.2").map(([path]) => path)).toEqual([RELEASED]);
    // Run again, it has nothing to do.
    expect(recordRelease(library, "0.1.0")).toEqual([]);
  });

  it("says what the page lacks", async () => {
    const page = files[ROADMAP];
    const without = async (part: string, instead = "") => {
      const text = page.replace(part, instead);
      const library = await loadLibrary(folderOf({ ...files, [ROADMAP]: text }));
      return () => recordRelease(library, "0.2.0");
    };
    expect(await without("### 0.2.0: more parts\n")).toThrow(
      'ROADMAP.md: has no section on 0.2.0. Put one below "## What comes next".',
    );
    expect(await without("### 0.3.0: trees", "### 0.4.0: trees")).toThrow(
      'ROADMAP.md: has no section on 0.3.0. Put one below "## What comes next".',
    );
    expect(await without(EMPTY)).toThrow(
      `ROADMAP.md: has no place for the numbers of 0.2.0. End its section with this:\n${EMPTY}`,
    );
    expect(await without("## What is out")).toThrow(
      'ROADMAP.md: needs a heading "## What is out" below the plans.',
    );
    expect(await without("- [x] A dial", "- [ ] A dial\n- [x] A lamp")).toThrow(
      "ROADMAP.md: 0.2.0 has entries without a tick. Tick what is in it, and move the rest to a later version:\n- [ ] A dial",
    );
  });

  it("gives the wiki the same page, with its own links and without the marks", async () => {
    const root = folderOf(files);
    await sync(root);
    const page = read(root, "wiki/Roadmap.md");
    expect(page).toMatch(
      /^<!-- Written by `npm run sync` from ROADMAP\.md\. Don't edit it\. -->\n\n# Roadmap\n\nOut now: 0\.1\.0\n\n- \[0\.1\.1/,
    );
    expect(page).toContain(
      "See [the log](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) and [the wiki](Home).",
    );
    expect(page).not.toContain("sync:");
    expect(page).not.toContain("\n\n\n");
  });
});

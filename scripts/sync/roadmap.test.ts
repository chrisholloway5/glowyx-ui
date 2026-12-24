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
        { icons: 5, styles: 0 },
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
    const { release, next } = roadmapParts(library);
    const heading = "## 0.5.0: from 2 components to 3";
    const body = `| In 0.5.0 | In all | New | What they are |
|:---|---:|---:|:---|
| [Components, charts, effects and animated icons](${docs}/components/) | 3 | 2 | Each with a live preview, its code, its props and accessibility notes |
| The same in every variant, size and state | 4 |  | Every combination that you can ask for with props |
| [Icons](${docs}/icons/) | 10 | 5 | 2 drawings, each in 5 styles: outline, thin, bold, solid and duotone |
| [Hooks](${docs}/hooks/) | 2 | 1 | Among the new ones: [useUndo](${docs}/hooks/use-undo/) |
| [Fonts](${docs}/fonts/) | 2 | 2 | 1 typefaces, and 1 pairings of them |
| [Ready-made styles](${docs}/themes/) | 3 | 3 | 2 [edges](${docs}/themes/effect-lines/) and 1 [dividers](${docs}/themes/effect-lines/) |
| [CSS variables to set](${docs}/variables/) | 2 |  | Colours, sizes, corners, shadows and motion, for the whole theme or for one component |

The 3 by group:

| Group | In all | New | Among the new ones |
|:---|---:|---:|:---|
| [Forms and inputs](${docs}/categories/forms/) | 2 | 1 | [Dial](${docs}/components/dial/) |
| [Charts](${docs}/categories/charts/) | 1 | 1 | [Bar Chart](${docs}/components/bar-chart/) |

The [Component Catalogue](Component-Catalogue) names them all.`;
    expect(textOf(release)).toBe(`${heading}\n\n${body}`);
    expect(textOf(next)).toBe(
      `${heading}\n\n**Not released yet.** Until it is, \`npm install glowyx-ui\` gives you 0.4.2.\n\n${body}`,
    );
  });

  it("is empty while nothing is new, however many variants and variables there are", async () => {
    const library = await made(
      released("0.4.2", { component: ["field"] }, { looks: 1, icons: 0, styles: 0, variables: 1 }),
      entry("component", "field", { variants: { axes: { size: ["sm", "md"] } } }),
    );
    const parts = roadmapParts(library);
    expect(parts).toEqual({ release: { lines: "" }, next: { lines: "" } });
    const page = "<!-- sync:next -->\n<!-- /sync:next -->\n";
    expect(fill(page, parts)).toEqual({ text: page, problems: [] });
  });

  it("says in its heading what is new when no component is", async () => {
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
    const text = textOf(roadmapParts(library).release);
    expect(text).toMatch(
      /^## 0\.5\.0: more icons, hooks, templates, theme presets and theme modes\n/,
    );
    expect(text).toContain(`| [Templates](${docs}/blocks/) | 2 | 1 | `);
    expect(text).toContain(
      `| [Theme presets](${docs}/themes/#presets) | 2 | 2 | One trait at a time, over any theme: [Night presets](${docs}/themes/preset-night/), [Text size presets](${docs}/themes/preset-text/) |
| [Theme modes](${docs}/themes/#modes) | 1 | 1 | Each a class that goes over any theme: [Print mode](${docs}/themes/mode-print/) |`,
    );
    // The default theme alone, which was there before, is no "Themes".
    expect(text).not.toContain("| [Themes](");
    expect(text).not.toContain("| Group |");
  });

  it("names six of a group: its picks, the ones with the most examples, the shortest names", async () => {
    const field = (id: string, examples = 1) =>
      entry("component", id, { title: id, examples: Array.from({ length: examples }, () => id) });
    const library = await made(
      released("0.4.2", { component: ["button", "menu"], hook: ["use-open", "use-undo"] }),
      ...[field("button"), field("slider"), field("input"), field("long-name"), field("short")],
      ...[field("three", 3), field("two", 2), field("longest-name"), field("tiny")],
      entry("component", "menu", { category: "overlays" }),
      entry("hook", "use-open", { title: "useOpen" }),
      entry("hook", "use-undo", { title: "useUndo" }),
    );
    const text = textOf(roadmapParts(library).release);
    const names = ["input", "slider", "three", "two", "tiny", "short"];
    const links = names.map((id) => `[${id}](${docs}/components/${id}/)`).join(", ");
    // No hook is new, so any of them will do.
    expect(text).toContain(
      `| 2 | 0 | Such as [useUndo](${docs}/hooks/use-undo/), [useOpen](${docs}/hooks/use-open/) |`,
    );
    expect(text).toContain(
      `The groups with something new:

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

describe("a release", () => {
  const ROADMAP = "wiki/Roadmap.md";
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

## 0.1.0: the first release

One component

<!-- sync:release -->
<!-- /sync:release -->

### New docs

Words by hand

## What is planned

- A tree
`,
  };
  const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
  const sync = async (root: string) => writeFiles((await lists(root)).outOfDate, root);

  it("makes the version's numbers plain text, and room below them for the next version", async () => {
    const root = folderOf(files);
    await sync(root);
    const built = read(root, ROADMAP);
    expect(built).toContain(
      "\n\n<!-- sync:release -->\n\n## 0.2.0: from 1 components to 2\n\n| In",
    );

    const written = recordRelease(await loadLibrary(root), "0.2.0");
    expect(written.map(([path]) => path)).toEqual([ROADMAP, RELEASED]);
    writeFiles(written, root);
    const out = read(root, ROADMAP);
    expect(out).toBe(
      built
        .replace("<!-- sync:release -->\n\n", "")
        .replace("\n\n<!-- /sync:release -->", "")
        .replace("## What is planned", `${EMPTY}\n\n## What is planned`),
    );
    expect(JSON.parse(read(root, RELEASED))).toEqual({
      version: "0.2.0",
      pieces: { component: ["dial", "field"] },
      counts: { looks: 2, icons: 0, styles: 0, variables: 2 },
    });
    expect([...(await lists(root)).outOfDate.keys()]).toEqual([]);

    // The next piece changes nothing but the section on its own version.
    writeFiles(Object.entries(piece("knob", "Knob")), root);
    await sync(root);
    const [above = "", below = ""] = out.split(EMPTY);
    const later = read(root, ROADMAP);
    expect(later.startsWith(above)).toBe(true);
    expect(later.endsWith(below)).toBe(true);
    expect(later.slice(above.length)).toMatch(
      /^<!-- sync:next -->\n\n## 0\.3\.0: from 2 components to 3\n\n\*\*Not released yet\.\*\* .* gives you 0\.2\.0\.\n/,
    );
  });

  it("takes the version that it is given, and a page that ends with the section", async () => {
    const page = "# Roadmap\n\n<!-- sync:next --><!-- /sync:next -->\n";
    const library = await loadLibrary(folderOf({ ...files, [ROADMAP]: page }));
    const [[, text = ""] = []] = recordRelease(library, "1.0.0");
    expect(text).toMatch(/^# Roadmap\n\n## 1\.0\.0: from 1 components to 2\n/);
    expect(text.endsWith(`names them all.\n\n${EMPTY}\n`)).toBe(true);
  });

  it("leaves the page alone when it brings nothing new", async () => {
    const pieces = { component: ["dial", "field"] };
    const same = released("0.2.0", pieces, { looks: 2, icons: 0, styles: 0, variables: 2 });
    const library = await loadLibrary(folderOf({ ...files, ...same }));
    expect(recordRelease(library, "0.2.1")).toEqual([
      [RELEASED, expect.stringContaining('"version": "0.2.1"')],
    ]);
    // Run again, it has nothing to do.
    expect(recordRelease(library, "0.2.0")).toEqual([]);
  });

  it("says what the page lacks", async () => {
    const library = await loadLibrary(folderOf({ ...files, [ROADMAP]: "# Roadmap\n" }));
    expect(() => recordRelease(library, "0.2.0")).toThrow(
      `wiki/Roadmap.md: has no part for 0.2.0. Put this where its section goes:\n${EMPTY}`,
    );
  });
});

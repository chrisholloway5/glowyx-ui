import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { Item } from "../../apps/docs/src/content/item.ts";
import changelog, { type Note, releaseLines } from "./changelog.ts";

const note = (id: string, summary: string, type: Note["type"] = "minor"): Note => ({
  id,
  type,
  summary,
});
const item = (id: string, title: string, category?: string) =>
  ({ id, title, category, kind: category ? "component" : "lib" }) as unknown as Item;

const items = [
  item("banner", "Banner", "feedback"),
  item("donut", "Donut", "commerce"),
  item("area-chart", "Area Chart", "charts"),
  item("bar-chart", "Bar Chart", "charts"),
  item("donut-chart", "Donut Chart", "charts"),
  item("use-copy", "useCopy", "hooks"),
  item("money", "Money"),
  item("use-chart-size", "useChartSize"),
];

/** More notes than anybody reads in one row, in the order of their files. */
const many = [
  note("area-chart", "Add Area Chart: parts of a whole over time."),
  note("banner", "Add Banner: a message for the whole page.\n\nIt can be closed."),
  note("bar-values", "Bar Chart: write values on the bars."),
  note("donut-looks", "Add to Donut Chart half rings and round ends: both with `shape`."),
  note("focus-ring", "Fix the focus ring of Tabs in forced colours.", "patch"),
  note("height", "Breaking: Button's `size` is called `height`.\n\nRename it."),
  note("money", "Add Money: exact sums."),
  note("near-prop", "Add a `near` prop to Tooltip: it opens at the pointer."),
  note("nesting", "Light and dark now nest in any order: a `light` class wins."),
  note("type-sizes", "Add variables for type: a ladder of twelve sizes."),
  note("use-chart-size", "Add useChartSize: the size of a chart's plot."),
  note("use-copy", "Add useCopy: copies text."),
  note("wireframe", "**Wireframe mode:** draws everything in greys."),
];

const underHeadings = `### Before you update

- Breaking: Button's \`size\` is called \`height\`.

  Rename it.

### New

- **Wireframe mode**: draws everything in greys.

#### Feedback

- **Banner**: a message for the whole page.

  It can be closed.

#### Charts

- **Area Chart**: parts of a whole over time.

#### Hooks

- **useChartSize**: the size of a chart's plot.
- **useCopy**: copies text.

#### Functions and helpers

- **Money**: exact sums.

### Changes and fixes

- **Bar Chart**: write values on the bars.
- **Donut Chart**: half rings and round ends: both with \`shape\`.
- Fix the focus ring of Tabs in forced colours.
- Add a \`near\` prop to Tooltip: it opens at the pointer.
- Light and dark now nest in any order: a \`light\` class wins.
- Add variables for type: a ladder of twelve sizes.`;

describe("a short release", () => {
  it("writes a note as one bullet, with no commit hash", () => {
    expect(releaseLines([note("delay", "Add a delay prop to Tooltip.")], items)).toEqual([
      "- Add a delay prop to Tooltip.",
    ]);
  });

  it("keeps a second paragraph inside the bullet", () => {
    expect(releaseLines([note("size", "Breaking: rename it.\n\nUse `size`.")], items)).toEqual([
      "- Breaking: rename it.\n\n  Use `size`.",
    ]);
  });

  it("prints a note that has its own headings as it was written", () => {
    const summary = "The first release.\n\n#### Forms\n\n- Button";
    expect(releaseLines([note("first", summary)], items)).toEqual([summary]);
  });

  it("puts what breaks an app first, each kind of change under its own heading", () => {
    const notes = [
      note("banner", "Add Banner: a message."),
      note("focus", "Fix the focus.", "patch"),
      note("size", "Breaking: rename it."),
    ];
    expect(releaseLines(notes, items)).toEqual([
      "- Breaking: rename it.",
      "- Fix the focus.",
      "- Add Banner: a message.",
    ]);
  });
});

describe("a long release", () => {
  it("is one text in the place of its first note, with every note under a heading", () => {
    const [first, ...others] = releaseLines(many, items);
    expect(first).toBe(underHeadings);
    expect(others.join("")).toBe("");
  });

  it("stands under the heading of its greatest change", () => {
    const patches = many.map((each) => ({ ...each, type: "patch" as const }));
    const lines = releaseLines([...patches, note("moved", "Fix a name.", "major")], items);
    expect(lines.findIndex(Boolean)).toBe(patches.length);
  });

  it("opens with a note that has headings of its own", () => {
    const opening = "What this release is.\n\n### Numbers\n\nTwo.";
    const [first] = releaseLines([...many, note("opening", opening)], items);
    expect(first).toBe(`${opening}\n\n${underHeadings}`);
  });
});

describe("Changesets", () => {
  let repo = "";
  afterEach(() => rmSync(repo, { recursive: true, force: true }));

  // It asks for one note at a time. This holds only as long as it asks for all before it waits.
  it("writes a long release into the changelog as one text", () => {
    repo = mkdtempSync(join(tmpdir(), "glowyx-changelog-"));
    const write = (path: string, text: string) => writeFileSync(join(repo, path), text);
    const run = (command: string, ...args: string[]) => {
      const { status, stdout, stderr } = spawnSync(command, args, { cwd: repo, encoding: "utf8" });
      if (status !== 0) throw new Error(`${stdout}\n${stderr}`);
    };
    mkdirSync(join(repo, ".changeset"));
    write("package.json", '{ "name": "glowyx-ui", "version": "0.1.0" }');
    write(
      ".changeset/config.json",
      JSON.stringify({
        changelog: pathToFileURL(join(import.meta.dirname, "changelog.ts")).href,
        format: false,
      }),
    );
    write(".changeset/button.md", '---\n"glowyx-ui": minor\n---\n\nAdd Button: it acts.\n');
    for (let at = 10; at < 22; at++) {
      write(`.changeset/fix-${at}.md`, `---\n"glowyx-ui": patch\n---\n\nFix number ${at}.\n`);
    }
    run("git", "init", "-q");
    run(
      process.execPath,
      createRequire(import.meta.url).resolve("@changesets/cli/bin.js"),
      "version",
    );

    const fixes = Array.from({ length: 12 }, (_, at) => `- Fix number ${at + 10}.`);
    expect(readFileSync(join(repo, "CHANGELOG.md"), "utf8")).toBe(`# glowyx-ui

## 0.2.0

### Minor Changes

### New

#### Forms and inputs

- **Button**: it acts.

### Changes and fixes

${fixes.join("\n")}
`);
  });

  it("gets nothing for a release that only passes on another package's", () => {
    expect(changelog.getDependencyReleaseLine()).toBe("");
  });
});

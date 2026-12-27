import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadLibrary } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { entry, example, folderOf, shell } from "../items/made-up.ts";
import { isReact, PLAN, type Plan, shelves } from "../roadmap/plan.ts";
import { writeFiles } from "./files.ts";
import { fill } from "./front-pages.ts";
import { lists } from "./lists.ts";
import { READY, readyList, recordRelease, roadmapPages, roadmapParts } from "./roadmap.ts";

const docs = "https://glowyx-ui.com/docs";
const released = (version: string, pieces: object, counts = {}) => ({
  "scripts/release/released.json": JSON.stringify({ version, pieces, counts }),
});
const made = (...files: object[]) => loadLibrary(folderOf(Object.assign({}, shell, ...files)));
const textOf = (part: object) => ("lines" in part ? String(part.lines) : "");
const json = (files: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(files).map(([path, own]) => [path, JSON.stringify(own)]));
const plan = (own: object) => json({ "scripts/roadmap/plan.json": own });
const making = (own: object) =>
  json({
    "scripts/roadmap/making.json": {
      ...{ counted: "2026-12-26", built: {}, begun: {}, icons: {}, kits: 0 },
      ...own,
    },
  });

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
| [Hooks](${docs}/hooks/) | 2 | 1 | Among the new ones: useUndo |
| [Fonts](${docs}/fonts/) | 2 | 2 | 1 typefaces, and 1 pairings of them |
| [Ready-made styles](${docs}/themes/) | 3 | 3 | 2 [edges](${docs}/themes/effect-lines/) and 1 [dividers](${docs}/themes/effect-lines/) |
| [CSS variables to set](${docs}/variables/) | 2 |  | Colours, sizes, corners, shadows and motion, for the whole theme or for one component |

<details>
<summary>The 3 by group</summary>

| Group | In all | New | Among the new ones |
|:---|---:|---:|:---|
| [Forms and inputs](${docs}/categories/forms/) | 2 | 1 | Dial |
| [Charts](${docs}/categories/charts/) | 1 | 1 | Bar Chart |

</details>`;
    expect(textOf(next)).toBe(
      `**Ready so far, and not released yet: 1 more React component, 1 more icon, 1 more font, 2 more CSS variables and 1 more hook.** Until it is out, \`npm install glowyx-ui\` gives you 0.4.2.\n\n${body}`,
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
      /^\*\*Ready so far, and not released yet: 1 more React component, 1 more icon, 2 more CSS variables and 1 more hook\.\*\*/,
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
    expect(text).toContain(
      `<summary>The groups with something new</summary>

| Group | In all | New | Among the new ones |
|:---|---:|---:|:---|
| [Forms and inputs](${docs}/categories/forms/) | 9 | 8 | input, slider, three, two, tiny, short |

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
      plan({
        goals: {
          ...{
            components: [10, "0.6.0"],
            icons: [9, "0.6.0"],
            fonts: [2, "0.5.0"],
            kits: [1, "0.5.0"],
          },
          ...{ themes: [3, ""], hooks: [2, "0.6.0"], variables: [100, "0.6.0"] },
        },
      }),
      making({
        built: {
          "fonts-sans": { lato: "Lato | A font." },
          "fonts-pairing": { pair: "Pair | Two." },
        },
        begun: { forms: { dial: "Dial | A knob." }, helpers: { angle: "Angle | Numbers." } },
        ...{ icons: { arrows: 5, food: 4 }, kits: 1 },
      }),
    );
    const { goals = {}, version, "next-version": next } = roadmapParts(library);
    expect([version, next]).toEqual([{ words: "0.4.2" }, { words: "0.5.0" }]);
    const rows = textOf(goals).split("\n");
    expect(rows[0]).toBe(
      "| | Released | Finished for 0.5.0 | Being made | Together | Goal | Version | Finished in all |",
    );
    // What it is, then the numbers.
    const cells = rows.slice(2).map((row) => row.split(" | ").slice(1).join(" | "));
    expect(cells).toEqual([
      "2 | +2 | +1 | **5** | 10 or more | 0.6.0 | 40\u00a0% `■■■■▨□□□□□` |",
      "0 | +1 | +8 | **9** | 9 or more | 0.6.0 | 11\u00a0% `■▨▨▨▨▨▨▨▨▨` |",
      "1 | 0 | +1 | **2** | 2 or more | 0.5.0 | 50\u00a0% `■■■■■▨▨▨▨▨` |",
      "1 | +1 | 0 | **2** | 100 or more | 0.6.0 | 2\u00a0% `□□□□□□□□□□` |",
      "0 | 0 | +1 | **1** | 1 | 0.5.0 | 0\u00a0% `▨▨▨▨▨▨▨▨▨▨` |",
      "1 | +1 | 0 | **2** | 3 or more | not set | 66\u00a0% `■■■■■■□□□□` |",
      "0 | +1 | 0 | **1** | 2 or more | 0.6.0 | 50\u00a0% `■■■■■□□□□□` |",
    ]);
  });

  it("stand for each version on the way, and for each group of React components", async () => {
    const library = await made(
      released("0.4.2", { component: ["field"], block: ["price-list"] }, { icons: 0, styles: 0 }),
      entry("component", "field"),
      entry("component", "switch"),
      entry("block", "price-list"),
      plan({
        steps: {
          components: { "0.10.0": 9000, "0.4.0": 1, "0.5.0": 1200 },
          hooks: { "0.5.0": 4 },
        },
        groups: ["forms", "Sections and pages for apps"],
        pieces: {
          "0.5.0": { forms: { dial: "Dial | A knob.", knob: "Knob | Turns." } },
          "0.6.0": {
            "sections-work": { board: "Board | Tasks." },
            helpers: { angle: "Angle | 1." },
          },
          later: { forms: { lever: "Lever | Tips." } },
        },
      }),
    );
    const { steps = {}, groups = {} } = roadmapParts(library);
    expect(textOf(steps).split("\n")).toEqual([
      "| | 0.4.2, out | 0.5.0 | 0.10.0 |",
      "|:---|---:|---:|---:|",
      "| React components | 2 | 1,200 | 9,000 |",
      "| Hooks | 0 | 4 |  |",
    ]);
    expect(textOf(groups).split("\n").slice(2)).toEqual([
      "| Forms and inputs | 1 | +1 | +2 | **4** | 1 |",
      "| Sections and pages for apps | 1 | 0 | +1 | **2** | 0 |",
      "| **Together** | 2 | +1 | +3 | **6** | 1 |",
    ]);
    expect(roadmapParts(library).ideas).toEqual({ words: "1" });
  });

  it("have every group of the plan in its list, and a step for each goal in its last version", () => {
    const own = JSON.parse(readFileSync(join(repo, PLAN), "utf8")) as Plan;
    const known = [...Object.keys(shelves), ...Object.values(shelves).flat()];
    expect(own.groups.filter((name) => !known.includes(name))).toEqual([]);
    const covered = own.groups.flatMap((name) => shelves[name] ?? [name]);
    expect(Object.values(shelves).flat().filter(isReact).sort()).toEqual(covered.sort());
    for (const [what, by] of Object.entries(own.steps)) {
      const [goal, version = ""] = own.goals[what] ?? [];
      expect([what, by[version]]).toEqual([what, goal]);
    }
  });

  it("are noted where the next version gathers, and shown where nothing of it is", async () => {
    const last = released("0.4.2", { component: ["field"], hook: [] }, { icons: 0, styles: 0 });
    const field = entry("component", "field");
    const gathering = await made(last, field, entry("block", "price-list"));
    const noted = JSON.parse(readyList(gathering));
    expect(noted).toMatchObject({ version: "0.5.0", counts: { components: 2, hooks: 0 } });

    const withNote = (note: string) => made(last, field, { [READY]: note });
    const main = await withNote(JSON.stringify(noted));
    expect(readyList(main)).toBe(JSON.stringify(noted));
    const parts = roadmapParts(main);
    expect(textOf(parts.finished ?? {})).toMatch(
      /^\*\*1 piece waits for 0\.5\.0\.\*\*[\s\S]+<summary>.+: 1<\/summary>/,
    );
    expect(textOf(parts.next ?? {})).toBe(
      "**Ready so far, and not released yet: 1 more React component and 2 more CSS variables.** Until it is out, `npm install glowyx-ui` gives you 0.4.2.\n\nThey wait on a branch of their own, [`pieces`](https://github.com/chrisholloway5/glowyx-ui/tree/pieces).",
    );
    // Both branches name the same.
    expect(parts.finished).toEqual(roadmapParts(gathering).finished);

    // A note from before the last release says nothing about the next one.
    const old = roadmapParts(await withNote(JSON.stringify({ ...noted, version: "0.4.0" })));
    expect(old.finished).toEqual({ lines: "" });
    expect(old.next).toEqual({ lines: "" });

    const torn = await withNote("<<<<<<< HEAD\n{}");
    expect(() => roadmapParts(torn)).toThrow(
      "scripts/release/ready.json: isn't JSON any more. Take the side with the higher numbers, and run npm run sync.",
    );
  });
});

describe("the list of versions", () => {
  it("says of each one where it stands", async () => {
    const page = `## What comes next

### 0.5.0: lamps

- [x] A lamp

### 0.6.0: more, and trees

- [x] A dial
- [ ] A tree

### 0.7.0: birds

- [ ] A bird

### Without a version yet

- [ ] A fish

## What is out

### 0.4.2: fixes

- A door

### 0.4.0: doors
`;
    const { versions = {} } = roadmapParts(
      await made(
        released("0.4.2", {}),
        { "ROADMAP.md": page },
        plan({
          pieces: { "0.6.0": { forms: { tree: "Tree | It grows.", dial: "Dial | A knob." } } },
        }),
        making({ begun: { forms: { dial: "Dial | A knob." } } }),
      ),
    );
    expect(textOf(versions)).toBe(`| Version | Where it stands | Its pieces by name |
|:---|:---|:---|
| [0.5.0: lamps](#050-lamps) | finished, not released yet |  |
| [0.6.0: more, and trees](#060-more-and-trees) | 1 of 2 points finished | 1 being made, 1 to come |
| [0.7.0: birds](#070-birds) | planned |  |
| [0.4.2: fixes](#042-fixes) | **out, the newest** |  |
| [0.4.0: doors](#040-doors) | out |  |`);
  });

  it("counts the points of a version, and not the steps to them", async () => {
    const page = `## What comes next

### 0.5.0: lamps

- [x] A lamp
- [ ] A dial

#### Step by step

- [x] The foot
- [x] The shade

#### Before it can go out

- [ ] A trial in the dark

<!-- sync:next -->
<!-- /sync:next -->

## What is out
`;
    const { versions = {} } = roadmapParts(await made({ "ROADMAP.md": page }));
    expect(textOf(versions)).toContain(" | 1 of 2 points finished |");
  });
});

describe("the list of what is begun", () => {
  it("counts the steps of each work, and leaves out what is no work", async () => {
    const page = `## Started, not finished

<!-- sync:begun -->
<!-- /sync:begun -->

### The lamp

For 0.5.0. It is on a branch.

- [x] The foot
- [ ] The shade

### Faults that we know

- [ ] It hums

## What comes next

### 0.5.0: lamps

For 0.5.0 there is more.

- [ ] A lamp
`;
    const { begun = {}, counted } = roadmapParts(await made({ "ROADMAP.md": page }, making({})));
    expect(textOf(begun)).toBe(`| What | For | Steps done |
|:---|:---|:---|
| [The lamp](#the-lamp) | 0.5.0 | 1 of 2 |`);
    expect(counted).toEqual({ words: "26 December 2026" });
  });
});

describe("the names of all pieces", () => {
  const planned = plan({
    pieces: {
      // Nothing of a version that is out is left behind.
      "0.4.0": { forms: { late: "Late | It was forgotten." } },
      "0.5.0": {
        forms: { dial: "Dial | A knob to turn.", tree: "Tree | Its <ol> grows." },
        hooks: { "use-tree": "useTree | Walks a tree." },
      },
      "0.6.0": {
        charts: { "bar-chart": "Bar Chart | Bars.", "pie-chart": "Pie Chart | A cake." },
        forms: { "field-hint": "Field: a hint | Says more.", knob: "Knob | It turns." },
      },
    },
    additions: { "field-hint": ["field", "hint="] },
    templates: {
      "0.5.0": {
        shop: {
          title: "Shop",
          for: "People who sell things.",
          pages: { Home: "What there is.", Cart: "What one takes." },
          parts: "field dial tree",
        },
      },
    },
  });
  const files = [
    released("0.4.2", { component: ["field"] }, { icons: 0, styles: 0 }),
    entry("component", "field", { title: "Field" }),
    entry("chart", "bar-chart", { title: "Bar Chart", description: "Bars, side by side." }),
    planned,
    making({
      built: { "fonts-sans": { lato: "Lato | A font." } },
      begun: { forms: { dial: "Dial | A knob." }, charts: { "pie-chart": "Pie Chart | A cake." } },
    }),
  ];

  it("stand with the version they come in, whatever it was planned for, and say how far they are", async () => {
    const parts = roadmapParts(await made(...files));
    // Made early, it comes early.
    expect(
      textOf(parts.finished ?? {}),
    ).toBe(`**1 piece waits for 0.5.0.** [The page on 0.5.0](docs/roadmap/0.5.0.md) says of each what it is.

<details>
<summary>Charts: 1</summary>

Bar Chart

</details>`);
    expect(textOf(parts.making ?? {})).toBe(`Counted on 26 December 2026.

<details>
<summary>Fonts, built, and waiting for a second look: 1</summary>

- **Without serifs** (1): Lato

</details>

<details>
<summary>Begun, and not finished: 2</summary>

- **Dial** (forms and inputs): A knob.
- **Pie Chart** (charts): A cake.

</details>`);
    const next = textOf(parts["plan-0.5.0"] ?? {});
    expect(next).toMatch(
      /^\*\*By name:\*\* 1 finished, 1 being made, 4 to come, 1 fonts and pairings being made\. .+ there are 5 React components\.\n/,
    );
    expect(next).toContain("| Components | 0 | 1 | 2 |\n| Charts | 1 | 0 | 0 |\n");
    expect(next).toContain(
      "<summary>Components: 2</summary>\n\n- **Forms and inputs:** Late, Tree\n",
    );
    expect(textOf(parts["plan-0.6.0"] ?? {})).toContain("1 being made, 2 to come.");
    // Field with a hint is no component of its own.
    expect(textOf(parts["plan-0.6.0"] ?? {})).toContain("there are 7 React components.");
  });

  it("give a small version that is next what is ready, and what the last one didn't get", async () => {
    const own = plan({
      pieces: {
        "0.4.2": { forms: { late: "Late | It was forgotten." } },
        "0.4.3": { forms: { dial: "Dial | A knob.", tree: "Tree | It grows." } },
        "0.5.0": { forms: { knob: "Knob | It turns." } },
      },
    });
    const parts = roadmapParts(await made(...files.slice(0, 2), entry("component", "dial"), own));
    expect(textOf(parts["plan-0.4.3"] ?? {})).toContain("**By name:** 1 finished, 2 to come.");
    expect(textOf(parts["plan-0.4.3"] ?? {})).toContain("- **Forms and inputs:** Late, Tree\n");
    expect(textOf(parts["plan-0.5.0"] ?? {})).toContain("**By name:** 1 to come.");
  });

  it("have a page for each version, with a tick at what is finished", async () => {
    const library = await made(...files, {
      "packages/ui/src/components/ui/field.tsx": "export const Field = ({ hint = 1 }) => hint=1;",
    });
    const pages = roadmapPages(library);
    expect(Object.keys(pages)).toEqual([
      "docs/roadmap/0.5.0.md",
      "docs/roadmap/0.6.0.md",
      "docs/roadmap/icons.md",
    ]);
    const page = pages["docs/roadmap/0.5.0.md"] ?? "";
    // A prop that was planned is there as soon as its component has it.
    expect(page).toContain(
      "- [x] **Field: a hint**: Says more.\n- [ ] **Dial** (being made): A knob.\n",
    );
    expect(page).toContain("- [x] **Bar Chart**: Bars, side by side.\n");
    expect(page).toContain("- [ ] **Tree**: Its &lt;ol> grows.\n");
    expect(page).toContain(`### Shop

For: people who sell things.

- **Home:** What there is.
- **Cart:** What one takes.

It is put together from 3 sections and components: 1 finished, 1 being made, 1 still to come.
`);
    expect(pages["docs/roadmap/0.6.0.md"]).not.toContain("a hint");
  });

  it("have a page of their own while they are only ideas, and count for no version", async () => {
    const library = await made(
      ...files.slice(0, 2),
      plan({
        pieces: {
          "0.5.0": { forms: { dial: "Dial | A knob." } },
          later: { forms: { lever: "Lever | It tips." }, charts: { "pie-chart": "Pie | A cake." } },
        },
      }),
    );
    const page = roadmapPages(library)["docs/roadmap/later.md"] ?? "";
    expect(page).toContain("# Ideas without a version\n\n2 pieces that have a name");
    expect(page).toContain("- **Lever**: It tips.\n");
    expect(page).not.toContain("- [ ]");
    expect(page).not.toContain("to come");
    const next = textOf(roadmapParts(library)["plan-0.5.0"] ?? {});
    expect(next).toContain("**By name:** 1 to come.");
    expect(next).toContain("there are 2 React components.");
  });

  it("don't make a version of the ideas once the plan has nothing else", async () => {
    const own = plan({ pieces: { later: { forms: { lever: "Lever | It tips." } } } });
    const { "next-version": next } = roadmapParts(await made(...files.slice(0, 2), own));
    expect(next).toEqual({ words: "0.5.0" });
  });

  it("say which settings a component still lacks", async () => {
    const library = await made(
      entry("component", "field", {
        title: "Field",
        variables: [{ name: "--glowyx-field-gap", description: "", initial: "1px" }],
      }),
      plan({
        pieces: { "0.5.0": { forms: { tree: "Tree | It grows." } } },
        variables: { "0.2.0": {}, "0.5.0": { forms: { field: "radius gap", gone: "pad" } } },
      }),
    );
    const page = roadmapPages(library)["docs/roadmap/0.5.0.md"];
    expect(page).toContain("- **Field:** corners\n");
    expect(page).not.toContain("gone");
  });

  it("say of the icons which are drawn, and which are still to come", async () => {
    const icon = (category: string) => JSON.stringify({ category });
    const icons = (own: object) => json({ "scripts/roadmap/icons.json": own });
    const library = await made(
      { "packages/ui/icons/pine-cone.json": icon("nature") },
      plan({ pieces: {} }),
      icons({
        food: { families: "", next: "soup-bowl" },
        nature: { families: "leaf pine-tree", next: "pine-cone old-oak" },
      }),
      making({ icons: { nature: 3 } }),
    );
    const page = roadmapPages(library)["docs/roadmap/icons.md"];
    expect(page).toContain("**3** are drawn, and 1 of them are in the library.");
    expect(page).toContain("The list has 2 more names.");
    expect(page).toContain("| Food | 0 | 1 |\n| Nature | 3 | 1 |\n");
    expect(page).toContain("- **Nature:** leaf, pine tree\n");
    expect(page).toContain("<summary>Nature: 1</summary>\n\nold oak\n");
  });

  it("are asked for again when the list is broken", async () => {
    const library = await made({ "scripts/roadmap/plan.json": "<<<<<<< HEAD" });
    expect(() => roadmapParts(library)).toThrow(
      "scripts/roadmap/plan.json: isn't JSON any more. Put it right, and run npm run sync.",
    );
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
      "\n| [0.2.0: more parts](#020-more-parts) | finished, not released yet | 1 finished |\n",
    );
    const [, body = ""] =
      built.match(/<!-- sync:next -->\n\n.+? 0\.1\.0\.\n\n([\s\S]+)\n\n<!-- \/sync:next -->/) ?? [];
    expect(body).toMatch(/^\| In 0\.2\.0 \|/);
    expect(body).toContain(" | Dial |\n");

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

${body.replace(" | Dial |\n", ` | [Dial](${docs}/components/dial/) |\n`)}

The [Component Catalogue](https://github.com/chrisholloway5/glowyx-ui/wiki/Component-Catalogue) names them all.

### 0.1.0: the first release

One component
`);

    // The next piece changes nothing but the part on its own version, and that one's row in the list.
    writeFiles(Object.entries(piece("knob", "Knob")), root);
    await sync(root);
    const withoutList = (page: string) => page.replace(/<!-- sync:v[\s\S]+\/sync:versions -->/, "");
    const [above = "", below = ""] = withoutList(out).split(EMPTY);
    const later = withoutList(read(root, ROADMAP));
    expect(later.startsWith(above)).toBe(true);
    expect(later.endsWith(below)).toBe(true);
    expect(later.slice(above.length)).toMatch(
      /^<!-- sync:next -->\n\n\*\*Ready so far, and not released yet: 1 more React component\.\*\* .* gives you 0\.2\.0\.\n/,
    );
  });

  it("takes what has come out of the plan, and leaves the steps behind", async () => {
    const steps = `#### Step by step

- [ ] A step nobody needed

#### Before it can go out

- [ ] It is on npm

<!-- sync:plan-0.2.0 -->
<!-- /sync:plan-0.2.0 -->

`;
    const root = folderOf({
      ...files,
      [ROADMAP]: files[ROADMAP].replace("- [x] A dial\n\n", `- [x] A dial\n\n${steps}`),
      ...plan({
        pieces: {
          "0.2.0": {
            forms: { dial: "Dial | A knob.", tree: "Tree | It grows." },
            helpers: { angle: "Angle | Its degrees." },
          },
          "0.3.0": {
            forms: { bird: "Bird | It sings." },
            hooks: { "use-bird": "useBird | Sings." },
          },
        },
        variables: { "0.2.0": { forms: { field: "radius" } } },
        templates: { "0.2.0": { shop: { title: "Shop", for: "All.", pages: {}, parts: "" } } },
      }),
      ...entry("lib", "angle", { title: "Angle", exports: ["angle"] }),
      "packages/ui/src/lib/angle.ts": "export const angle = 1;",
      ...making({
        begun: {
          forms: { bird: "Bird | It sings." },
          helpers: { angle: "Angle | Its degrees." },
        },
      }),
    });
    await sync(root);
    expect(read(root, ROADMAP)).toContain("**By name:** 2 finished, 2 to come.");
    expect(read(root, "docs/roadmap/0.2.0.md")).toContain("- [ ] **Tree**: It grows.");

    const written = recordRelease(await loadLibrary(root), "0.2.0");
    const PAGE = "docs/roadmap/0.2.0.md";
    const LIST = "scripts/roadmap/plan.json";
    const MADE = "scripts/roadmap/making.json";
    expect(written.map(([path]) => path)).toEqual([ROADMAP, PAGE, RELEASED, LIST, MADE]);
    writeFiles(written, root);
    // A helper has no place in released.json, so nothing but this keeps it from being made once more.
    expect(JSON.parse(read(root, MADE)).begun).toEqual({ forms: { bird: "Bird | It sings." } });
    expect(JSON.parse(read(root, LIST))).toMatchObject({
      pieces: {
        "0.3.0": {
          forms: { tree: "Tree | It grows.", bird: "Bird | It sings." },
          hooks: { "use-bird": "useBird | Sings." },
        },
      },
      variables: { "0.3.0": { forms: { field: "radius" } } },
      templates: { "0.3.0": { shop: { title: "Shop" } } },
    });
    await sync(root);
    const out = read(root, ROADMAP);
    expect(out).toContain("### 0.2.0: from 1 components to 2\n\n- A dial\n\n| In 0.2.0 |");
    for (const gone of ["Step by step", "Before it can go out", "sync:plan-0.2.0"])
      expect(out).not.toContain(gone);
    // The page stays, and says what came.
    const page = read(root, PAGE);
    expect(page).toContain("# What came with 0.2.0");
    expect(page).toContain("**Dial**");
    expect(page).not.toContain("Tree");
    expect(read(root, "docs/roadmap/0.3.0.md")).toContain("**Tree**");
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
      /^<!-- Written by `npm run sync` from ROADMAP\.md\. Don't edit it\. -->\n\n# Roadmap\n\nOut now: 0\.1\.0\n\n\| Version \|/,
    );
    expect(page).toContain(
      "See [the log](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) and [the wiki](Home).",
    );
    expect(page).not.toContain("sync:");
    expect(page).not.toContain("\n\n\n");

    // Whoever changes one of the two alone hears of it.
    const outOfDate = async () => [...(await lists(root)).outOfDate.keys()];
    expect(await outOfDate()).toEqual([]);
    writeFiles([["wiki/Roadmap.md", page.replace("A tree", "Two trees")]], root);
    expect(await outOfDate()).toEqual(["wiki/Roadmap.md"]);
    const text = read(root, ROADMAP).replace("A tree", "Three trees");
    writeFiles(
      [
        [ROADMAP, text],
        ["wiki/Roadmap.md", page],
      ],
      root,
    );
    expect(await outOfDate()).toEqual(["wiki/Roadmap.md"]);
  });
});

describe("a small version that brings new things", () => {
  const ROADMAP = "ROADMAP.md";
  const PLAN_FILE = "scripts/roadmap/plan.json";
  const MADE = "scripts/roadmap/making.json";
  const EMPTY = "<!-- sync:next -->\n<!-- /sync:next -->";
  const piece = (id: string, name: string) => ({
    ...entry("component", id, { title: name }),
    ...example(`${id}-basic`),
    [`packages/ui/src/components/ui/${id}.tsx`]: `export const ${name} = 1;`,
  });
  const page = `# Roadmap

Out now: <!-- sync:version -->0.1.0<!-- /sync:version -->

<!-- sync:versions -->
<!-- /sync:versions -->

## What comes next

### 0.1.1: two lamps

- [x] A lamp

${EMPTY}

### 0.2.0: trees

- [ ] A tree

## What is out

### 0.1.0: the first release

The lamps come in [0.1.1](#011-two-lamps).
`;
  const bare = { pages: [], blocks: [] };
  const template = (title: string) => ({ title, for: "All.", pages: {}, parts: "" });
  const versions = {
    pieces: {
      "0.1.1": { forms: { dial: "Dial | A knob." } },
      "0.2.0": {
        forms: {
          ...{ knob: "Knob | Turns.", tree: "Tree | It grows." },
          ...{ bird: "Bird | It sings.", nest: "Nest | A home." },
        },
      },
    },
    templates: { "0.1.1": { shop: template("Shop") }, "0.2.0": { cafe: template("Cafe") } },
  };
  const base = {
    ...shell,
    ...released("0.1.0", { component: ["field"] }, { icons: 0, styles: 0 }),
    ...piece("field", "Field"),
    ...piece("dial", "Dial"),
    // Planned for the version after, and made early.
    ...piece("knob", "Knob"),
    ...entry("template", "shop", { title: "Shop", ...bare }),
    ...entry("template", "cafe", { title: "Cafe", ...bare }),
    ...plan(versions),
    ...making({
      built: { forms: { nest: "Nest | A home." } },
      begun: { forms: { bird: "Bird | It sings." } },
    }),
    [ROADMAP]: page,
  };
  const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
  // What sync writes of the roadmap. The rest would ask for a whole template in every folder.
  const sync = async (root: string) => {
    const library = await loadLibrary(root);
    const { text } = fill(read(root, ROADMAP), roadmapParts(library));
    writeFiles([[ROADMAP, text], ...Object.entries(roadmapPages(library))], root);
  };

  it("is the next one while the plan has it, and says what rides with it", async () => {
    const root = folderOf(base);
    const { "next-version": next } = roadmapParts(await loadLibrary(root));
    expect(next).toEqual({ words: "0.1.1" });
    await sync(root);
    const own = read(root, "docs/roadmap/0.1.1.md");
    for (const name of ["**Dial**", "**Knob**", "### Shop (finished)", "### Cafe (finished)"])
      expect(own).toContain(name);
    // What is only being made for the version after stays there.
    for (const name of ["Nest", "Bird", "Tree"]) expect(own).not.toContain(name);
    const later = read(root, "docs/roadmap/0.2.0.md");
    for (const name of ["**Nest**", "**Bird**", "**Tree**"]) expect(later).toContain(name);
    expect(later).not.toContain("Cafe");
  });

  it("gets its page and leaves the plan, and what comes after stays", async () => {
    const root = folderOf(base);
    await sync(root);
    const PAGE = "docs/roadmap/0.1.1.md";
    const written = recordRelease(await loadLibrary(root), "0.1.1");
    expect(written.map(([path]) => path)).toEqual([
      ...[ROADMAP, PAGE, "scripts/release/released.json", PLAN_FILE, MADE],
    ]);
    writeFiles(written, root);
    const after = JSON.parse(read(root, PLAN_FILE));
    expect(after.pieces).toEqual({
      "0.2.0": {
        forms: { tree: "Tree | It grows.", bird: "Bird | It sings.", nest: "Nest | A home." },
      },
    });
    expect(after.templates).toEqual({});
    const own = read(root, PAGE);
    expect(own).toContain("# What came with 0.1.1");
    for (const name of ["**Dial**", "**Knob**", "**Shop**", "**Cafe**"])
      expect(own).toContain(name);
    expect(own).not.toContain("Tree");

    await sync(root);
    const out = read(root, ROADMAP);
    expect(out).toContain("### 0.1.1: from 1 components to 3\n\n- A lamp\n\n| In 0.1.1 |");
    expect(out).toContain("| [Whole templates](https://glowyx-ui.com/docs/templates/) | 2 | 2 |");
    // A link to the section follows its new heading.
    expect(out).toContain("come in [0.1.1](#011-from-1-components-to-3).");
    expect(out).toContain("### 0.2.0: trees\n\n- [ ] A tree\n\n<!-- sync:next -->");
    expect(roadmapParts(await loadLibrary(root))["next-version"]).toEqual({ words: "0.2.0" });
  });

  it("can bring whole templates alone", async () => {
    const only = released("0.1.0", { component: ["field", "dial", "knob"] }, { icons: 0 });
    const root = folderOf({ ...base, ...only });
    await sync(root);
    expect(read(root, ROADMAP)).toContain("not released yet: 2 more whole templates");
    const written = recordRelease(await loadLibrary(root), "0.1.1");
    expect(written.map(([path]) => path)).toContain("docs/roadmap/0.1.1.md");
    writeFiles(written, root);
    expect(read(root, ROADMAP)).toContain("### 0.1.1: more whole templates\n");
    expect(JSON.parse(read(root, PLAN_FILE)).templates).toEqual({});
  });

  it("brings what was made early, though the plan has nothing for it", async () => {
    const early = plan({ pieces: { "0.2.0": versions.pieces["0.2.0"] } });
    const root = folderOf({ ...base, ...early });
    await sync(root);
    const written = recordRelease(await loadLibrary(root), "0.1.1");
    expect(written.map(([path]) => path)).toContain("docs/roadmap/0.1.1.md");
    writeFiles(written, root);
    expect(read(root, "docs/roadmap/0.1.1.md")).toContain("**Knob**");
    expect(JSON.parse(read(root, PLAN_FILE)).pieces["0.2.0"].forms.knob).toBeUndefined();
  });

  it("is where ROADMAP.md of the repository has the numbers of the next version", async () => {
    const own = readFileSync(join(repo, ROADMAP), "utf8");
    const { "next-version": next } = roadmapParts(await loadLibrary());
    const [section = ""] = own
      .split(/^(?=#{2,3} )/m)
      .filter((block) => block.startsWith(`### ${(next as { words: string }).words}:`));
    expect(section).toContain("<!-- sync:next -->");
  });
});

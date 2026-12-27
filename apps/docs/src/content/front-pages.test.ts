import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { componentName } from "../../../../scripts/icons/build.ts";
import { drawingIds } from "../../../../scripts/icons/drawing.ts";
import { styles } from "../../../../scripts/icons/styles.ts";
import { type ManifestItem, parseBarrel } from "../../../../scripts/registry/lib.ts";
import { counts } from "../lists/counts.ts";
import { items } from "../lists/items.ts";
import { guideHref, guideList } from "./guides.ts";
import { categories, itemHref } from "./kinds.ts";
import { movedSections } from "./moved.ts";
import { allPages } from "./pages.ts";
import { readSnippet } from "./recipes.ts";

/** What people read before they reach the docs: the two READMEs, the guides for contributors and the wiki. */

const repo = join(import.meta.dirname, "..", "..", "..", "..");
const read = (path: string) => readFileSync(join(repo, path), "utf8");
const pages = [
  ...readdirSync(join(repo, "docs", "roadmap")).map((file) => `docs/roadmap/${file}`),
  "README.md",
  "packages/ui/README.md",
  "CONTRIBUTING.md",
  "ROADMAP.md",
  "SECURITY.md",
  "SUPPORT.md",
  "docs/adding-a-piece.md",
  "docs/adding-a-template.md",
  ...readdirSync(join(repo, "wiki"))
    .filter((file) => file.endsWith(".md"))
    .map((file) => `wiki/${file}`),
];

const site = "https://glowyx-ui.com";
const github = "https://github.com/chrisholloway5/glowyx-ui";

const registry = (JSON.parse(read("registry.json")) as { items: ManifestItem[] }).items;
const registryItems = new Set(registry.map(({ name }) => name));
const exported = parseBarrel(read("packages/ui/src/index.ts"), registry);

const pieces = items.flatMap((item) => (item.kind === "lib" ? [] : [item]));

/** The names in "One, Two and Three." */
const names = (list = "") => list.replace(/\.$/, "").split(/, | and /);

/** The numbers in a text: "130 typefaces, and 20 pairings of them" has two. */
const numbers = (text = "") =>
  (text.match(/\d[\d,]*/g) ?? []).map((digits) => Number(digits.replaceAll(",", "")));

const sum = (list: readonly number[]) => list.reduce((total, one) => total + one, 0);

/** The roadmap's plans, and its sections on the versions that are out, each from its number on. */
const [plans = "", isOut = ""] = read("ROADMAP.md").split("\n## What is out\n");
const [, ...versions] = isOut.split(/^### (?=\d+\.\d)/m);
const [firstVersion = "", ...laterVersions] = versions.reverse();
/** What sync says of the version that is being built. Empty while nothing is new. */
const readySoFar = plans.match(/<!-- sync:next -->\n([\s\S]*?)<!-- \/sync:next -->/)?.[1]?.trim();

/** The rows of the tables in one: what, how many there are, how many of them are new, and words. */
const rowsOf = (section: string) =>
  [
    ...section
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .matchAll(/^\| ([^|]+) \| ([\d,]+) \| ([\d,]*) \| ([^|]+) \|$/gm),
  ].map(([, what = "", all, added, words = ""]) => ({
    what,
    all: numbers(all)[0] ?? 0,
    added: numbers(added)[0] ?? 0,
    words,
  }));

/** Where a page's Markdown links and its src and href attributes point. */
const targets = (text: string) =>
  [...text.matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)].map(
    ([, markdown, attribute]) => markdown ?? attribute ?? "",
  );

/** The file of this repo that a link leads to, and the section it names. Undefined for a link elsewhere. */
function ownTarget(page: string, target: string): { file: string; section?: string } | undefined {
  const [path = "", section] = target.split("#");
  if (path === "") return { file: page, section };
  if (path === github) return { file: "README.md", section };
  const guide = guideList.find(({ slug }) => path === `${site}${guideHref(slug)}`);
  if (guide) return { file: `apps/docs/src/guides/${guide.slug}.tsx`, section };
  if (path.startsWith(`${github}/wiki/`))
    return { file: `wiki/${path.slice(`${github}/wiki/`.length)}.md`, section };
  const file = path.match(`^${github}/(?:blob|tree)/main/(.+)$`)?.[1];
  if (file) return { file, section };
  if (/^(?:https?:|mailto:)/.test(path)) return undefined;
  return { file: `${dirname(page)}/${path}${page.startsWith("wiki/") ? ".md" : ""}`, section };
}

/** The names of a drawing's icons, one for each style. */
const iconNames = (id: string) => styles.map((style) => componentName(id, style));
const icons = new Map(drawingIds().map((id) => [id, iconNames(id)]));
const everyIcon = new Set([...icons.values()].flat());

/** What a page's code imports from the package: each name, with the path that it comes from. */
const imports = (text: string) =>
  [...text.matchAll(/^import (?:type )?\{([^}]*)\} from "(glowyx-ui[^"]*)";/gm)].flatMap(
    ([, list = "", from = ""]) =>
      list
        .split(",")
        .map((name) => name.trim())
        .filter(Boolean)
        .map((name) => ({ name, from })),
  );

/** The sections a link can name: Markdown headings, the way GitHub turns them into anchors, and the ids of a docs page. */
const sections = (text: string) => [
  ...[...text.matchAll(/^#+ (.+)$/gm)].map(([, title = ""]) =>
    title
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s/g, "-"),
  ),
  ...[...text.matchAll(/\bid(?:=|: )"([\w-]+)"/g)].map(([, id = ""]) => id),
];

describe("the front pages", () => {
  // `npm run sync` writes the lists and the counts, and scripts/sync tests what it writes. These rules
  // are for what people write around them.
  it.each(pages)("%s links to pages that the site has", (page) => {
    const there = allPages(items).filter(({ soon }) => !soon);
    const known = new Set(there.map(({ path }) => `${site}${path}`));
    const linked = targets(read(page))
      .filter((to) => new URL(to, "https://github.com").origin === site)
      .map((to) => to.replace(/#.*$/, ""));
    expect(linked.filter((to) => !known.has(to))).toEqual([]);
  });

  it("the catalogue links every piece", () => {
    const linked = new Set(targets(read("wiki/Component-Catalogue.md")));
    expect(pieces.length).toBeGreaterThan(0);
    expect(pieces.filter((item) => !linked.has(`${site}${itemHref(item)}`))).toEqual([]);
  });

  it.each(["README.md", "packages/ui/README.md"])("%s counts every group", (page) => {
    const text = read(page).replaceAll("&nbsp;", " ").replaceAll("**", "");
    const { typography, themes, ...others } = counts.categories;
    const groups = [
      ...Object.entries(others).map(
        ([category, count]) => [categories[category as keyof typeof others], count] as const,
      ),
      ["Themes and styles", themes],
      // Among so many fonts nobody would find the rest of Typography.
      [categories.typography, typography - counts.kinds.font],
      ["Fonts and pairings", counts.kinds.font],
    ] as const;
    for (const [title, count] of groups) {
      const group = `${title} (${count})`;
      expect(text.includes(group), group).toBe(count > 0);
    }
  });

  // The roadmap says what each release held, which stays true when the library grows. So its numbers
  // are checked against its own lists, not against today's components.
  it("the roadmap's numbers for the first version fit what it lists", () => {
    const parts = [...firstVersion.matchAll(/^- \*\*(\d+) ([\w ]+):\*\* (.+)$/gm)];
    const total = sum(parts.map(([, count]) => Number(count)));
    expect(total).toBe(Number(firstVersion.match(/(\d+) components\b/)?.[1]));
    const released = pieces.map(({ title }) => title);
    for (const kind of ["charts", "animated effects"]) {
      const [, count, , list] = parts.find((part) => part[2] === kind) ?? [];
      expect(names(list).length, kind).toBe(Number(count));
      expect(names(list).filter((name) => !released.includes(name))).toEqual([]);
    }
  });

  it("the roadmap's numbers for each later version fit each other, and the version before it", () => {
    expect(laterVersions.length).toBeGreaterThan(0);
    let before = Number(firstVersion.match(/(\d+) components\b/)?.[1]);
    // A branch where nothing is new says in a sentence how far the next version is, without its tables.
    const next = readySoFar?.includes("\n| In ") ? [readySoFar] : [];
    for (const section of [...laterVersions, ...next]) {
      const [heading = ""] = section.split("\n");
      // One that only fixes things has nothing to count, and lists them.
      if (/: fixes$/.test(heading)) {
        expect(section.match(/^- \*\*/gm)?.length, heading).toBeGreaterThan(0);
        continue;
      }
      const [things = [], groups = []] = section.split("\n| Group |").map(rowsOf);
      expect(things.length, heading).toBeGreaterThan(0);
      expect([...things, ...groups].filter(({ all, added }) => added > all)).toEqual([]);

      const row = (what: string) => things.find((row) => row.what === what);
      const iconRow = row("Icons");
      if (iconRow) {
        const [each = 0] = numbers(iconRow.words);
        expect(names(iconRow.words.split(": ")[1]), heading).toHaveLength(each);
      }
      for (const what of ["Fonts", "Ready-made styles"]) {
        expect(sum(numbers(row(what)?.words)), `${heading}: ${what}`).toBe(row(what)?.all ?? 0);
      }

      const drawn = row("Components, charts, effects and animated icons");
      if (!drawn) continue;
      const [, from, to] = heading.match(/: from ([\d,]+) components to ([\d,]+)$/) ?? [];
      if (section !== readySoFar)
        expect([...numbers(from), ...numbers(to)], heading).toEqual([before, drawn.all]);
      before = drawn.all;
      expect(sum(groups.map(({ added }) => added)), heading).toBe(drawn.added);
      if (section.includes(" by group</summary>")) {
        expect(sum(groups.map(({ all }) => all)), heading).toBe(drawn.all);
      }
      for (const { what, added, words } of groups) {
        expect(new Set(words.split(", ")).size, `${heading}: ${what}`).toBe(Math.min(added, 6));
      }
    }
  });

  it("the roadmap has one place for the version that is being built", () => {
    expect(read("ROADMAP.md").match(/<!-- sync:next -->/g)).toHaveLength(1);
  });

  it("the roadmap plans nothing that is there already", () => {
    const lists = [...plans.matchAll(/^- \[ \] .+ among them (.+)\.$/gm)];
    const planned = lists
      .flatMap(([, list]) => names(list))
      .map((name) => name.replace(/^an? /, ""));
    expect(planned.length).toBeGreaterThan(1);
    const there = pieces.map(({ title }) => title.toLowerCase());
    expect(planned.filter((name) => there.includes(name))).toEqual([]);
  });

  // Sync drops what is there. What a piece is called on the plan alone would stay on it for good.
  it("the roadmap names nothing twice, whether it is there or still to come", () => {
    const toCome = [...plans.matchAll(/<!-- sync:plan-[\d.]+ -->([\s\S]*?)<!-- \/sync:plan-/g)]
      .flatMap(([, part = ""]) => [...part.matchAll(/^(?:- \*\*[^*]+:\*\* )?(\w.*, .*)$/gm)])
      .flatMap(([, list = ""]) => list.split(", "));
    expect(toCome.length).toBeGreaterThan(1);
    const there = new Set(pieces.map(({ title }) => title));
    expect(toCome.filter((name) => there.has(name))).toEqual([]);
    expect(toCome.filter((name, i) => toCome.indexOf(name) !== i)).toEqual([]);
  });

  it("the roadmap has a place for the pieces of every version that has some, and a page for each", () => {
    const planned = readdirSync(join(repo, "docs", "roadmap")).filter((file) => /^\d/.test(file));
    const isToCome = (file: string) => read(`docs/roadmap/${file}`).includes("# What comes in");
    const marks = [...plans.matchAll(/<!-- sync:plan-([\d.]+) -->/g)].map(([, own]) => `${own}.md`);
    expect(marks).toEqual(planned.filter(isToCome));
  });

  it.each(["README.md", "packages/ui/README.md", "wiki/Home.md"])(
    "%s says how many components there are, and how many with their variants",
    (page) => {
      const number = (value: number) => value.toLocaleString("en-US");
      expect(read(page)).toContain(`-->${number(counts.components)} components<!--`);
      expect(read(page)).toContain(`-->${number(counts.looks)} components and variants<!--`);
    },
  );

  // A count that somebody writes is wrong as soon as the next piece is in.
  it.each(pages.filter((page) => !/roadmap/i.test(page)))(
    "%s has no count but those that sync writes",
    (page) => {
      const text = read(page).replace(/<!-- sync:([\w-]+) -->[\s\S]*?<!-- \/sync:\1 -->/g, "");
      const claims =
        /\b\d[\d,]*\+? (?:[a-z]+ ){0,2}(?:components|charts|effects|icons|hooks|templates|blocks|themes|fonts|variants)\b/gi;
      expect(text.match(claims) ?? []).toEqual([]);
    },
  );

  it.each(pages)("%s links to files and sections that exist", (page) => {
    const broken = targets(read(page)).filter((target) => {
      const own = ownTarget(page, target);
      // Changesets writes the changelog when a release is prepared.
      if (!own || own.file === "packages/ui/CHANGELOG.md") return false;
      if (!existsSync(join(repo, own.file))) return true;
      return own.section !== undefined && !sections(read(own.file)).includes(own.section);
    });
    expect(broken).toEqual([]);
  });

  // The page takes such a link on to the new place, but by a detour.
  it.each([...pages, "docs/releasing.md"])("%s links to a guide, not to where it was", (page) => {
    const old = Object.keys(movedSections).map((id) => `${site}/docs/getting-started/#${id}`);
    expect(targets(read(page)).filter((to) => old.includes(to))).toEqual([]);
  });

  it.each(["README.md", "wiki/Component-Catalogue.md"])(
    "%s warns beside the dashboard's command",
    (page) => {
      const lines = read(page).split("\n");
      const command = lines.find((line) => line.includes("/r/analytics-dashboard.json"));
      expect(command).toContain(
        "asks before it replaces files of the same names from shadcn/ui: the dashboard needs ours.",
      );
    },
  );

  it.each(["README.md", "packages/ui/README.md", "wiki/Design-Principles.md"])(
    "%s says to style the states too",
    (page) => expect(read(page)).toContain("`.mine:hover`"),
  );

  it.each(pages)("%s names registry items that exist", (page) => {
    const named = [...read(page).matchAll(/\/r\/([\w-]+)\.json|\/docs\/blocks\/([\w-]+)\//g)].map(
      ([, item, block]) => item ?? block ?? "",
    );
    expect(named.filter((name) => name !== "registry" && !registryItems.has(name))).toEqual([]);
  });

  it.each(pages)("%s imports only what the package exports", (page) => {
    const known = ({ name, from }: { name: string; from: string }) => {
      if (from === "glowyx-ui/icons") return everyIcon.has(name);
      const drawing = from.match(/^glowyx-ui\/icons\/(.+)$/)?.[1];
      return drawing ? icons.get(drawing)?.includes(name) : exported.has(name);
    };
    expect(imports(read(page)).filter((each) => !known(each))).toEqual([]);
  });

  it.each(["README.md", "packages/ui/README.md"])("%s names icons that exist", (page) => {
    const text = read(page);
    expect(imports(text).some(({ from }) => from.startsWith("glowyx-ui/icons"))).toBe(true);
    const named = [...text.matchAll(/`([A-Z]\w*Icon)`/g)].map(([, name = ""]) => name);
    expect(named.filter((name) => !everyIcon.has(name))).toEqual([]);
  });

  it.each(pages)("%s names paths that the package has", (page) => {
    const { exports } = JSON.parse(read("packages/ui/package.json")) as { exports: object };
    const known = (path: string) =>
      `./${path}` in exports || (path.startsWith("icons/") && icons.has(path.slice(6)));
    const paths = [
      ...read(page).matchAll(/(?<![\w.-]\/)\bglowyx-ui\/([a-z][\w./-]*)(?=["`])/g),
    ].map(([, path = ""]) => path);
    expect(paths.filter((path) => !known(path))).toEqual([]);
  });

  it("README.md copies every component that the example on the copied files imports", () => {
    const text = read("README.md");
    const copied = [...text.matchAll(/^npx shadcn@latest add .+\/r\/([\w-]+)\.json$/gm)].map(
      ([, name]) => name,
    );
    const imported = [...text.matchAll(/from "@\/components\/ui\/([\w-]+)"/g)].map(
      ([, name]) => name,
    );
    expect(imported.length).toBeGreaterThan(0);
    expect(copied.sort()).toEqual(imported.sort());
  });

  it("the guide to adding a piece makes one that isn't there yet, so that its commands run", () => {
    const [, id = ""] =
      /npm run new -- component ([\w-]+)/.exec(read("docs/adding-a-piece.md")) ?? [];
    expect(id).not.toBe("");
    expect(items.map((item) => item.id)).not.toContain(id);
  });

  it("the package README has absolute links only: npm shows it outside the repo", () => {
    const relative = targets(read("packages/ui/README.md")).filter((to) => !/^https:/.test(to));
    expect(relative).toEqual([]);
  });

  it("both READMEs and Getting started give a new app the same stylesheets", () => {
    const stylesheets = (text: string) =>
      [...text.matchAll(/```css\n([\s\S]*?)\n```/g)].map(([, css = ""]) => css);
    const given = stylesheets(read("README.md"));
    expect(given).toHaveLength(2);
    expect(given[1]).toContain("@custom-variant dark");
    expect(stylesheets(read("packages/ui/README.md"))).toEqual(given);
    const guide = read("apps/docs/src/guides/getting-started.tsx").replaceAll("\\n", "\n");
    expect(given.filter((css) => !guide.includes(css))).toEqual([]);
  });

  it("the package README and the guide to Next.js give the same config", () => {
    const [config = ""] = read("packages/ui/README.md").split("```ts\n").slice(1);
    const lines = config.split("\n```")[0] ?? "";
    expect(lines).toContain('"glowyx-ui"');
    expect(readSnippet("next-config.ts").trim()).toBe(lines);
  });

  it("README.md gives the install command before its first heading", () => {
    expect(read("README.md").split(/^## /m)[0]).toContain("```bash\nnpm install glowyx-ui\n```");
  });

  it.each(["README.md", "packages/ui/README.md", "apps/docs/src/guides/getting-started.tsx"])(
    "%s says to import styles.css above the reader's own stylesheet",
    (page) => {
      expect(read(page).replace(/\s+/g, " ")).toContain("above your own stylesheet");
    },
  );

  it.each([
    "README.md",
    "packages/ui/README.md",
    "apps/docs/src/guides/getting-started.tsx",
    ".changeset/first-release.md",
  ])("%s names the oldest browsers", (page) => {
    // Tailwind CSS v4's own, whose CSS ours is. What Base UI supports is no newer.
    if (!existsSync(join(repo, page))) return; // The note goes into the changelog at a release.
    expect(read(page).replace(/\s+/g, " ")).toContain(
      "Chrome and Edge 111, Safari 16.4 and Firefox 128",
    );
  });

  it.each(["packages/ui/README.md", "apps/docs/src/guides/nextjs.tsx", "wiki/FAQ.md"])(
    "%s says the same of Next.js with webpack",
    (page) => {
      expect(read(page).replace(/\s+/g, " ")).toContain(
        "a server component that imports an interactive component, such as Button, sends every component to the browser",
      );
    },
  );

  // Nothing at the moment. A sentence such as "MUI has a rating, which Glowyx UI doesn't" is out of date
  // as soon as the piece is there.
  it.each(pages)("%s says that others have only what the library still lacks", (page) => {
    const there = new Set(pieces.map(({ title }) => title.toLowerCase()));
    const lacks = [...read(page).matchAll(/ has ([^.]+), which Glowyx UI doesn't/g)];
    const lacking = lacks.flatMap(([, list]) => names(list));
    expect(lacking.filter((name) => there.has(name.replace(/^an? /, "")))).toEqual([]);
  });

  // A new Next.js app has Tailwind CSS set up for Turbopack only.
  it.each(["packages/ui/README.md", "apps/docs/src/guides/nextjs.tsx", "wiki/FAQ.md"])(
    "%s says what Tailwind CSS needs with webpack",
    (page) => {
      const text = read(page);
      expect(text).toContain("@tailwindcss/postcss");
      expect(text).toContain("postcss.config.mjs");
    },
  );

  it.each(pages)("%s names npm scripts that exist", (page) => {
    const { scripts } = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
    const named = [...read(page).matchAll(/npm run ([\w:]+)/g)].map(([, script = ""]) => script);
    expect(named.filter((script) => !(script in scripts))).toEqual([]);
  });
});

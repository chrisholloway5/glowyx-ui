import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { componentDocs } from "./components";

/** What people read before they reach the docs: the two READMEs, the contributor files and the wiki. */

const repo = join(import.meta.dirname, "..", "..", "..", "..");
const read = (path: string) => readFileSync(join(repo, path), "utf8");
const pages = [
  "README.md",
  "packages/ui/README.md",
  "CONTRIBUTING.md",
  "SECURITY.md",
  "SUPPORT.md",
  ...readdirSync(join(repo, "wiki"))
    .filter((file) => file.endsWith(".md"))
    .map((file) => `wiki/${file}`),
];

const site = "https://glowyx-ui.com";
const github = "https://github.com/chrisholloway5/glowyx-ui";

const registry = (JSON.parse(read("registry.json")) as { items: { name: string; type: string }[] })
  .items;

const components: { title: string; slug: string; category: string }[] = componentDocs;
const items = new Set(registry.map(({ name }) => name));
const effects = components.filter(({ category }) => category.endsWith("-effects"));
const charts = components.filter(({ category }) => category === "charts");
const core = components.length - effects.length - charts.length;

/** The groups that both READMEs list the components in. */
const groups: [string, { title: string; slug: string }[]][] = [
  ["Forms and inputs", components.filter(({ category }) => category === "forms")],
  ["Data display", components.filter(({ category }) => category === "data-display")],
  ["Overlays and feedback", components.filter(({ category }) => category === "overlays")],
  ["Navigation and layout", components.filter(({ category }) => category === "navigation")],
  ["Charts", charts],
  ["Effects", effects],
];

/** The numbers in a text: "1,245 drawings, each in 5 styles" has two. */
const numbers = (text = "") =>
  (text.match(/\d[\d,]*/g) ?? []).map((digits) => Number(digits.replaceAll(",", "")));

/** What the catalogue names under the next release, by group. None of it has a docs page yet. */
const coming = [
  ...(read("wiki/Component-Catalogue.md").split(/^## Coming in /m)[1] ?? "").matchAll(
    /^- \*\*([\w ]+)\*\* \((\d+)\): (.+)$/gm,
  ),
].map(([, group = "", count, list = ""]) => ({
  group,
  count: Number(count),
  names: list.split(" · "),
}));
const newHooks = coming.find(({ group }) => group === "Hooks")?.names ?? [];
const newGroups = coming.filter(({ group }) => group !== "Hooks");
const newNames = newGroups.flatMap(({ names }) => names);

/** The roadmap's sections on the two releases. */
const [, firstRelease = "", rest = ""] = read("wiki/Roadmap.md").split(/^## (?=0\.)/m);
const nextRelease = rest.split(/^## /m)[0] ?? "";

/** The roadmap's table of what the next release holds: how many, and the numbers in the words beside it. */
const holds = new Map(
  [...nextRelease.matchAll(/^\| ([^|]+) \| ([\d,]+) \| ([^|]+) \|$/gm)].map(
    ([, what = "", count, words]) => [what, { count: numbers(count)[0], parts: numbers(words) }],
  ),
);
const [drawings] = holds.get("Icons")?.parts ?? [];
const [typefaces] = holds.get("Fonts")?.parts ?? [];

const pageLink = ({ title, slug }: { title: string; slug: string }) =>
  `[${title}](${site}/docs/components/${slug}/)`;

/** The links to component pages in a text, once each, in alphabetical order. */
function componentLinks(text: string): string[] {
  const links = text.match(/\[[^\]]+\]\([^)]*\/docs\/components\/[^)]*\)/g) ?? [];
  return [...new Set(links)].sort();
}

/** The names in "One, Two and Three." */
const names = (list = "") => list.replace(/\.$/, "").split(/, | and /);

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
  if (path === `${site}/docs/getting-started/`)
    return { file: "apps/docs/src/app/docs/getting-started/page.tsx", section };
  if (path.startsWith(`${github}/wiki/`))
    return { file: `wiki/${path.slice(`${github}/wiki/`.length)}.md`, section };
  const file = path.match(`^${github}/(?:blob|tree)/main/(.+)$`)?.[1];
  if (file) return { file, section };
  if (/^(?:https?:|mailto:)/.test(path)) return undefined;
  return { file: `${dirname(page)}/${path}${page.startsWith("wiki/") ? ".md" : ""}`, section };
}

/** The sections a link can name: Markdown headings, the way GitHub turns them into anchors, and the ids of a docs page. */
const sections = (text: string) => [
  ...[...text.matchAll(/^#+ (.+)$/gm)].map(([, title = ""]) =>
    title
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s/g, "-"),
  ),
  ...[...text.matchAll(/\bid="([\w-]+)"/g)].map(([, id = ""]) => id),
];

describe("the front pages", () => {
  it.each(["README.md", "wiki/Component-Catalogue.md"])(
    "%s links every component to its docs page, and nothing else",
    (page) => {
      expect(componentLinks(read(page))).toEqual(components.map(pageLink).sort());
    },
  );

  it.each(groups)("README.md links and counts the components under %s", (name, own) => {
    const row = read("README.md").match(`\\| ${name}(?: |&nbsp;)\\((\\d+)\\) \\|(.*)\\|`);
    expect(componentLinks(row?.[2] ?? "")).toEqual(own.map(pageLink).sort());
    expect(Number(row?.[1])).toBe(own.length);
  });

  it.each(groups)("the package README names the components under %s", (name, own) => {
    const line = read("packages/ui/README.md").match(`\\*\\*${name}:\\*\\* (.+)`);
    expect((line?.[1] ?? "").split(", ").sort()).toEqual(own.map(({ title }) => title).sort());
  });

  it("the catalogue names what is new in the next release once, counts it, and has nothing that is out", () => {
    expect(newNames.length).toBeGreaterThan(0);
    expect(newHooks.length).toBeGreaterThan(0);
    for (const { group, count, names } of coming) expect(names.length, group).toBe(count);
    const all = [...newNames, ...newHooks];
    expect(all.filter((name, place) => all.indexOf(name) !== place)).toEqual([]);
    const out = [
      ...components.map(({ title }) => title),
      ...(read("packages/ui/src/index.ts").match(/\buse[A-Z]\w+/g) ?? []),
    ];
    expect(all.filter((name) => out.includes(name))).toEqual([]);
  });

  // The roadmap says what each release held, which stays true when the library grows. So its numbers
  // are checked against its own lists, not against today's components.
  it("the roadmap's numbers for the first release fit what it lists", () => {
    const parts = [...firstRelease.matchAll(/^- \*\*(\d+) ([\w ]+):\*\* (.+)$/gm)];
    const total = parts.reduce((sum, [, count]) => sum + Number(count), 0);
    expect(total).toBe(Number(firstRelease.match(/(\d+) components\b/)?.[1]));
    const released = components.map(({ title }) => title);
    for (const kind of ["charts", "animated effects"]) {
      const [, count, , list] = parts.find((part) => part[2] === kind) ?? [];
      expect(names(list).length, kind).toBe(Number(count));
      expect(names(list).filter((name) => !released.includes(name))).toEqual([]);
    }
  });

  // What the next release adds isn't here yet. So its numbers are checked against each other, against
  // the names in the catalogue, and against what is out.
  it("the roadmap counts the next release group by group, as the catalogue names it", () => {
    const rows = [...nextRelease.matchAll(/^\| ([^|]+) \| (\d+) \| (\d+) \| ([^|]+) \|$/gm)];
    expect(rows.map(([, group]) => group)).toEqual(newGroups.map(({ group }) => group));
    rows.forEach(([, group, , added, some = ""], place) => {
      const named = newGroups[place]?.names ?? [];
      expect(Number(added), group).toBe(named.length);
      expect(some.split(", ").filter((name) => !named.includes(name))).toEqual([]);
    });
    const total = rows.reduce((sum, [, , all]) => sum + Number(all), 0);
    expect(total - newNames.length).toBe(components.length);
    expect(numbers(nextRelease.match(/ from (.+)/)?.[1])).toEqual([components.length, total]);
    expect(nextRelease).toContain(`The ${total} by group:`);
    expect(holds.get("Components, charts, effects and animated icons")).toEqual({
      count: total,
      parts: [newNames.length, components.length],
    });
  });

  it("the roadmap's other numbers for the next release add up", () => {
    const sum = (parts: number[]) => parts.reduce((total, part) => total + part, 0);
    for (const what of ["Hooks", "Fonts", "Ready-made styles"]) {
      const { count, parts = [] } = holds.get(what) ?? {};
      expect(parts.length, what).toBeGreaterThan(1);
      expect(sum(parts), what).toBe(count);
    }
    expect(holds.get("Hooks")?.parts[0]).toBe(newHooks.length);
    const { count, parts: [, styles = 0] = [] } = holds.get("Icons") ?? {};
    expect(names(nextRelease.match(/ styles: ([^|]+) \|/)?.[1]).length).toBe(styles);
    expect((drawings ?? 0) * styles).toBe(count);
  });

  it.each(["README.md", "packages/ui/README.md", "wiki/Home.md"])(
    "%s says how many components there are",
    (page) => {
      const totals = [...read(page).matchAll(/(\d+) components\b/g)].map(([, count]) => count);
      expect(totals).toContain(String(components.length));
    },
  );

  it.each([...pages.filter((page) => page !== "wiki/Roadmap.md"), "docs/visibility-plan.md"])(
    "%s states no other count",
    (page) => {
      const text = read(page);
      const facts: [RegExp, number | undefined][] = [
        [/(\d+) (?:React )?components\b/g, components.length],
        [/(\d+) core components\b/g, core],
        [/(\d+) charts\b/g, charts.length],
        [/(\d+) (?:animated )?effects\b/g, effects.length],
        [/(\d+) more components\b/g, newNames.length],
        [/(\d+) more hooks\b/g, newHooks.length],
        [/([\d,]+) icons\b/g, drawings],
        [/([\d,]+) typefaces\b/g, typefaces],
      ];
      for (const [claim, count] of facts)
        for (const [words, digits] of text.matchAll(claim))
          expect(numbers(digits), words).toEqual([count]);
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

  it.each(pages)("%s names registry items that exist", (page) => {
    const named = [...read(page).matchAll(/\/r\/([\w-]+)\.json|\/docs\/blocks\/([\w-]+)\//g)].map(
      ([, item, block]) => item ?? block ?? "",
    );
    expect(named.filter((name) => name !== "registry" && !items.has(name))).toEqual([]);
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
    const guide = read("apps/docs/src/app/docs/getting-started/page.tsx").replaceAll("\\n", "\n");
    expect(given.filter((css) => !guide.includes(css))).toEqual([]);
  });

  it("the package README and Getting started give the same Next.js config", () => {
    const [config = ""] = read("packages/ui/README.md").split("```ts\n").slice(1);
    const lines = config.split("\n```")[0] ?? "";
    expect(lines).toContain('"glowyx-ui"');
    expect(read("apps/docs/src/app/docs/getting-started/page.tsx")).toContain(lines);
  });

  it("README.md gives the install command before its first heading", () => {
    expect(read("README.md").split(/^## /m)[0]).toContain("```bash\nnpm install glowyx-ui\n```");
  });

  it.each([
    "README.md",
    "packages/ui/README.md",
    "apps/docs/src/app/docs/getting-started/page.tsx",
  ])("%s says to import styles.css above the reader's own stylesheet", (page) => {
    expect(read(page).replace(/\s+/g, " ")).toContain("above your own stylesheet");
  });

  it.each([
    "README.md",
    "packages/ui/README.md",
    "apps/docs/src/app/docs/getting-started/page.tsx",
    ".changeset/first-release.md",
  ])("%s names the oldest browsers", (page) => {
    // Tailwind CSS v4's own, whose CSS ours is. What Base UI supports is no newer.
    if (!existsSync(join(repo, page))) return; // The note goes into the changelog at a release.
    expect(read(page).replace(/\s+/g, " ")).toContain(
      "Chrome and Edge 111, Safari 16.4 and Firefox 128",
    );
  });

  it.each([
    "packages/ui/README.md",
    "apps/docs/src/app/docs/getting-started/page.tsx",
    "wiki/FAQ.md",
  ])("%s says the same of Next.js with webpack", (page) => {
    expect(read(page).replace(/\s+/g, " ")).toContain(
      "a server component that imports an interactive component, such as Button, sends every component to the browser",
    );
  });

  // A new Next.js app has Tailwind CSS set up for Turbopack only.
  it.each([
    "packages/ui/README.md",
    "apps/docs/src/app/docs/getting-started/page.tsx",
    "wiki/FAQ.md",
  ])("%s says what Tailwind CSS needs with webpack", (page) => {
    const text = read(page);
    expect(text).toContain("@tailwindcss/postcss");
    expect(text).toContain("postcss.config.mjs");
  });

  it.each(pages)("%s names npm scripts that exist", (page) => {
    const { scripts } = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
    const named = [...read(page).matchAll(/npm run ([\w:]+)/g)].map(([, script = ""]) => script);
    expect(named.filter((script) => !(script in scripts))).toEqual([]);
  });
});

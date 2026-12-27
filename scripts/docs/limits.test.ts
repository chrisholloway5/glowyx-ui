import { randomBytes } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { loadLibrary } from "../items/library.ts";
import { withoutData } from "./data-once.ts";
import {
  asMarkdown,
  asText,
  byPage,
  chunkWith,
  exceptions,
  judge,
  kindOf,
  limits,
  type Page,
  scriptWeight,
  show,
  showsFile,
  type Weights,
  weigh,
} from "./limits.ts";
import { foldersBeside } from "./other-addresses.ts";

const items = [
  { kind: "component", id: "button", variants: null },
  { kind: "hook", id: "use-hover" },
  { kind: "theme", id: "theme-sea" },
  { kind: "block", id: "shop-home" },
  { kind: "template", id: "shop" },
  { kind: "lib", id: "look" },
] as unknown as Item[];

let out: string;
beforeEach(async () => {
  out = await mkdtemp(join(tmpdir(), "glowyx-weights-"));
});
afterEach(() => rm(out, { recursive: true, force: true }));

async function put(path: string, body: string): Promise<void> {
  await mkdir(join(out, path, ".."), { recursive: true });
  await writeFile(join(out, path), body);
}
/** Text that gzip can make no shorter than this. */
const heavy = (bytes: number) => randomBytes(bytes).toString("base64");

it("knows a page's kind by its address", () => {
  const known = byPage(items);
  const kinds = [
    "index.html",
    "docs/components/button/index.html",
    "docs/hooks/use-hover/index.html",
    "docs/themes/theme-sea/index.html",
    "docs/blocks/shop-home/index.html",
    "blocks/shop-home/index.html",
    "docs/templates/shop/index.html",
    "docs/templates/index.html",
    // A site of its own, held by its own tests.
    "templates/shop/index.html",
    "docs/components/index.html",
    "docs/categories/forms/index.html",
    "docs/helpers/index.html",
    "docs/icons/arrows/index.html",
    "docs/dark-mode/index.html",
    "theme/index.html",
    "changelog/0-2-0/index.html",
  ].map((path) => kindOf(path, known));
  expect(kinds).toEqual([
    "landing",
    "drawn",
    "plain",
    "plain",
    "template",
    "alone",
    "whole",
    "list",
    undefined,
    "list",
    "list",
    "list",
    "icons",
    "guide",
    "tool",
    "changelog",
  ]);
});

describe("scriptWeight", () => {
  it("counts each script once, and only those that come with the page", async () => {
    await put("_next/static/a.js", heavy(4000));
    await put("_next/static/b.js", heavy(2000));
    await put("_next/static/old.js", heavy(9000));
    const html =
      '<script src="/glowyx-ui/_next/static/a.js?v=1" async=""></script>' +
      '<link rel="preload" as="script" fetchPriority="low" href="/glowyx-ui/_next/static/a.js"/>' +
      '<link href="/glowyx-ui/_next/static/b.js" as="script" rel="preload"/>' +
      '<link rel="preload" as="font" href="/glowyx-ui/_next/static/font.woff2"/>' +
      '<script src="/glowyx-ui/_next/static/old.js" noModule=""></script>' +
      '<script>self.push("/_next/static/late.js")</script>';
    const [both, a, b] = await Promise.all([
      scriptWeight(html, out),
      scriptWeight('<script src="/_next/static/a.js"></script>', out),
      scriptWeight('<script src="/_next/static/b.js"></script>', out),
    ]);
    expect(a).toBeGreaterThan(4000);
    expect(both).toBe(a + b);
  });

  it("takes no missing file for one that weighs nothing", async () => {
    await expect(scriptWeight('<script src="/_next/gone.js"></script>', out)).rejects.toThrow(
      "gone.js",
    );
  });
});

it("finds the one chunk that has these words", async () => {
  await put("_next/static/chunks/a.js", "Reorder every month");
  await put("_next/static/chunks/b.js", "Type a name");
  await put("_next/static/c.js", "Type a name");
  expect(await chunkWith("every month", out)).toBe("_next/static/chunks/a.js");
  await expect(chunkWith("Nobody", out)).rejects.toThrow('0 chunks hold "Nobody"');
  await expect(chunkWith("Type", out)).rejects.toThrow('2 chunks hold "Type"');
});

it("tells a section's file on its page from a few lines to change", () => {
  const file = [
    'import { Button } from "@/components/ui/button";',
    'export function ShopHome({ title = "All bikes" }: Props) {',
    "  return <Button onClick={() => order(bike)}>Order this bike</Button>;",
    "}",
  ].join("\n");
  const coloured = file
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replace(/(import|export|return)/g, '<span class="k">$1</span>');
  expect(showsFile(`<pre>${coloured}</pre>`, file)).toBe(true);
  expect(showsFile(`<pre>${file.split("\n")[0]}</pre><h1>All bikes</h1>`, file)).toBe(false);
  expect(showsFile("<p>}</p>", "}")).toBe(false);
});

describe("judge", () => {
  const { script, html, gz, frame } = limits.drawn;
  const page = (path: string, weights: Partial<Page> = {}): Page => ({
    path,
    kind: "drawn",
    html: 100_000,
    data: 40_000,
    gz: 20_000,
    script: 200_000,
    ...weights,
  });
  /** Pages with little on them but the site's own frame. */
  const lightest = (weights?: Partial<Page>) =>
    Array.from({ length: 10 }, (_, i) => page(`docs/components/light-${i}/index.html`, weights));
  const weights = (more: Partial<Weights>): Weights => ({
    pages: [],
    files: new Map(),
    late: new Map(),
    problems: [],
    ...more,
  });

  it("says nothing of a site within its limits", () => {
    const { rows, problems } = judge(weights({ pages: [page("docs/components/a/index.html")] }));
    expect(problems).toEqual([]);
    expect(rows.every(({ state }) => state === "good")).toBe(true);
    expect(rows[0]).toMatchObject({ count: 1, sum: 200_000, average: 200_000, limit: script });
  });

  it("names each page that is over, and warns from 95%", () => {
    const { rows, problems } = judge(
      weights({
        pages: [
          page("docs/components/a/index.html", { script: script + 1 }),
          page("docs/components/b/index.html", { gz: 0.95 * gz }),
          page("docs/components/c/index.html", { html: 0.94 * html }),
          ...lightest(),
        ],
      }),
    );
    expect(problems).toEqual([
      `/docs/components/a/: ${show(script)} of script, gzipped, over ${show(script)}`,
    ]);
    expect(rows.slice(0, 3).map(({ state }) => state)).toEqual(["over", "good", "near"]);
    expect(rows[0]?.largest[0]).toEqual({ name: "/docs/components/a/", size: script + 1 });
  });

  it("holds a page that has a limit of its own to that, and no other page", () => {
    const own = exceptions["/docs/components/event-form/"]?.script ?? 0;
    const pages = (weight: number) => [
      page("docs/components/event-form/index.html", { script: weight }),
      page("docs/components/a/index.html", { script }),
      ...lightest(),
    ];
    const { rows, problems } = judge(weights({ pages: pages(own) }));
    expect(problems).toEqual([]);
    const title = "Component: script, gzipped";
    expect(rows.find((row) => row.title === title)).toMatchObject({ count: 11, limit: script });
    expect(
      rows.find((row) => row.title === `${title}, /docs/components/event-form/`),
    ).toMatchObject({ count: 1, limit: own, state: "near" });
    expect(judge(weights({ pages: pages(own + 1) })).problems).toEqual([
      `/docs/components/event-form/: ${show(own)} of script, gzipped, over ${show(own)}`,
    ]);
  });

  it("finds what has grown on every page, however heavy the pieces are that come", () => {
    const heavy = Array.from({ length: 90 }, (_, i) =>
      page(`docs/components/${i}/index.html`, {
        script: 0.9 * script,
        html: 0.9 * html,
        data: 500_000,
      }),
    );
    expect(judge(weights({ pages: [...heavy, ...lightest()] })).problems).toEqual([]);

    const grown = { script: frame.script + 1, html: frame.html + 1, data: frame.data + 1 };
    const { rows, problems } = judge(weights({ pages: [...heavy, ...lightest(grown)] }));
    expect(problems).toEqual([
      `Component: script, gzipped, of the ten lightest: ${show(frame.script)} on average, over ${show(frame.script)}`,
      `Component: HTML of the ten lightest: ${show(frame.html)} on average, over ${show(frame.html)}`,
      `Component: data for a link of the ten lightest: ${show(frame.data)} on average, over ${show(frame.data)}`,
    ]);
    const over = rows.filter(({ state }) => state === "over");
    expect(over.map(({ count, average }) => [count, average])).toEqual([
      [10, grown.script],
      [10, grown.html],
      [10, grown.data],
    ]);
  });

  it("adds up the lists of names, and holds each code file alone", () => {
    const { problems } = judge(
      weights({
        late: new Map([
          ["search/components.json", 60_000],
          ["search/fonts.json", 41_000],
          ["search/texts.json", 60_000],
          ["code/ours/a.json", 59_000],
          ["code/ours/b.json", 61_000],
        ]),
      }),
    );
    expect(problems).toEqual([
      "Search: all names: 101 kB together, gzipped, over 100 kB",
      "/code/ours/b.json: 61 kB gzipped, over 60 kB",
    ]);
  });

  it("holds the whole site against what GitHub Pages takes", () => {
    const files = new Map([
      ["docs/a.html", 830_000_000],
      ["fonts/a/a.woff2", 91_000_000],
      ["index.html", 20_000_000],
    ]);
    const { rows, problems } = judge(weights({ files }));
    expect(problems).toEqual([
      "Fonts to look at: 91 MB together, over 90 MB",
      "The whole site: 941 MB altogether, over 940 MB",
    ]);
    const all = rows.find(({ title }) => title === "Whole site, by folder");
    expect(all?.largest[0]).toEqual({ name: "/docs/", size: 830_000_000 });
    expect(rows.at(-1)).toMatchObject({ unit: "files", count: 3 });
  });

  it("holds each live template by itself: what its pages share, and a page on average", () => {
    const files = new Map([
      ["templates/shop/index.html", 200_000],
      ["templates/shop/_next/static/a.js", 9_000_000],
      ["templates/cafe/index.html", 500_000],
      ["templates/cafe/index.txt", 100_000],
      ["templates/cafe/menu/index.html", 150_000],
      ["templates/cafe/menu/index.txt", 50_000],
      ["templates/shop.zip", 9_000_000],
      ["templates/index.html", 9_000],
    ]);
    const { rows, problems } = judge(weights({ files }));
    expect(problems).toEqual([
      "/templates/shop/: 9 MB beside its pages, over 8 MB",
      "/templates/cafe/: 400 kB for a page, on average, over 350 kB",
    ]);
    const live = rows.filter(({ title }) => title.startsWith("Live template"));
    expect(live.map(({ count, state }) => [count, state])).toEqual([
      [2, "over"],
      [2, "over"],
    ]);
  });

  it("holds each address by itself, and fonts and live templates wherever they stand", () => {
    const files = new Map([
      ["docs/a.html", 700_000_000],
      ["templates/shop/index.html", 400],
    ]);
    const live = new Map([
      ["fonts/a/a.woff2", 91_000_000],
      ["templates/shop/index.html", 200_000],
      ["templates/shop/_next/static/a.js", 9_000_000],
      ["code/a.json", 700_000_000],
    ]);
    const { rows, problems } = judge(weights({ files, others: new Map([["live", live]]) }));
    // Together they are over 1.5 GB, and neither is over its own 940 MB.
    expect(problems).toEqual([
      "Fonts to look at: 91 MB together, over 90 MB",
      "/templates/shop/: 9 MB beside its pages, over 8 MB",
    ]);
    // The page that leads on isn't a second page of the template.
    expect(rows.find(({ title }) => title.startsWith("Live template"))?.count).toBe(1);
    const whole = rows.filter(({ title }) => /by folder|: files/.test(title));
    expect(whole.map(({ title, count }) => [title, count])).toEqual([
      ["Site without its other addresses, by folder", 2],
      ["Site without its other addresses: files", 2],
      ['Address "live", by folder', 4],
      ['Address "live": files', 4],
    ]);
    live.set("code/b.json", 150_000_000);
    expect(judge(weights({ files, others: new Map([["live", live]]) })).problems.at(-1)).toBe(
      'The address "live": 950.2 MB altogether, over 940 MB',
    );
  });

  it("lets a live template have as many pages as it needs", () => {
    const pages = Array.from({ length: 200 }, (_, at) => `templates/news/${at}/index.html`);
    const files = new Map(pages.map((path) => [path, 300_000]));
    expect(judge(weights({ files })).problems).toEqual([]);
  });

  it("prints a table for the terminal and one for a run's summary", () => {
    const { rows, problems } = judge(
      weights({ pages: [page("docs/components/a/index.html", { script: script + 10_000 })] }),
    );
    const [weight, most] = [show(script + 10_000), show(script)];
    expect(asText(rows)).toMatch(
      new RegExp(`^OVER: Component: script, gzipped +1 +${weight}`, "m"),
    );
    const summary = asMarkdown(rows, problems);
    expect(summary).toContain(
      `- **/docs/components/a/: ${weight} of script, gzipped, over ${most}**`,
    );
    expect(summary).toContain(
      `| **Component: script, gzipped (over)** | 1 | ${weight} | ${weight} |`,
    );
  });
});

it("gives a limit of its own only to a page there is, and only above its kind's", async () => {
  const known = byPage((await loadLibrary()).items);
  for (const [address, { why, ...own }] of Object.entries(exceptions)) {
    const path = `${address.slice(1)}index.html`;
    // A section's page alone is known by the one that the docs have about it.
    expect(known.has(path.replace(/^blocks\//, "docs/blocks/")), address).toBe(true);
    const usual = limits[kindOf(path, known) ?? "guide"];
    for (const key of ["script", "html", "gz"] as const) {
      if (own[key]) expect(own[key], `${address} ${key}`).toBeGreaterThan(usual[key]);
    }
    expect(why).not.toBe("");
  }
});

it("reads an export", async () => {
  await put("_next/a.js", heavy(3000));
  await put("index.html", '<title>Home</title><script src="/_next/a.js"></script>');
  await put("index.txt", "0:{}");
  await put("docs/index.html", '<meta http-equiv="refresh" content="0;url=/">');
  await put("docs/components/button/index.html", '<script src="/_next/gone.js"></script>');
  const line = 'export const shopHome = "All the bikes that we have in the shop";';
  await put("docs/blocks/shop-home/index.html", `<pre>${line}</pre>`);
  await put("search/components.json", "[]");
  const weights = await weigh(out, items, () => [line]);
  expect(weights.pages.map(({ path, kind }) => [path, kind])).toEqual([
    ["docs/blocks/shop-home/index.html", "template"],
    ["index.html", "landing"],
  ]);
  expect(weights.pages[1]?.script).toBeGreaterThan(3000);
  // The page's data, which a link to it fetches. The other page has none.
  expect(weights.pages.map(({ data }) => data)).toEqual([0, 4]);
  expect(weights.files.size).toBe(7);
  expect([...weights.late.keys()]).toEqual(["search/components.json"]);
  expect(weights.problems).toHaveLength(2);
  expect(weights.problems.join()).toMatch(/button.*gone\.js/);
  expect(weights.problems.join()).toContain("shop-home/index.html holds a file of the section");
});

it("counts the data that a page fetches as its own, so that no page gets lighter by it alone", async () => {
  const data = heavy(3000);
  const words = "<head><title>Home</title></head>";
  const part = `<script>self.__next_f.push(${JSON.stringify([1, data])})</script>`;
  await put("index.html", words + part);
  await put("index.txt", data);
  await put("theme/index.html", withoutData(words + part, data));
  await put("theme/index.txt", data);
  const [inside, apart] = (await weigh(out, items)).pages;
  expect([inside?.path, apart?.path]).toEqual(["index.html", "theme/index.html"]);
  // What differs is the script that fetches it.
  for (const key of ["html", "gz"] as const) {
    expect(apart?.[key]).toBeGreaterThan(inside?.[key] ?? 0);
    expect(apart?.[key]).toBeLessThan((inside?.[key] ?? 0) + 1_000);
  }
});

it("reads what the build has put beside the export for another address", async () => {
  const beside = `${out}-live`;
  await put("templates/shop/index.html", '<meta http-equiv="refresh" content="0;url=/">');
  await put("code/a/a.tsx.json", "[]");
  await mkdir(join(beside, "code/b"), { recursive: true });
  await writeFile(join(beside, "made.txt"), "1\n");
  await writeFile(join(beside, "code/b/b.tsx.json"), JSON.stringify(heavy(3000)));
  try {
    const places = foldersBeside(out);
    expect(places).toEqual([{ name: "live", out: beside }]);
    const { files, others, late } = await weigh(out, items, undefined, places);
    expect([...files.keys()].sort()).toEqual(["code/a/a.tsx.json", "templates/shop/index.html"]);
    expect([...(others?.get("live")?.keys() ?? [])].sort()).toEqual([
      "code/b/b.tsx.json",
      "made.txt",
    ]);
    expect(late.get("code/b/b.tsx.json")).toBeGreaterThan(3000);
    expect(late.has("code/a/a.tsx.json")).toBe(true);
  } finally {
    await rm(beside, { recursive: true, force: true });
  }
});

it("writes sizes as people read them", () => {
  expect([999, 90_096, 1_234_567, 850_000_000].map(show)).toEqual([
    "1 kB",
    "90.1 kB",
    "1.2 MB",
    "850 MB",
  ]);
});

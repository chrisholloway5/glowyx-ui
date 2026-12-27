import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { TemplateItem } from "../../apps/docs/src/content/item.ts";
import { loadLibrary } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { entry, folderOf as folder, shell } from "../items/made-up.ts";
import { writeFiles } from "../sync/files.ts";
import { byHand, lists, written } from "../sync/lists.ts";
import { Problems } from "../sync/problems.ts";
import { BASE, filesIn, isWritten, packagesIn, SHARED_FILES, sectionsOf } from "./files.ts";
import { templateProblems } from "./problems.ts";

const blocks = "apps/docs/src/blocks";
const site = "templates/shop";
const page = (path: string, ...sections: string[]) => ({ path, title: "T", does: "It.", sections });

const font = (id: string, dependency: string, more: object = {}) =>
  entry("font", id, {
    font: {
      family: id,
      import: id,
      variable: "--font-sans",
      fallback: "sans-serif",
      dependency,
      subsets: ["latin"],
      licence: "OFL-1.1",
      source: "https://fonts.example",
    },
    ...more,
  });

const shop = (more: object = {}) =>
  entry("template", "shop", {
    since: "1.0.0",
    pages: [page("/", "hero", "foot"), page("/goods/cup", "foot")],
    look: { pairing: "font-pairing-plain", settings: { brand: "teal", corners: "small" } },
    makeItYours: [{ text: "All." }],
    accessibility: "Good.",
    ...more,
  });

const files = {
  ...shell,
  ...font("font-inter", "@fontsource-variable/plain"),
  ...font("font-pairing-plain", "@fontsource-variable/plain", {
    pairing: { heading: "font-inter", body: "font-inter", mono: "font-inter" },
  }),
  ...entry("block", "hero"),
  ...entry("block", "foot"),
  [`${blocks}/hero/hero.tsx`]:
    'import { words } from "./hero-data";\n\nexport const Hero = () => words;\n',
  [`${blocks}/hero/hero-data.tsx`]: 'export const words = "Ours";\n',
  [`${blocks}/hero/hero-sample.ts`]: 'export const words = "Ours";\n',
  [`${blocks}/hero/hero.test.tsx`]: "// Stays here.\n",
  [`${blocks}/foot/foot.tsx`]: "export const Foot = () => null;\n",
  ...entry("lib", "feed"),
  "packages/ui/src/lib/feed.ts":
    'import { day } from "./days.js";\n\nexport const feed = () => day;\n',
  ...entry("lib", "days", { exports: ["day", "hour"] }),
  "packages/ui/src/lib/days.ts": "export const day = 24;\nexport const hour = 1;\n",
  ...entry("lib", "facts"),
  "packages/ui/src/components/ui/facts.tsx":
    'import { hour } from "../../lib/days.js";\nimport { day } from "../../lib/days.js";\n\nexport const Facts = () => day / hour;\n',
  ...shop({ libs: ["feed", "facts"] }),
  [`${site}/README.md`]: "# Shop\n",
  [`${site}/app/globals.css`]: '@import "tailwindcss";\n',
  [`${site}/app/icon.svg`]: "<svg/>\n",
  [`${site}/app/layout.tsx`]: 'import type { Metadata } from "next";\nimport sharp from "sharp";\n',
  [`${site}/app/(front)/page.tsx`]: 'export { default } from "../goods/[id]/page";\n',
  [`${site}/app/goods/[id]/page.tsx`]: "export default () => null;\n",
  [`${site}/content/site.ts`]: "export const site = {};\n",
  "scripts/docs/font-files.json": '{ "@fontsource-variable/plain": { "version": "5.1.0" } }',
  "package.json":
    '{ "devDependencies": { "sharp": "^0.34.0", "next": "^16.0.0", "react": "^19.0.0", "tailwindcss": "^4.0.0" } }',
  "packages/ui/package.json":
    '{ "name": "glowyx-ui", "version": "1.2.3", "exports": {}, "files": ["dist"] }',
};

/** The problems of the made-up library with some files changed, and those that are `null` taken away. */
async function problemsWith(changes: Readonly<Record<string, string | null>>): Promise<string[]> {
  const kept = Object.entries({ ...files, ...changes }).filter((each) => each[1] !== null);
  try {
    await lists(folder(Object.fromEntries(kept) as Record<string, string>));
    return [];
  } catch (error) {
    if (!(error instanceof Problems)) throw error;
    return error.message.split("\n").filter((line) => /shop|templates/.test(line));
  }
}

const root = folder(files);
const read = (path: string) => readFileSync(join(root, site, path), "utf8");
writeFiles((await lists(root)).outOfDate, root);

describe("sync of a template", () => {
  it("copies a section as it is, without its tests, and what all templates have", () => {
    expect(read("components/hero/hero.tsx")).toBe(files[`${blocks}/hero/hero.tsx`]);
    expect(existsSync(join(root, site, "components/hero/hero.test.tsx"))).toBe(false);
    expect(read("app/sitemap.ts")).toBe(
      readFileSync(join(repo, "scripts/templates/base/app/sitemap.ts"), "utf8"),
    );
  });

  it("gives it the code that the package doesn't hold, which takes the rest from the package", () => {
    expect(read("lib/feed.ts")).toBe(
      'import { day } from "glowyx-ui";\n\nexport const feed = () => day;\n',
    );
    expect(isWritten(`${site}/lib/feed.ts`, root)).toBe(true);
    expect(read("lib/facts.tsx")).toBe(
      'import { day, hour } from "glowyx-ui";\n\nexport const Facts = () => day / hour;\n',
    );
    expect(isWritten(`${site}/lib/facts.tsx`, root)).toBe(true);
    expect(isWritten(`${site}/lib/start.ts`, root)).toBe(false);
  });

  it.each([
    ["the words of a section", "hero-data.tsx"],
    ["what stands in for its server", "hero-sample.ts"],
  ])("writes %s once, and then leaves that alone", async (_, name) => {
    const own = join(root, site, "components/hero", name);
    expect(readFileSync(own, "utf8")).toBe('export const words = "Ours";\n');
    writeFileSync(own, 'export const words = "Theirs";\n');
    expect([...(await lists(root)).outOfDate.keys()]).toEqual([]);
    rmSync(own);
    expect([...(await lists(root)).outOfDate.keys()]).toEqual([`${site}/components/hero/${name}`]);
    writeFiles((await lists(root)).outOfDate, root);
  });

  it("follows a section when that changes", async () => {
    const source = join(root, blocks, "foot/foot.tsx");
    writeFileSync(source, "export const Foot = () => 1;\n");
    expect([...(await lists(root)).outOfDate.keys()]).toEqual([`${site}/components/foot/foot.tsx`]);
    writeFileSync(source, files[`${blocks}/foot/foot.tsx`] ?? "");
  });

  it("writes the look that the entry says", () => {
    expect(read("content/look.ts")).toContain('{ brand: "teal", corners: "small" }');
    const css = read("app/look.css");
    expect(css).toContain('@import "glowyx-ui/themes/preset-brand.css";');
    expect(css).toContain('@import "glowyx-ui/themes/preset-radius.css";');
    expect(css).toContain('@import "@fontsource-variable/plain";');
    expect(css).not.toContain("preset-density");
  });

  it("names beside the look where else the main colour stands", () => {
    const [, comment = ""] = /\/\*\*([\s\S]*?)\*\//.exec(read("content/look.ts")) ?? [];
    expect(comment).toContain("`colour` in content/, beside");
    expect(comment).toContain("app/icon.svg");
  });

  it("puts a font of the device in the place of one that is on its way, in the same size", () => {
    expect(read("app/look.css")).toContain('@import "./font-fallbacks.css";');
    expect(read("app/look.css")).toContain('"Inter Variable", "Inter Fallback", ');
    expect(read("app/font-fallbacks.css")).toContain('font-family: "Inter Fallback";');
  });

  it("names the packages that the files import, in the versions of this repository", () => {
    const { name, scripts, dependencies } = JSON.parse(read("package.json"));
    expect(name).toBe("shop");
    expect(scripts.build).toBe("glowyx-ui sources app/glowyx-ui.css && next build");
    expect(dependencies).toMatchObject({
      "@fontsource-variable/plain": "^5.1.0",
      "glowyx-ui": "^1.2.3",
      next: "^16.0.0",
      sharp: "^0.34.0",
    });
  });

  it("knows its own files of a template from their names", () => {
    const own = [
      "README.md",
      "content/site.ts",
      "components/hero/hero-data.tsx",
      "components/hero/hero-sample.ts",
      "app/layout.tsx",
    ];
    for (const path of own) expect(isWritten(`${site}/${path}`, root), path).toBe(false);
    for (const path of [
      "package.json",
      "content/look.ts",
      "app/font-fallbacks.css",
      "components/hero/hero.tsx",
      ".gitignore",
    ])
      expect(isWritten(`${site}/${path}`, root), path).toBe(true);
    expect(isWritten("package.json", root)).toBe(false);
    expect(written(root)).toContain(`${site}/app/look.css`);
    expect(written(root)).not.toContain(`${site}/README.md`);
    expect(byHand("templates/any/package.json", "{}")).toBe("");
  });

  it("has nothing for the shadcn CLI, which copies pieces into a project that is there", () => {
    const { items } = JSON.parse(readFileSync(join(root, "registry.json"), "utf8"));
    expect(items.map(({ name }: { name: string }) => name)).toContain("hero");
    expect(items.map(({ name }: { name: string }) => name)).not.toContain("shop");
  });
});

describe("what is wrong with a template", () => {
  it("is nothing when all is there", async () => {
    expect(await problemsWith({})).toEqual([]);
  });

  it("is a page that its app doesn't have, or two at one address", async () => {
    const pages = [
      page("/", "hero"),
      page("/about", "foot"),
      page("/", "foot"),
      page("/404", "foot"),
    ];
    expect(await problemsWith(shop({ pages }))).toEqual([
      "apps/docs/src/content/items/shop.ts: it has a page at /404, and templates/shop/app has none",
      "apps/docs/src/content/items/shop.ts: it has a page at /about, and templates/shop/app has none",
      "apps/docs/src/content/items/shop.ts: two of its pages are at /",
    ]);
  });

  it("is a section or a pairing that nobody made", async () => {
    const look = { pairing: "font-pairing-none", settings: {} };
    expect(await problemsWith(shop({ pages: [page("/", "none")], look }))).toEqual([
      'apps/docs/src/content/items/shop.ts: "font-pairing-none" is no pairing of fonts',
      'apps/docs/src/content/items/shop.ts: "none" is no section',
    ]);
  });

  it("is code that nobody made, that the package holds, or that the entry doesn't name", async () => {
    expect(
      await problemsWith({
        ...shop({ libs: ["days", "none"] }),
        [`${site}/lib/feed.ts`]: "export {};\n",
      }),
    ).toEqual([
      'apps/docs/src/content/items/shop.ts: "days" is in glowyx-ui, so it needs no file of its own',
      'apps/docs/src/content/items/shop.ts: "none" is no lib',
      "templates/shop/lib/feed.ts: has the name of a lib of ours that the entry doesn't name",
    ]);
  });

  it("is a file of a section that it doesn't use, and a package that nobody here has", async () => {
    expect(
      await problemsWith({
        [`${site}/components/old/old.tsx`]: "export const Old = 1;\n",
        [`${site}/components/logo.tsx`]: 'import { a } from "somebody/else";\n',
      }),
    ).toEqual([
      'templates/shop/components/logo.tsx: imports "somebody", which this repository has no version of',
      "templates/shop/components/old/old.tsx: is no file of a section that the entry names",
    ]);
  });

  it("is a file that every template needs, and a folder without an entry", async () => {
    expect(
      await problemsWith({ [`${site}/README.md`]: null, "templates/lost/README.md": "# Lost\n" }),
    ).toEqual([
      "apps/docs/src/content/items/shop.ts: it has no templates/shop/README.md",
      "templates/lost: has no entry of a template: apps/docs/src/content/items/lost.ts",
    ]);
  });
});

describe("a file that all templates have in common", () => {
  it("is on the list of them, on which its name stays", () => {
    const now = filesIn(repo, BASE).map((path) => path.slice(BASE.length + 1));
    expect(now.filter((path) => !SHARED_FILES.includes(path))).toEqual([]);
  });

  it("is said to be left over where it still is, once base/ hasn't got it", async () => {
    const library = await loadLibrary(folder({ ...files, [`${site}/lib/old.ts`]: "export {};\n" }));
    const said: string[] = [];
    templateProblems(
      library,
      library.byId.get("shop") as TemplateItem,
      (path, what) => said.push(`${path}: ${what}`),
      ["lib/older.ts", "lib/old.ts", "lib/metadata.ts"],
    );
    expect(said).toEqual([
      "templates/shop/lib/old.ts: is left from scripts/templates/base, which hasn't got it any more",
    ]);
  });
});

describe("packagesIn", () => {
  it.each([
    ['import a from "next/link";', ["next"]],
    ['import type {\n  A,\n  B,\n} from "@scope/name/part";', ["@scope/name"]],
    ['import "server-only";', ["server-only"]],
    ['export { a } from "b";\nexport * from "c";', ["b", "c"]],
    ['const a = await import("sharp");', ["sharp"]],
    ['import a from "./a";\nimport b from "@/b";\nimport c from "node:fs";', []],
    ['export const dynamic = "force-static";\nexport const b = ["from", "x"];', []],
  ])("finds those of %j", (code, names) => {
    expect(packagesIn("a.tsx", code)).toEqual(names);
  });

  it("reads a stylesheet's imports and plugins, and no other file", () => {
    const css =
      '@import "tailwindcss";\n@import "./look.css";\n@plugin "@tailwindcss/typography";\n';
    expect(packagesIn("a.css", css)).toEqual(["tailwindcss", "@tailwindcss/typography"]);
    expect(packagesIn("README.md", 'import a from "b";')).toEqual([]);
  });
});

const all = (await loadLibrary()).items.filter((item) => item.kind === "template");

describe("the templates of this repository", () => {
  it("don't look like each other: each has another pairing, and another colour", () => {
    const twice = (values: unknown[]) => values.filter((value, at) => values.indexOf(value) !== at);
    expect(twice(all.map(({ look }) => look.pairing))).toEqual([]);
    expect(twice(all.map(({ look }) => look.settings.brand))).toEqual([]);
  });

  it.each(all)("$id says TODO nowhere", ({ id }) => {
    for (const path of filesIn(repo, `templates/${id}`)) {
      expect(readFileSync(join(repo, path), "utf8"), path).not.toMatch(/\bTODO\b/);
    }
  });

  it.each(all)("$id has only pictures that every browser we support shows", ({ id }) => {
    // Edge shows AVIF from 121 on, and we promise 111. WebP does, and so do JPEG, PNG and SVG.
    const files = filesIn(repo, `templates/${id}`);
    expect(files.filter((path) => /\.(avif|jxl|heic|tiff?)$/i.test(path))).toEqual([]);
  });

  it.each(all)("$id fetches early only typefaces that its look has", ({ id }) => {
    const early = join(repo, `templates/${id}/app/fonts.ts`);
    if (!existsSync(early)) return;
    const look = readFileSync(join(repo, `templates/${id}/app/look.css`), "utf8");
    const fonts = [...readFileSync(early, "utf8").matchAll(/"(@fontsource[^"]+)\/files\//g)];
    expect(fonts.length).toBeGreaterThan(0);
    for (const [, font = ""] of fonts) expect(look).toContain(`@import "${font}`);
  });

  it.each(all)("$id uses each of its sections", ({ id, pages }) => {
    const code = filesIn(repo, `templates/${id}`)
      .filter((path) => /\.tsx?$/.test(path))
      .map((path) => readFileSync(join(repo, path), "utf8"))
      .join("\n");
    for (const section of sectionsOf({ pages })) {
      // `import("…")` is for one that loads only when somebody needs it. A part of it counts, as the
      // button of a cart that stands in a header, and its words alone don't.
      const file = new RegExp(`(from |import\\()"@/components/${section}/(?!${section}-data")`);
      expect(file.test(code), section).toBe(true);
    }
  });
});

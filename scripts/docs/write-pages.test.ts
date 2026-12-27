import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BlockItem, FontItem, Item } from "../../apps/docs/src/content/item.ts";
import { kinds } from "../../apps/docs/src/content/kinds.ts";
import { loadItems, repo } from "../items/load.ts";
import { panelOf } from "./panel/scene.ts";
import { generatedFiles, writePages } from "./write-pages.ts";

const all = await loadItems();
const page = (path: string) => `app/docs/(pieces)/${path}/page.tsx`;

const block: BlockItem = {
  kind: "block",
  id: "pricing-3",
  title: "Pricing",
  description: "Three plans side by side.",
  category: "website-templates",
  keywords: ["plans"],
  makeItYours: [{ text: "Change the plans." }],
  accessibility: "Each plan is a heading.",
};
const font: FontItem = {
  kind: "font",
  id: "jetbrains-mono",
  title: "JetBrains Mono",
  description: "A typeface for code.",
  category: "typography",
  keywords: ["code"],
  font: {
    family: "JetBrains Mono",
    import: "JetBrains_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, monospace",
    dependency: "@fontsource/jetbrains-mono",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://github.com/JetBrains/JetBrainsMono",
  },
};

describe("generatedFiles", () => {
  // The reason for all of this: what a route can show is in the script of each page made from it.
  it("gives each piece a route that imports its own examples and nobody else's", () => {
    const files = generatedFiles(all);
    for (const item of all) {
      if (!("examples" in item)) continue;
      const folder = kinds[item.kind].page;
      const text = files.get(page(`${folder}/${item.id}`)) ?? "";
      const imported = [...text.matchAll(/from "@\/examples\/([\w-]+)\.tsx"/g)].map(
        ([, name]) => name,
      );
      const { scene } = panelOf(item) ?? {};
      expect(imported, item.id).toEqual(item.examples.filter((example) => example !== scene));
      expect(text).toContain(`from "@/content/items/${item.id}.ts"`);
      expect(text).not.toContain("@/lists/");
    }
  });

  it("opens a piece on its live panel, and names the control of each prop for the table", () => {
    const files = generatedFiles(all);
    const button = files.get(page("components/button")) ?? "";
    expect(button).toContain('import Panel from "@/generated/panels/button.tsx";');
    expect(button).toContain('"variant":"control-Button-variant"');
    expect(button).not.toContain("-children");
    // Its table has a row for the words.
    const skipLink = files.get(page("components/skip-link")) ?? "";
    expect(skipLink).toContain('"children":"control-SkipLink-children"');
    for (const item of all) {
      if (!("examples" in item)) continue;
      const folder = kinds[item.kind].page;
      const text = files.get(page(`${folder}/${item.id}`)) ?? "";
      const panel = panelOf(item);
      expect(text.includes("panel={{"), item.id).toBe(panel !== undefined);
      if (panel) expect(files.has(`generated/panels/${item.id}.tsx`), item.id).toBe(true);
    }
  });

  it("loads the drawings of its variants from a file beside it, for the pieces that have some", () => {
    const files = generatedFiles(all);
    for (const item of all) {
      if (!("variants" in item)) continue;
      const beside = files.get(page(`components/${item.id}`).replace("page.tsx", "variants.tsx"));
      if (item.variants) expect(beside).toContain(`import("@/variants/${item.id}.tsx")`);
      else expect(beside, item.id).toBeUndefined();
      expect(files.get(page(`components/${item.id}`))).not.toContain("@/variants/");
    }
  });

  it("gives a block its page, and one where it stands alone", () => {
    const files = generatedFiles([block]);
    expect(files.get(page("blocks/pricing-3"))).toContain("<BlockPage item={item} />");
    // Its page shows the other one in a frame, so it doesn't carry the block's code.
    expect(files.get(page("blocks/pricing-3"))).not.toContain("@/blocks/");
    expect(files.get("app/blocks/(pieces)/pricing-3/page.tsx")).toContain(
      'import { Pricing3 } from "@/blocks/pricing-3/pricing-3.tsx";',
    );
    // From there a link leads back to its page.
    expect(files.get("app/blocks/(pieces)/pricing-3/page.tsx")).toContain(
      '<FullPage id="pricing-3">',
    );
  });

  it("draws a section on its stage, where it has one", () => {
    const files = generatedFiles([{ ...block, stage: true }]);
    const alone = files.get("app/blocks/(pieces)/pricing-3/page.tsx");
    expect(alone).toContain('import Stage from "@/stages/pricing-3.tsx";');
    expect(alone).toContain("<Stage />");
    expect(alone).not.toContain("@/blocks/");
  });

  it("gives a whole template its page and leads its live address above to the list", () => {
    const [template] = all.filter((item) => item.kind === "template");
    if (!template) throw new Error("no template is there");
    const files = generatedFiles([template]);
    expect(files.get(page(`templates/${template.id}`))).toContain("<TemplatePage item={item} />");
    expect(files.get(page("templates"))).toContain("<TemplatesPage />");
    expect(files.get("app/templates/(pieces)/page.tsx")).toContain(
      '<Moved to="/docs/templates/" />',
    );
    expect(files.get("generated/nav.ts")).toContain('["templates/","Templates",1]');
    expect(generatedFiles([block]).has(page("templates"))).toBe(false);
  });

  it("gives each version that npm has a page of the changelog", () => {
    vi.stubEnv("NPM_VERSION", "0.2.0");
    const files = generatedFiles([]);
    const folder = "app/changelog/(pieces)/";
    expect([...files.keys()].filter((path) => path.startsWith(folder))).toEqual(
      ["", "0-2-0/", "0-1-0/"].map((version) => `${folder}${version}page.tsx`),
    );
    expect(files.get(`${folder}0-2-0/page.tsx`)).toContain('<ReleasePage version="0.2.0" />');
    vi.unstubAllEnvs();
  });

  it("gives a font a page that asks no other host for it", () => {
    const text = generatedFiles([font]).get(page("fonts/jetbrains-mono"));
    expect(text).toContain("<FontPage item={item} />");
    expect(text).not.toContain("next/font/google");
  });

  it("lists blocks and fonts on a page of their own, which the sidebar has a link to", () => {
    const files = generatedFiles([block, font]);
    expect(files.get(page("blocks"))).toContain("<BlocksPage />");
    expect(files.get(page("fonts"))).toContain("<FontsPage />");
    expect(files.has(page("hooks"))).toBe(false);
    expect(files.get(page("fonts"))).toContain('pageMetadata("/docs/fonts/")');
    const nav = files.get("generated/nav.ts") ?? "";
    expect(nav).toContain('["blocks/","Sections",1]');
    expect(nav).toContain('["fonts/","Fonts",1]');
    // Nobody finds one of hundreds in a column.
    expect(nav).not.toContain("blocks/pricing-3/");
    expect(nav).toContain('[["getting-started/","Getting started"]');
    expect(nav).not.toContain("Three plans");
  });

  it("counts all that the page of the themes holds, and names it so", () => {
    const nav = generatedFiles(all).get("generated/nav.ts") ?? "";
    const themes = all.filter(({ kind }) => kind === "theme");
    expect(nav).toContain(`["themes/","Themes and styles",${themes.length}]`);
  });

  it("gives each category of drawn pieces a page, and the sidebar a group that begins with it", () => {
    const files = generatedFiles(all);
    const nav = files.get("generated/nav.ts") ?? "";
    const charts = all.filter((item) => "category" in item && item.category === "charts");
    expect(files.get(page("components"))).toContain("<AllComponents />");
    expect(files.get(page("hooks"))).toContain('<CategoryPage category="hooks" />');
    expect(files.get(page("categories/charts"))).toContain('<CategoryPage category="charts" />');
    expect(files.has(page("categories/hooks"))).toBe(false);
    expect(files.has(page("categories/website-templates"))).toBe(false);
    expect(nav).toContain(
      `["charts","Charts",["categories/charts/","All ${charts.length} charts"],"components",["`,
    );
  });

  it("stops when two writers give the same file, and when one writes what Git would take in", () => {
    const one = () => new Map([["generated/a.ts", ""]]);
    expect(() => generatedFiles([], { one, two: one })).toThrow(
      "pages/one.ts and pages/two.ts both write generated/a.ts",
    );
    for (const path of ["generated/nav.d.ts", "site/nav.ts", "app/docs/page.tsx"])
      expect(() => generatedFiles([], { one: () => new Map([[path, ""]]) }), path).toThrow(path);
  });

  it("gives shared code no page", () => {
    const lib: Item = { kind: "lib", id: "tint", title: "Tint", description: "Light." };
    expect([...generatedFiles([lib]).keys()].filter((path) => path.includes("tint"))).toEqual([]);
  });
});

describe("writePages", () => {
  let src: string;
  beforeEach(() => {
    src = mkdtempSync(join(tmpdir(), "glowyx-pages-"));
  });
  afterEach(() => rmSync(src, { recursive: true, force: true }));

  it("writes only what changed, and removes the pages of a piece that is gone", () => {
    const pages = join(src, "app", "docs", "(pieces)");
    expect(writePages([block, font], src).removed).toBe(0);
    const path = join(pages, "blocks", "pricing-3", "page.tsx");
    utimesSync(path, 1, 1);
    writeFileSync(join(pages, "blocks", "pricing-3", "old.tsx"), "");

    expect(writePages([block], src)).toMatchObject({ removed: expect.any(Number) });
    expect(statSync(path).mtimeMs).toBe(1000);
    expect(existsSync(join(pages, "blocks", "pricing-3", "old.tsx"))).toBe(false);
    expect(existsSync(join(pages, "fonts", "jetbrains-mono"))).toBe(false);
    expect(writePages([block], src)).toMatchObject({ written: 0, removed: 0 });
  });

  it("removes a list that nobody writes any more, and leaves what isn't its own", () => {
    mkdirSync(join(src, "generated", "panels"), { recursive: true });
    writeFileSync(join(src, "generated", "panels", "old.tsx"), "");
    // One stands in for a list. The other is written after the package is built (write-looks.ts).
    const others = ["nav.d.ts", "looks.css"].map((name) => join(src, "generated", name));
    for (const other of others) writeFileSync(other, "");
    writePages([block], src);
    expect(existsSync(join(src, "generated", "panels"))).toBe(false);
    expect(others.filter((other) => !existsSync(other))).toEqual([]);
  });

  it("leaves the site's own pages alone", () => {
    const own = join(src, "app", "docs", "getting-started");
    mkdirSync(own, { recursive: true });
    writeFileSync(join(own, "page.tsx"), "mine");
    writePages([block], src);
    expect(readFileSync(join(own, "page.tsx"), "utf8")).toBe("mine");
  });

  it("writes nothing that Git would take in", () => {
    const paths = [...generatedFiles(all).keys()].map((path) => `apps/docs/src/${path}`);
    const run = spawnSync("git", ["check-ignore", "--stdin"], {
      cwd: repo,
      input: paths.join("\n"),
      encoding: "utf8",
    });
    expect(run.stdout.trim().split(/\r?\n/).sort()).toEqual(paths.sort());
  });
});

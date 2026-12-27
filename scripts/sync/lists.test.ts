import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { repo } from "../items/load.ts";
import { entry, example, folderOf, shell } from "../items/made-up.ts";
import { writeFiles } from "./files.ts";
import { byHand, lists, written } from "./lists.ts";
import { isRoadmapPage } from "./roadmap.ts";

const src = "packages/ui/src";
const madeUp = {
  ...shell,
  ...entry("theme", "theme", { title: "Default theme" }),
  [`${src}/styles/tokens.css`]: "",
  ...entry("theme", "ocean", { title: "Ocean" }),
  [`${src}/themes/ocean.css`]: "",
  [`${src}/styles/colors.css`]: "",
  [`${src}/styles/colors/teal.css`]: "",
  ...entry("component", "switch", {
    title: "Switch",
    variants: { axes: { size: ["sm", "md"], on: [false, true] } },
  }),
  ...example("switch-basic"),
  "apps/docs/src/variants/switch.tsx": "",
  [`${src}/components/ui/switch.tsx`]:
    '"use client";\nimport { look } from "../../lib/look.js";\nexport { look };\nexport interface SwitchProps {}\nexport const Switch = look;\nexport type Switch = typeof Switch;',
  ...entry("chart", "bar-chart", { title: "Bar Chart", needs: ["switch"] }),
  ...example("bar-chart-basic"),
  [`${src}/components/charts/bar-chart.tsx`]: "// No state.\nexport const BarChart = 1;",
  ...entry("hook", "use-open"),
  ...example("use-open-basic"),
  [`${src}/hooks/use-open.ts`]:
    '"use client";\nexport function useOpen(): 1;\nexport function useOpen(open: 2): 2;\nexport function useOpen(open = 1) { return open; }',
  ...entry("lib", "look", { exports: ["look"] }),
  [`${src}/lib/look.ts`]: "export const look = 1;\nexport const inner = 1;",
  ...entry("lib", "types", { exports: ["Side"] }),
  [`${src}/lib/types.ts`]: 'export type Side = "left";',
  ...entry("lib", "use-part"),
  [`${src}/hooks/use-part.ts`]: "export function usePart() {}",
  ...entry("lib", "chart-parts"),
  [`${src}/components/charts/chart-parts.tsx`]: '"use client";\nexport const Axis = 1;',
  ...entry("lib", "direction", { packageOnly: true, exports: ["Direction"] }),
  [`${src}/lib/direction.ts`]: "export const Direction = 1;",
  ...entry("block", "price-list", { title: "Price list" }),
  "apps/docs/src/blocks/price-list/price-list.tsx":
    'import { Switch } from "glowyx-ui";\nimport { rows } from "./a-rows";\nexport const PriceList = [Switch, rows];',
  "apps/docs/src/blocks/price-list/a-rows.ts": "export const rows = [];",
  "apps/docs/src/blocks/price-list/price-list.test.tsx": "",
  ...entry("font", "inter", {
    title: "Inter",
    font: {
      family: "Inter",
      import: "Inter",
      variable: "--font-sans",
      fallback: "system-ui, sans-serif",
      dependency: "@fontsource-variable/inter",
      subsets: ["latin"],
      licence: "OFL-1.1",
      source: "https://example.com",
    },
  }),
};
const root = folderOf(madeUp);
const read = (path: string) => readFileSync(join(root, path), "utf8");
const first = await lists(root);
writeFiles(first.outOfDate, root);
const module = (path: string) => ({ types: `./dist/${path}.d.ts`, default: `./dist/${path}.js` });
const style = (path: string) => ({ types: `./dist/${path}.d.ts`, default: `./dist/${path}` });

describe("the lists", () => {
  it("are up to date once they're written, until a piece changes", async () => {
    expect(first.pieces).toBe(7);
    // Four of Switch and one of Bar Chart.
    expect(first.looks).toBe(5);
    // Without a plan there are no pages of what is to come.
    const expected = written(root).filter((path) => !isRoadmapPage(path));
    expect([...first.outOfDate.keys()].sort()).toEqual(expected.sort());
    expect([...(await lists(root)).outOfDate.keys()]).toEqual([]);

    writeFileSync(join(root, "wiki/Home.md"), read("wiki/Home.md").replace("5 comp", "6 comp"));
    const source = `${src}/hooks/use-open.ts`;
    writeFileSync(join(root, source), `${madeUp[source]}\nexport const more = 1;`);
    const { outOfDate } = await lists(root);
    expect([...outOfDate.keys()]).toEqual([`${src}/index.ts`, "wiki/Home.md"]);
    writeFileSync(join(root, source), madeUp[source] ?? "");
    writeFiles((await lists(root)).outOfDate, root);
  });

  it("start with a line that says who writes them", () => {
    for (const path of written(root).filter((path) => path.endsWith(".ts"))) {
      expect(read(path), path).toMatch(
        /^\/\/ Written by `npm run sync` from the pieces' own files\. Don't edit it\.\n\n\S/,
      );
      expect(read(path), path).toMatch(/[^\n]\n$/);
    }
  });

  it("have a barrel that names every public export once", () => {
    expect(
      read(`${src}/index.ts`).split("\n").slice(2).join("\n"),
    ).toBe(`export { BarChart } from "./components/charts/bar-chart.js";
export { Switch, type SwitchProps } from "./components/ui/switch.js";
export { useOpen } from "./hooks/use-open.js";
export { Direction } from "./lib/direction.js";
export { look } from "./lib/look.js";
export type { Side } from "./lib/types.js";
`);
  });

  it("have a path for each module with a value, and for each stylesheet", () => {
    const manifest = JSON.parse(read("packages/ui/package.json"));
    expect(Object.keys(manifest)).toEqual(["name", "exports", "files"]);
    expect(Object.entries(manifest.exports)).toEqual([
      [".", { types: "./dist/index.d.ts", default: "./dist/index.js" }],
      ["./styles.css", style("styles.css")],
      ["./theme.css", style("theme.css")],
      ["./theme-only.css", style("theme-only.css")],
      ["./bar-chart", module("components/charts/bar-chart")],
      ["./direction", module("lib/direction")],
      ["./look", module("lib/look")],
      ["./switch", module("components/ui/switch")],
      ["./use-open", module("hooks/use-open")],
      ["./themes/ocean.css", style("themes/ocean.css")],
      ["./colors.css", style("colors.css")],
      ["./colors/teal.css", style("colors/teal.css")],
      ["./tokens.json", "./dist/tokens.json"],
      ["./tokens.resolver.json", "./dist/tokens.resolver.json"],
      ["./package.json", "./package.json"],
    ]);
  });

  it("have a registry item for each piece, but for what only the package passes on", () => {
    const { name, items } = JSON.parse(read("registry.json"));
    expect(name).toBe("glowyx");
    const description = "What it is for.";
    const file = (path: string, type: string) => ({ path, type });
    const item = (name: string, title: string, type: string, files: object[], more = {}) => ({
      name,
      type,
      title,
      description,
      files,
      ...more,
    });
    const blocks = "apps/docs/src/blocks/price-list";
    const shared = (path: string, type: string, fileType = type) => {
      const id = path.replace(/^.*\/|\.tsx?$/g, "");
      return item(id, id, type, [file(`${src}/${path}`, fileType)]);
    };
    // As text, because the order of the keys is what a reader of the diff sees.
    expect(JSON.stringify(items)).toEqual(
      JSON.stringify([
        item("switch", "Switch", "registry:ui", [
          file(`${src}/components/ui/switch.tsx`, "registry:ui"),
        ]),
        item(
          "bar-chart",
          "Bar Chart",
          "registry:ui",
          [file(`${src}/components/charts/bar-chart.tsx`, "registry:ui")],
          { registryDependencies: ["switch"] },
        ),
        item("price-list", "Price list", "registry:block", [
          file(`${blocks}/price-list.tsx`, "registry:component"),
          file(`${blocks}/a-rows.ts`, "registry:component"),
        ]),
        item("theme", "Default theme", "registry:theme", []),
        item("ocean", "Ocean", "registry:theme", []),
        item("inter", "Inter", "registry:font", [], {
          font: {
            family: "'Inter Variable', system-ui, sans-serif",
            provider: "google",
            import: "Inter",
            variable: "--font-sans",
            subsets: ["latin"],
            dependency: "@fontsource-variable/inter",
          },
        }),
        shared("hooks/use-open.ts", "registry:hook"),
        shared("components/charts/chart-parts.tsx", "registry:component", "registry:ui"),
        shared("lib/look.ts", "registry:lib"),
        shared("lib/token-source.ts", "registry:lib"),
        shared("lib/types.ts", "registry:lib"),
        shared("hooks/use-part.ts", "registry:hook"),
      ]),
    );
  });

  it("have the names, the CSS and the docs' rows of every variable, from the groups and the entries", async () => {
    const more = {
      title: "Sizes",
      description: "What an app may set.",
      tokens: {
        "glowyx-tone": {
          type: "color",
          description: "A mix of two.",
          derives: "color-mix(in oklab, var(--foreground) 10%, var(--background))",
        },
      },
      utilities: { "radius-sm": "0.5rem" },
    };
    const own = {
      name: "--glowyx-dial-size",
      default: "2rem",
      description: "How wide it is.",
    };
    const tree = folderOf({
      ...madeUp,
      [`${src}/tokens/more.json`]: JSON.stringify(more),
      ...entry("component", "dial", { variables: [own] }),
      ...example("dial-basic"),
      [`${src}/components/ui/dial.tsx`]: "export const Dial = 1;",
    });
    const { outOfDate } = await lists(tree);
    const text = (path: string) => (outOfDate.get(path) ?? "").replace(/\s+/g, " ");
    expect(text(`${src}/lib/token-source.ts`)).toContain(
      'tokenNames = [ "--background", "--foreground", "--glowyx-tone", "--glowyx-dial-size", ] as const',
    );
    expect(text(`${src}/lib/token-source.ts`)).toContain(
      '{ text: "--foreground", surface: "--background", use: "text" }',
    );
    expect(text(`${src}/styles/tokens.css`)).toContain(
      "--background: var(--glowyx-light-background, oklch(1 0 0));",
    );
    expect(text(`${src}/styles/tokens.css`)).not.toContain("--glowyx-tone");
    expect(text(`${src}/styles/theme-only.css`)).toContain(
      "--color-glowyx-tone: var( --glowyx-tone, color-mix(in oklab, var(--foreground) 10%, var(--background)) );",
    );
    expect(text(`${src}/styles/theme-only.css`)).toContain("--radius-sm: 0.5rem;");
    expect(text("apps/docs/src/lists/groups.ts")).toContain(
      'colors: { title: "Colours", count: 2 }, more: { title: "Sizes", count: 1 }, "components-forms": { title: "Components: Forms and inputs", count: 1 },',
    );
    expect(text("apps/docs/src/lists/counts.ts")).toContain("variables: 4,");

    const wrong = folderOf({ ...madeUp, [`${src}/tokens/more.json`]: '{ "tokens": {} }' });
    await expect(lists(wrong)).rejects.toThrow(
      "packages/ui/src/tokens/more.json: has no title or no description",
    );
  });

  it("say which files a server renders", () => {
    expect(read("scripts/package/server-safe-list.ts")).toContain(
      '= [\n  "dist/components/charts/bar-chart.js",\n  "dist/hooks/use-part.js",\n];',
    );
  });

  it("give the docs a loader for each example, drawing and block", () => {
    expect(read("apps/docs/src/lists/examples.ts")).toContain(`export const examples = {
  "bar-chart-basic": () => import("../examples/bar-chart-basic.tsx"),
  "switch-basic": () => import("../examples/switch-basic.tsx"),
  "use-open-basic": () => import("../examples/use-open-basic.tsx"),
} as const satisfies Readonly<Record<string, () => Promise<{ default: ComponentType }>>>;`);
    expect(read("apps/docs/src/lists/variants.ts")).toContain(`export const drawings = {
  switch: () => import("../variants/switch.tsx"),
} as const satisfies Readonly<Record<string, () => Promise<{ default: ComponentType<never> }>>>;`);
    expect(read("apps/docs/src/lists/blocks.ts")).toContain(`export const blocks = {
  "price-list": () =>
    import("../blocks/price-list/price-list.tsx").then((file) => ({ default: file.PriceList })),
}`);
  });

  it("give the docs every entry in order, the files each needs, and the counts", () => {
    expect(read("apps/docs/src/lists/items.ts")).toMatch(
      /import switchItem from "\.\.\/content\/items\/switch\.ts";/,
    );
    expect(read("apps/docs/src/lists/items.ts").replace(/\s+/g, " ")).toContain(
      "items = listOf( switchItem, barChartItem, priceListItem, themeItem, oceanItem, interItem, useOpenItem, chartPartsItem,",
    );
    expect(read("apps/docs/src/lists/files.ts")).toContain(`= {
  "bar-chart": ["components/charts/bar-chart", "components/ui/switch", "lib/look"],
  "price-list": ["components/ui/switch", "lib/look"],
  switch: ["components/ui/switch", "lib/look"],
  "use-open": ["hooks/use-open"],
};`);
    const counts = read("apps/docs/src/lists/counts.ts");
    expect(counts).toContain("components: 2,");
    expect(counts).toContain("looks: 5,");
    expect(counts).toContain("lib: 6,");
    expect(counts).toContain("forms: 1,");
    expect(counts).toContain("dates: 0,");
    // Two colours, by day and by night, in the default theme and in the wireframe mode.
    expect(counts).toContain("variables: 2,");
    expect(counts).toContain("styles: 8,");
  });

  it("count what isn't a piece of its own: drawings, variables, pairings and sorts of themes", async () => {
    const tree = folderOf({
      ...shell,
      ...entry("theme", "theme-ocean"),
      ...entry("theme", "preset-density"),
      ...entry("theme", "effect-shadows"),
      ...entry("component", "dock", {
        variables: [
          { name: "--glowyx-dock-scale", default: "1.5", description: "How large it grows." },
        ],
      }),
      ...example("dock-basic"),
      [`${src}/components/ui/dock.tsx`]: "export const Dock = 1;",
      [`${src}/themes/theme-ocean.css`]: "",
      [`${src}/themes/preset-density.css`]: "",
      [`${src}/themes/effect-shadows.css`]: "",
      "packages/ui/icons/robot.json": '{ "category": "ai" }',
      "packages/ui/icons/arrow-up.json": '{ "category": "arrows" }',
      "packages/ui/icons/parts/badge.json": "{}",
    });
    const { outOfDate } = await lists(tree);
    const counts = outOfDate.get("apps/docs/src/lists/counts.ts");
    expect(counts).toContain("themes: { theme: 1, preset: 1, mode: 0, style: 1 },");
    expect(counts).toContain("pairings: 0,");
    expect(counts).toContain("drawings: 2,");
    // The theme's two and the dock's.
    expect(counts).toContain("variables: 3,");
    const groups = outOfDate.get("apps/docs/src/lists/groups.ts");
    expect(groups).toContain(
      '  ai: { title: "AI", count: 1 },\n  arrows: { title: "Arrows", count: 1 },',
    );
    expect(groups).toContain(
      '  "components-forms": { title: "Components: Forms and inputs", count: 1 },',
    );
  });

  it("aren't made at all while a piece is wrong", async () => {
    const tree = folderOf({
      ...madeUp,
      "README.md": "<!-- sync:wat -->",
      [`${src}/lib/new.ts`]: "",
    });
    await expect(lists(tree)).rejects.toThrow(
      "packages/ui/src/lib/new.ts: has no entry: apps/docs/src/content/items/new.ts\nREADME.md: no part is called sync:wat",
    );
    const broken = folderOf({ ...madeUp, "apps/docs/src/content/items/new.ts": "export {};" });
    await expect(lists(broken)).rejects.toThrow("items/new.ts: has no entry as its default export");
  });

  it("say what to do when a merge has left its marks in one", async () => {
    const merged = `<<<<<<< HEAD\n${read("registry.json")}`;
    const tree = folderOf({ ...madeUp, "registry.json": merged });
    await expect(lists(tree)).rejects.toThrow(
      /^registry\.json: isn't JSON.*Take either side of a merge, and run npm run sync\.$/,
    );
  });

  it("have names, for git add", () => {
    const { stdout } = spawnSync(process.execPath, ["scripts/sync/run.ts", "--list"], {
      cwd: repo,
      encoding: "utf8",
    });
    expect(stdout.trim().split("\n")).toEqual(written());
  });
});

describe("what people wrote in a file", () => {
  it("is nothing of a list, and all of a file that isn't one", () => {
    expect(byHand("packages/ui/src/index.ts", "export {};")).toBe("");
    expect(byHand("packages/ui/src/styles/tokens.css", ":root {}")).toBe("");
    expect(byHand("SECURITY.md", "<!-- sync:pieces -->3<!-- /sync:pieces -->")).toContain("3");
  });

  it("is a page without its counts and its tables", () => {
    const page = (count: number, words = "of") =>
      `It has <!-- sync:pieces -->${count}<!-- /sync:pieces --> ${words}\n<!-- sync:groups -->\n| ${count} |\n<!-- /sync:groups -->\n`;
    expect(byHand("README.md", page(4))).toBe(byHand("README.md", page(3)));
    expect(byHand("README.md", page(3, "or"))).not.toBe(byHand("README.md", page(3)));
  });

  it("is the manifest without its exports, and the registry without its items", () => {
    const [manifest, registry] = ["packages/ui/package.json", "registry.json"];
    const one = '{ "version": "1.0.0", "exports": { "./one": "./one.js" } }';
    expect(byHand(manifest, one)).toBe(byHand(manifest, one.replaceAll("one", "two")));
    expect(byHand(manifest, one)).not.toBe(byHand(manifest, one.replace("1.0.0", "1.0.1")));
    expect(byHand(registry, '{ "name": "a", "items": [1] }')).toBe('{"name":"a"}');
    // After a merge that went wrong, or before there was one.
    expect(byHand(registry, "<<<<<<< HEAD")).toBe("<<<<<<< HEAD");
  });

  it("is less than all of it in every file that sync writes", () => {
    for (const path of written()) {
      const text = readFileSync(join(repo, path), "utf8");
      expect(byHand(path, text).length, path).toBeLessThan(text.length);
    }
  });
});

// It reads every piece, so it gets slower with each one that comes.
// The same as `npm run sync -- --check`. To make it pass, run `npm run sync`.
it("the lists of this repository are up to date", { timeout: 180_000 }, async () => {
  expect([...(await lists()).outOfDate.keys()]).toEqual([]);
});

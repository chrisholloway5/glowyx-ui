import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { __unstable__loadDesignSystem } from "tailwindcss";
import { describe, expect, it } from "vitest";
import {
  type BarrelEntry,
  buildItem,
  collectDependencies,
  cssVarsFor,
  type ManifestItem,
  outputPathFor,
  parseBarrel,
  parseCorners,
  parseTokens,
  registryPathFor,
  rewriteImports,
  roleColorsFor,
  splitBarrelImports,
  startsWithUseClient,
} from "./lib.ts";

const tokens = parseTokens(
  ":root{--background:oklch(1 0 0);--glow-1:oklch(0.6 0.2 265);--glow-2:oklch(0.7 0.2 30);--glow-3:oklch(0.9 0.2 95);--chart-1:oklch(0.5 0.22 265);--chart-2:oklch(0.59 0.17 38);--chart-3:oklch(0.65 0.13 82);--chart-4:oklch(0.6 0.09 195);--chart-5:oklch(0.42 0.14 330);--success:oklch(0.5 0.1 150);--success-foreground:oklch(1 0 0);--destructive:oklch(0.53 0.21 27);--destructive-foreground:oklch(0.99 0.004 27);--radius:1rem;}\n" +
    ".dark{--background:oklch(0.1 0 0);--glow-1:oklch(0.7 0.2 265);--glow-2:oklch(0.8 0.2 30);--glow-3:oklch(0.9 0.1 95);--chart-1:oklch(0.7 0.16 265);--chart-2:oklch(0.72 0.15 38);--chart-3:oklch(0.87 0.14 90);--chart-4:oklch(0.8 0.1 190);--chart-5:oklch(0.6 0.15 330);--success:oklch(0.8 0.1 150);--success-foreground:oklch(0.2 0 0);--destructive:oklch(0.67 0.2 27);--destructive-foreground:oklch(0.15 0.03 27);}",
);

/** An item that ships these files of packages/ui/src. */
const packageItem = (name: string, ...files: string[]): ManifestItem => ({
  name,
  type: "registry:ui",
  title: name,
  description: name,
  files: files.map((file) => ({ path: `packages/ui/src/${file}`, type: "registry:ui" })),
});

const barrelSource = `export {
  Card,
  CardContent,
  type CardProps,
  CardTitle,
} from "./components/ui/card.js";
export { LineChart, type LineChartProps } from "./components/charts/line-chart.js";
export type { ChartSeries, NumericKey } from "./lib/chart-utils.js";
`;
const barrelItems = [
  packageItem("card", "components/ui/card.tsx"),
  packageItem("line-chart", "components/charts/line-chart.tsx"),
  packageItem("chart-utils", "lib/chart-utils.ts"),
];
const card = { path: "components/ui/card.tsx", item: "card" };
const lineChart = { path: "components/charts/line-chart.tsx", item: "line-chart" };
const chartUtils = { path: "lib/chart-utils.ts", item: "chart-utils" };
/** What `barrelSource` and `barrelItems` make. */
const barrel = new Map([
  ["Card", card],
  ["CardContent", card],
  ["CardProps", card],
  ["CardTitle", card],
  ["LineChart", lineChart],
  ["LineChartProps", lineChart],
  ["ChartSeries", chartUtils],
  ["NumericKey", chartUtils],
]);

const theme: ManifestItem = {
  name: "theme",
  type: "registry:theme",
  title: "Theme",
  description: "Tokens.",
  files: [],
};
const context = {
  baseUrl: "https://x.test",
  tokens,
  pkgDeps: {},
  barrel: new Map(),
  read: () => "--radius-lg: var(--radius);",
};

const BLOCK = "apps/docs/src/blocks/sales";
const split = (source: string) => splitBarrelImports(source, `${BLOCK}/sales.tsx`, barrel);

/** Builds a block from its files, given by name. */
const buildBlock = (sources: Record<string, string>, pkgDeps: Record<string, string> = {}) =>
  buildItem(
    {
      name: "sales",
      type: "registry:block",
      title: "Sales",
      description: "A sales page.",
      files: Object.keys(sources).map((file) => ({
        path: `${BLOCK}/${file}`,
        type: "registry:component",
      })),
    },
    {
      baseUrl: "https://x.test",
      tokens,
      pkgDeps,
      barrel,
      read: (path) => sources[path.slice(BLOCK.length + 1)] ?? "",
    },
  );

describe("registry lib", () => {
  it("maps source paths into the registry layout", () => {
    expect(registryPathFor("components/ui/button.tsx")).toBe("registry/glowyx/ui/button.tsx");
    expect(registryPathFor("components/effects/aurora.tsx")).toBe("registry/glowyx/ui/aurora.tsx");
    expect(registryPathFor("hooks/use-in-view.ts")).toBe("registry/glowyx/hooks/use-in-view.ts");
    expect(registryPathFor("lib/button-variants.ts")).toBe(
      "registry/glowyx/lib/button-variants.ts",
    );
  });

  it("puts block files under components/<block>/, and refuses other folders", () => {
    expect(outputPathFor("apps/docs/src/blocks/analytics-dashboard/analytics-dashboard.tsx")).toBe(
      "registry/glowyx/components/analytics-dashboard/analytics-dashboard.tsx",
    );
    expect(outputPathFor("packages/ui/src/components/ui/card.tsx")).toBe(
      "registry/glowyx/ui/card.tsx",
    );
    expect(() => outputPathFor("apps/docs/src/examples/card-basic.tsx")).toThrow(
      new Error(
        "apps/docs/src/examples/card-basic.tsx is outside packages/ui/src and apps/docs/src/blocks",
      ),
    );
  });

  it("rewrites imports of lib files to the lib alias", () => {
    const src = 'import { buttonVariants } from "../../lib/button-variants.js";';
    expect(rewriteImports(src, "components/ui/button.tsx")).toContain(
      'from "@/registry/glowyx/lib/button-variants"',
    );
  });

  it("does not list an item's own files as registry dependencies", () => {
    const built = buildItem(
      {
        name: "button",
        type: "registry:ui",
        title: "Button",
        description: "A button.",
        files: [
          { path: "packages/ui/src/components/ui/button.tsx", type: "registry:ui" },
          { path: "packages/ui/src/lib/button-variants.ts", type: "registry:lib" },
        ],
      },
      {
        baseUrl: "https://x.test",
        tokens,
        pkgDeps: { cn: "^0.5.2", "class-variance-authority": "^0.7.1" },
        barrel: new Map(),
        read: (path) =>
          path.endsWith("button.tsx")
            ? 'import { buttonVariants } from "../../lib/button-variants.js";'
            : 'import { cva } from "class-variance-authority";\nimport { cn } from "cn";',
      },
    );
    expect(built.registryDependencies).toEqual([]);
    expect(built.files.map((f) => f.path)).toEqual([
      "registry/glowyx/ui/button.tsx",
      "registry/glowyx/lib/button-variants.ts",
    ]);
    expect(built.dependencies).toEqual(["class-variance-authority@^0.7.1", "cn@^0.5.2"]);
  });

  it("rewrites relative imports to registry aliases", () => {
    const src =
      'import { buttonVariants } from "./button.js";\nimport { useInView } from "../../hooks/use-in-view.js";';
    expect(rewriteImports(src, "components/ui/dialog.tsx")).toContain(
      'from "@/registry/glowyx/ui/button"',
    );
    expect(rewriteImports(src, "components/effects/aurora.tsx")).toContain(
      'from "@/registry/glowyx/hooks/use-in-view"',
    );
    expect(rewriteImports(src, "components/ui/dialog.tsx")).not.toContain(".js");
    // Packages and other strings stay as they are, and hide no import that comes after them.
    const before = 'import { cn } from "cn";\nconst part = "./from";\n';
    expect(
      rewriteImports(`${before}export { Aurora } from "./aurora.js";`, "components/effects/x.tsx"),
    ).toBe(`${before}export { Aurora } from "@/registry/glowyx/ui/aurora";`);
  });

  it("collects pinned npm deps and internal registry deps", () => {
    const src =
      'import * as React from "react";\nimport { Dialog } from "@base-ui/react/dialog";\nimport { cn } from "cn";\nimport { buttonVariants } from "./button.js";';
    expect(
      collectDependencies(src, "components/ui/dialog.tsx", {
        "@base-ui/react": "^1.10.0",
        cn: "^0.5.2",
      }),
    ).toEqual({ dependencies: ["@base-ui/react@^1.10.0", "cn@^0.5.2"], registryNames: ["button"] });
  });

  it("refuses an npm import the package does not declare", () => {
    expect(() => collectDependencies('import x from "left-pad";', "hooks/x.ts", {})).toThrow(
      /left-pad/,
    );
  });

  it("reads the module's name in every form of import", () => {
    for (const statement of [
      'import pad from "left-pad";',
      "import pad from 'left-pad'",
      'import "left-pad";',
      'import * as pad from "left-pad";',
      'import pad, { type Options } from "left-pad";',
      'import {\n  type Options, // what {pad} takes\n  pad,\n} from "left-pad";',
      'import type { Options } from "left-pad";',
      'export { pad } from "left-pad";',
      'export * from "left-pad";',
      'import { cn } from "cn"; import pad from "left-pad";',
      // Some Windows editors start a file with a byte-order mark.
      '\uFEFFimport pad from "left-pad";',
      'const pad = await import("left-pad");',
      'type Pad = typeof import("left-pad");',
    ]) {
      expect(() => collectDependencies(statement, "hooks/x.ts", { cn: "^0.5.2" })).toThrow(
        new Error('hooks/x.ts imports "left-pad", which glowyx-ui does not depend on'),
      );
    }
  });

  it("skips imports already pointed at the registry", () => {
    const src =
      'import { Card } from "@/registry/glowyx/ui/card";\nimport type { ChartSeries } from "@/registry/glowyx/lib/chart-utils";';
    expect(collectDependencies(src, `${BLOCK}/sales.tsx`, {})).toEqual({
      dependencies: [],
      registryNames: [],
    });
  });

  it("maps every name the barrel exports to its file and item", () => {
    const missing = () => {
      throw new Error("no such file");
    };
    expect(parseBarrel(barrelSource, barrelItems, missing)).toEqual(barrel);
    // The item is the one that lists the file, whatever the file is called.
    const button = packageItem("button", "components/ui/button.tsx", "lib/button-variants.ts");
    expect(
      parseBarrel('export { buttonVariants } from "./lib/button-variants.js";', [button], missing),
    ).toEqual(new Map([["buttonVariants", { path: "lib/button-variants.ts", item: "button" }]]));
    const kbd = 'export { Kbd } from "./components/ui/kbd.js";';
    expect(() => parseBarrel(kbd, barrelItems, missing)).toThrow(
      new Error("components/ui/kbd is exported from glowyx-ui, but no registry item ships it"),
    );
    expect(parseBarrel(`/*\n${kbd}\n*/\n${barrelSource}`, barrelItems, missing)).toEqual(barrel);
  });

  // Whoever copies the source has @base-ui/react, and imports the provider from there.
  it("takes what our file only passes on from the package that it is in", () => {
    const index = `export { DirectionProvider, type DirectionProviderProps } from "./lib/direction-provider.js";\n${barrelSource}`;
    const file = (text: string) => (path: string) => {
      expect(path).toBe("packages/ui/src/lib/direction-provider.ts");
      return text;
    };
    const names = parseBarrel(
      index,
      barrelItems,
      file(
        '/** Ours. */\nexport {\n  DirectionProvider,\n  type DirectionProviderProps,\n} from "@base-ui/react/direction-provider";\n',
      ),
    );
    const from = "@base-ui/react/direction-provider";
    expect(names).toEqual(
      new Map<string, BarrelEntry>([
        ...barrel,
        ["DirectionProvider", { from }],
        ["DirectionProviderProps", { from }],
      ]),
    );
    expect(
      splitBarrelImports(
        'import { Card, DirectionProvider } from "glowyx-ui";',
        "examples/a.tsx",
        names,
      ),
    ).toEqual({
      content: `import { Card } from "@/registry/glowyx/ui/card";\nimport { DirectionProvider } from "${from}";`,
      registryNames: ["card"],
    });

    // A file with code of its own has to be in an item, and so has what passes on another of ours.
    for (const text of [
      `export { DirectionProvider } from "${from}";\nexport const own = 1;`,
      'export { DirectionProvider } from "./own.js";',
    ])
      expect(() => parseBarrel(index, barrelItems, file(text))).toThrow(
        "lib/direction-provider is exported from glowyx-ui, but no registry item ships it",
      );
  });

  it("splits a glowyx-ui import into one import per source file", () => {
    expect(split('import { Card, CardContent, LineChart } from "glowyx-ui";')).toEqual({
      content:
        'import { Card, CardContent } from "@/registry/glowyx/ui/card";\n' +
        'import { LineChart } from "@/registry/glowyx/ui/line-chart";',
      registryNames: ["card", "line-chart"],
    });
  });

  // A comment inside the braces goes, because the names around it end up in different imports.
  it("splits an import from the own path of a piece", () => {
    expect(split('import { Card } from "glowyx-ui/card";').registryNames).toEqual(["card"]);
  });

  it("splits an import over many lines, and leaves the rest of the file as it is", () => {
    const source = `"use client";

import { cn } from "cn";
import {
  LineChart, // the trend, by day
  Card as Panel,
  type LineChartProps,
  CardTitle,
} from "glowyx-ui";
import { rows } from "./data";

export const title = cn("text-lg");
`;
    expect(split(source)).toEqual({
      content: `"use client";

import { cn } from "cn";
import { LineChart, type LineChartProps } from "@/registry/glowyx/ui/line-chart";
import { Card as Panel, CardTitle } from "@/registry/glowyx/ui/card";
import { rows } from "./data";

export const title = cn("text-lg");
`,
      registryNames: ["card", "line-chart"],
    });
  });

  it("splits an import whatever comments and spaces it has", () => {
    const cardImport = 'import { Card } from "@/registry/glowyx/ui/card";';
    expect(split('import { Card } /* a frame */ from "glowyx-ui";').content).toBe(cardImport);
    expect(split('import { Card /* } */ } from "glowyx-ui";').content).toBe(cardImport);
    expect(split('import{Card}from"glowyx-ui"').content).toBe(cardImport);
    expect(split('  import { Card } from "glowyx-ui";').content).toBe(`  ${cardImport}`);
    expect(
      split('import { cn } from "cn"; import { Card } from "glowyx-ui"; // a frame').content,
    ).toBe(`import { cn } from "cn"; ${cardImport} // a frame`);
  });

  it("prints a long import one name per line, as the formatter does", () => {
    const names = ["Card as Panel", "CardContent as PanelContent", "CardTitle as PanelTitle"];
    expect(split(`import { ${names.join(", ")} } from "glowyx-ui";`).content).toBe(
      'import {\n  Card as Panel,\n  CardContent as PanelContent,\n  CardTitle as PanelTitle,\n} from "@/registry/glowyx/ui/card";',
    );
    // A line of 100 characters still fits. One of 101 doesn't.
    const line = (name: string) => `import { ${name} } from "@/registry/glowyx/ui/card";`;
    const name = "Card as C".padEnd(100 - line("").length, "C");
    expect(split(`import { ${name} } from "glowyx-ui";`).content).toBe(line(name));
    expect(split(`import { ${name}C } from "glowyx-ui";`).content).toBe(
      `import {\n  ${name}C,\n} from "@/registry/glowyx/ui/card";`,
    );
  });

  it("keeps type-only imports type-only", () => {
    expect(split('import type { ChartSeries } from "glowyx-ui";').content).toBe(
      'import type { ChartSeries } from "@/registry/glowyx/lib/chart-utils";',
    );
    expect(split('import { LineChart, type LineChartProps } from "glowyx-ui";').content).toBe(
      'import { LineChart, type LineChartProps } from "@/registry/glowyx/ui/line-chart";',
    );
  });

  it("fails on a name the barrel doesn't export", () => {
    for (const name of ["Chart", "type Chart", "Chart as Plot"]) {
      expect(() => split(`import { Card, ${name} } from "glowyx-ui";`)).toThrow(
        new Error(
          `${BLOCK}/sales.tsx imports "Chart" from glowyx-ui, which its barrel doesn't export`,
        ),
      );
    }
  });

  it("leaves the library's name alone where the page shows it", () => {
    const shown = 'const add = <CommandSnippet packages="glowyx-ui" />;\n';
    expect(split(shown).content).toBe(shown);
  });

  it("fails on a glowyx-ui import it can't split", () => {
    for (const statement of [
      'import * as G from "glowyx-ui";',
      'import G from "glowyx-ui";',
      'import G, { Card } from "glowyx-ui";',
      'import "glowyx-ui";',
      'import {} from "glowyx-ui";',
      'import G, {\n  Card,\n} from "glowyx-ui";',
      'const G = await import("glowyx-ui");',
      'export { Card } from "glowyx-ui";',
      'export * from "glowyx-ui";',
      'import "glowyx-ui/styles.css";',
      'import { Card } from "glowyx-ui/button";',
      'import G /* all of it */ from "glowyx-ui"; // The library',
      'import * as G from "glowyx-ui"',
      'const usage = `\nimport { Card } from "glowyx-ui";\n`;',
    ]) {
      expect(() =>
        split(
          `import { cn } from "cn";\nfunction total() {}\n// The library.\n${statement}\ncn();\n`,
        ),
      ).toThrow(
        new Error(
          `${BLOCK}/sales.tsx imports glowyx-ui in a form the registry can't split: ${statement}`,
        ),
      );
    }
  });

  // The shadcn CLI writes cssVars.light into :root, where --radius takes effect; cssVars.theme
  // goes into @theme inline, which the :root value from shadcn init overrides.
  it("puts every :root token, radius included, in light", () => {
    const t = parseTokens(
      ":root{--radius:.75rem;--primary:oklch(0.5 0.2 280);}\n.dark{--primary:oklch(0.8 0.1 280);}",
    );
    expect(t).toEqual({
      light: { radius: ".75rem", primary: "oklch(0.5 0.2 280)" },
      dark: { primary: "oklch(0.8 0.1 280)" },
    });
  });

  // A theme item with no light tokens would install without a word and leave the app unstyled.
  it("refuses a stylesheet without a light or a dark block", () => {
    const light = ":host, :root { --primary: red; }";
    const dark = ":host(.dark), .dark { --primary: blue; }";
    expect(parseTokens(`${light}\n${dark}`)).toEqual({
      light: { primary: "red" },
      dark: { primary: "blue" },
    });
    expect(() => parseTokens(dark)).toThrow(
      new Error("tokens.css has no `:root {` block with tokens"),
    );
    expect(() => parseTokens(light)).toThrow(
      new Error("tokens.css has no `.dark {` block with tokens"),
    );
    // The selectors the other way round, which the pattern doesn't read.
    expect(() => parseTokens(`:root, :host { --primary: red; }\n${dark}`)).toThrow(/:root/);
  });

  it("adds the backdrop and shadow tokens for sources that read them", () => {
    const own = parseTokens(
      ":root { --overlay: a; --popup-shadow: b; } .dark { --overlay: c; --popup-shadow: d; }",
    );
    expect(cssVarsFor('"bg-[var(--overlay,red)]"', own)).toEqual({
      light: { overlay: "a" },
      dark: { overlay: "c" },
    });
    expect(cssVarsFor('"shadow-[shadow:var(--popup-shadow,none)]"', own)).toEqual({
      light: { "popup-shadow": "b" },
      dark: { "popup-shadow": "d" },
    });
    expect(cssVarsFor("/** The overlay and its popup shadow. */", own)).toBeUndefined();
  });

  it("adds the token that says which mode it is to sources that read it", () => {
    const own = parseTokens(":root { --glow-dark: 0; } .dark { --glow-dark: 1; }");
    expect(cssVarsFor('"opacity-[calc(0.26_+_0.1_*_var(--glow-dark,0))]"', own)).toEqual({
      light: { "glow-dark": "0" },
      dark: { "glow-dark": "1" },
    });
  });

  it("adds the colour of the shadows to a stylesheet that reads it", () => {
    const own = parseTokens(":root { --shadow-color: a; } .dark { --shadow-color: b; }");
    expect(cssVarsFor(".x { color: var(--shadow-color, #000); }", own)).toEqual({
      light: { "shadow-color": "a" },
      dark: { "shadow-color": "b" },
    });
  });

  it("adds glow tokens only for sources that use them", () => {
    const vars = cssVarsFor('const c = "var(--glow-2, oklch(0.7 0.19 30))";', tokens);
    expect(Object.keys(vars?.light ?? {})).toEqual(["glow-1", "glow-2", "glow-3"]);
    expect(Object.keys(vars?.dark ?? {})).toEqual(["glow-1", "glow-2", "glow-3"]);
    expect(
      cssVarsFor('<button className="bg-primary text-primary-foreground" />', tokens),
    ).toBeUndefined();
  });

  it("brings all five chart tokens with a source that reads one", () => {
    const vars = cssVarsFor('style={{ color: "var(--chart-3, oklch(0.65 0.13 82))" }}', tokens);
    const names = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"];
    expect(Object.keys(vars?.light ?? {})).toEqual(names);
    expect(Object.keys(vars?.dark ?? {})).toEqual(names);
    expect(vars?.light["chart-1"]).toBe("oklch(0.5 0.22 265)");
    expect(vars?.dark["chart-5"]).toBe("oklch(0.6 0.15 330)");
  });

  it("brings a scale with its text to a source that reads one of its steps", () => {
    const names = ["chart-scale-1", "chart-scale-2", "chart-scale-on-1", "chart-scale-on-2"];
    const block = names.map((name) => `--${name}: oklch(1 0 0);`).join("");
    const own = parseTokens(`:root{${block}--chart-6: red;}.dark{${block}--chart-6: red;}`);
    const vars = cssVarsFor('"var(--chart-scale-2, oklch(0.838 0.079 265))"', own);
    expect(Object.keys(vars?.light ?? {})).toEqual(names);
    expect(Object.keys(vars?.dark ?? {})).toEqual(names);
    expect(cssVarsFor('"bg-chart-6"', own)).toEqual({
      light: { "chart-6": "red" },
      dark: { "chart-6": "red" },
    });
  });

  it("brings the default of a role colour with a class that uses it", () => {
    const soft = "color-mix(in oklab, var(--primary) 12%, var(--background))";
    const roles = { "primary-soft": soft, link: "var(--primary)" };
    expect(roleColorsFor('"hover:bg-primary-soft/50"', roles)).toEqual({
      "color-primary-soft": `var(--primary-soft, ${soft})`,
    });
    expect(roleColorsFor('"bg-[color:--theme(--color-primary-soft)]"', roles)).toEqual({
      "color-primary-soft": `var(--primary-soft, ${soft})`,
    });
    // It has its default with it already, and a word is no class.
    expect(roleColorsFor('"bg-(--primary-soft,red)"; const link = 1;', roles)).toBeUndefined();
    const built = buildItem(packageItem("card", "components/ui/card.tsx"), {
      baseUrl: "https://x.test",
      tokens,
      roles,
      pkgDeps: {},
      barrel: new Map(),
      read: () => 'export const Card = () => <a className="text-link" />;\n',
    });
    expect(built.cssVars).toEqual({
      theme: { "color-link": "var(--link, var(--primary))" },
      light: {},
      dark: {},
    });
  });

  it("brings what a role colour is mixed from, which a project of shadcn's may lack", () => {
    const own = parseTokens(":root{--success: green;}.dark{--success: lime;}");
    const built = buildItem(packageItem("card", "components/ui/card.tsx"), {
      ...context,
      tokens: own,
      roles: { "success-soft": "color-mix(in oklab, var(--success) 12%, var(--background))" },
      read: () => 'export const Card = () => <a className="bg-success-soft" />;\n',
    });
    expect(built.cssVars).toMatchObject({ light: { success: "green" }, dark: { success: "lime" } });
    // Read as Tailwind's colour, it has to be there as well: Tailwind drops the whole class without it.
    expect(cssVarsFor('"text-[color:--theme(--color-success)]"', own)?.light).toEqual({
      success: "green",
    });
  });

  it("brings no chart tokens for another chart custom property", () => {
    expect(cssVarsFor("--chart-color: red", tokens)).toBeUndefined();
  });

  it("adds a status colour and its foreground when used as a Tailwind colour", () => {
    const vars = cssVarsFor('<span className="bg-success text-success-foreground" />', tokens);
    expect(vars?.light).toEqual({
      success: "oklch(0.5 0.1 150)",
      "success-foreground": "oklch(1 0 0)",
    });
  });

  // A class it doesn't know draws nothing in a project that copies the item.
  it("knows every Tailwind class that takes a colour", async () => {
    const tailwind = createRequire(import.meta.url).resolve("tailwindcss/index.css");
    const design = await __unstable__loadDesignSystem(
      '@import "tailwindcss"; @theme { --color-success: green; }',
      {
        loadStylesheet: async (path, base) => ({
          path,
          base,
          content: readFileSync(tailwind, "utf8"),
        }),
      },
    );
    const classes = design
      .getClassList()
      .map(([name]) => name)
      .filter((name) => name.endsWith("-success"));
    expect(classes).toContain("border-l-success");
    expect(classes.filter((name) => !cssVarsFor(`"hover:${name}/50"`, tokens))).toEqual([]);
    expect(cssVarsFor('"my-success data-success shadow-success-ish"', tokens)).toBeUndefined();
  });

  it("knows a colour by its variable, and a chart's or a glow's by its class", () => {
    const brought = (source: string) => Object.keys(cssVarsFor(source, tokens)?.light ?? {});
    const status = ["success", "success-foreground"];
    expect(brought('style={{ color: "var(--success)" }}')).toEqual(status);
    expect(brought('"bg-(--success-foreground)"')).toEqual(status);
    expect(brought('"fill-chart-2"')).toHaveLength(5);
    expect(brought('"bg-glow-2/20"')).toHaveLength(3);
  });

  // shadcn's Tailwind 4 theme defines destructive but no destructive-foreground.
  it("adds destructive-foreground, light and dark, when a source uses it", () => {
    const vars = cssVarsFor(
      '<button className="bg-destructive text-destructive-foreground hover:bg-destructive/90" />',
      tokens,
    );
    expect(vars).toEqual({
      light: { "destructive-foreground": "oklch(0.99 0.004 27)" },
      dark: { "destructive-foreground": "oklch(0.15 0.03 27)" },
    });
  });

  it("adds nothing for bg-destructive alone, which shadcn's theme defines", () => {
    expect(
      cssVarsFor('<span className="bg-destructive hover:bg-destructive/90" />', tokens),
    ).toBeUndefined();
  });

  it("builds an item with absolute registryDependencies and rewritten content", () => {
    const item: ManifestItem = {
      name: "dialog",
      type: "registry:ui",
      title: "Dialog",
      description: "A window over the page.",
      files: [{ path: "packages/ui/src/components/ui/dialog.tsx", type: "registry:ui" }],
    };
    const built = buildItem(item, {
      baseUrl: "https://x.test",
      tokens,
      pkgDeps: { "@base-ui/react": "^1.10.0", cn: "^0.5.2" },
      barrel: new Map(),
      read: () =>
        '"use client";\nimport { Dialog as BaseDialog } from "@base-ui/react/dialog";\nimport { cn } from "cn";\nimport { buttonVariants } from "./button.js";\n',
    });
    expect(built.$schema).toBe("https://ui.shadcn.com/schema/registry-item.json");
    expect(built.registryDependencies).toEqual(["https://x.test/r/button.json"]);
    expect(built.dependencies).toEqual(["@base-ui/react@^1.10.0", "cn@^0.5.2"]);
    const [file] = built.files;
    expect(file?.path).toBe("registry/glowyx/ui/dialog.tsx");
    expect(file?.content).toContain('from "@/registry/glowyx/ui/button"');
    expect(file?.content).not.toContain("./button.js");
    // Its type names its folder, so it needs no target.
    expect(file?.target).toBeUndefined();
    expect(built.cssVars).toBeUndefined();
  });

  it("refuses an item's file from outside the package and the blocks", () => {
    const item: ManifestItem = {
      name: "card-basic",
      type: "registry:component",
      title: "Card basic",
      description: "An example.",
      files: [{ path: "apps/docs/src/examples/card-basic.tsx", type: "registry:component" }],
    };
    expect(() =>
      buildItem(item, {
        baseUrl: "https://x.test",
        tokens,
        pkgDeps: {},
        barrel: new Map(),
        read: () => "",
      }),
    ).toThrow(
      new Error(
        "apps/docs/src/examples/card-basic.tsx is outside packages/ui/src and apps/docs/src/blocks",
      ),
    );
  });

  it("builds a block item from its imports", () => {
    const built = buildBlock(
      {
        "sales.tsx":
          '"use client";\nimport { Card, LineChart } from "glowyx-ui";\nimport { ArrowUpIcon } from "lucide-react";\nimport { rows } from "./data";\n',
        "data.ts": "export const rows = [];\n",
      },
      { "lucide-react": "^1.95.0" },
    );
    expect(built.type).toBe("registry:block");
    expect(built.registryDependencies).toEqual([
      "https://x.test/r/card.json",
      "https://x.test/r/line-chart.json",
    ]);
    expect(built.dependencies).toEqual(["lucide-react@^1.95.0"]);
    expect(built.files).toEqual([
      {
        path: "registry/glowyx/components/sales/sales.tsx",
        type: "registry:component",
        target: "@components/sales/sales.tsx",
        content:
          '"use client";\nimport { Card } from "@/registry/glowyx/ui/card";\nimport { LineChart } from "@/registry/glowyx/ui/line-chart";\nimport { ArrowUpIcon } from "lucide-react";\nimport { rows } from "./data";\n',
      },
      {
        path: "registry/glowyx/components/sales/data.ts",
        type: "registry:component",
        target: "@components/sales/data.ts",
        content: "export const rows = [];\n",
      },
    ]);
  });

  it("joins what a block's files import, and the tokens they use", () => {
    const built = buildBlock(
      {
        "sales.tsx":
          'import { cn } from "cn";\nimport { Card } from "glowyx-ui";\nimport type { ChartSeries } from "glowyx-ui";\nconst up = "text-success";\n',
        "trend.tsx":
          'import { LineChart } from "glowyx-ui";\nimport { ArrowUpIcon } from "lucide-react";\nconst line = "var(--chart-1)";\n',
      },
      { cn: "^0.5.2", "lucide-react": "^1.95.0" },
    );
    expect(built.dependencies).toEqual(["cn@^0.5.2", "lucide-react@^1.95.0"]);
    expect(built.registryDependencies).toEqual([
      "https://x.test/r/card.json",
      "https://x.test/r/chart-utils.json",
      "https://x.test/r/line-chart.json",
    ]);
    expect(built.cssVars).toMatchObject({
      light: { success: "oklch(0.5 0.1 150)", "chart-1": "oklch(0.5 0.22 265)" },
      dark: { success: "oklch(0.8 0.1 150)", "chart-1": "oklch(0.7 0.16 265)" },
    });
  });

  // From the path alone, shadcn 4.24.1 drops the block's folder on Windows, and wherever the
  // user's components folder isn't called "components".
  it("sends each of a block's files to the block's own folder", () => {
    const built = buildBlock({ "sales.tsx": "", "parts/row.tsx": "" });
    expect(built.files.map((file) => file.target)).toEqual([
      "@components/sales/sales.tsx",
      "@components/sales/parts/row.tsx",
    ]);
  });

  it("depends on an item that shares its name with one of the block's files", () => {
    const built = buildBlock({ "card.tsx": 'import { Card as Surface } from "glowyx-ui";\n' });
    expect(built.registryDependencies).toEqual(["https://x.test/r/card.json"]);
  });

  it("refuses a block's relative import of a file outside its item", () => {
    const build = (specifier: string) =>
      buildBlock({ "sales.tsx": `import { a } from "${specifier}";\n`, "data.ts": "" });
    // An example, another block's file of the same name, and one of its own its item doesn't list.
    for (const specifier of ["../../examples/card-basic", "../returns/data", "./rows"]) {
      expect(() => build(specifier)).toThrow(
        new Error(`${BLOCK}/sales.tsx imports "${specifier}", which isn't a file of its item`),
      );
    }
    expect(() => build("./data")).not.toThrow();
  });

  it("takes a folder in a block's import for the folder's index file", () => {
    const build = (specifier: string, index: string) =>
      buildBlock({
        "sales.tsx": "",
        "parts/row.tsx": `import { a } from "${specifier}";\n`,
        [index]: "",
      });
    for (const specifier of ["..", "../", "../index"]) {
      expect(() => build(specifier, "index.ts")).not.toThrow();
    }
    for (const specifier of [".", "./", "../parts", "../parts/"]) {
      expect(() => build(specifier, "parts/index.tsx")).not.toThrow();
      expect(() => build(specifier, "index.ts")).toThrow(
        new Error(`${BLOCK}/parts/row.tsx imports "${specifier}", which isn't a file of its item`),
      );
    }
  });

  it("reads no imports from a block's comments, and leaves them as they are", () => {
    const comments =
      '/** Built from "glowyx-ui", with rows from "./rows" and padding from "left-pad". */\n' +
      '// import { Card, LineChart } from "glowyx-ui";\n' +
      '/*\nimport { Card } from "glowyx-ui";\nimport pad from "left-pad";\n*/\n';
    const built = buildBlock(
      { "sales.tsx": `${comments}import { cn } from "cn";\n` },
      { cn: "^0.5.2" },
    );
    expect(built.files[0]?.content).toBe(`${comments}import { cn } from "cn";\n`);
    expect(built.dependencies).toEqual(["cn@^0.5.2"]);
    expect(built.registryDependencies).toEqual([]);
  });

  // Charts, filters and menus are full of these.
  it("takes no label, value or text in a block for an import", () => {
    for (const source of [
      '<LineChart label="Where visitors come from" description="By day" />',
      '<Label htmlFor="from">From</Label><Input id="from" />',
      'const action = { value: "import", label: "Import orders" };',
      'const range = ["from", "to"];',
      'const columns = [{ title: "Paid from" }, { title: "Paid to" }];',
      '<p>Orders we import from "Online store"</p>',
      'const usage = `\nimport pad from "left-pad";\n`;',
      "const usage = 'await import(\"left-pad\")';",
      'orders.import("left-pad");',
    ]) {
      const built = buildBlock({ "sales.tsx": source, "rows.json": '[{ "from": "2025-12-01" }]' });
      expect(built.dependencies).toEqual([]);
      expect(built.registryDependencies).toEqual([]);
    }
  });

  it("refuses a source with a lone backtick, which hides an import after it", () => {
    const source = [
      "const Help = () => <p>Press ` to open the console.</p>;",
      'const icons = import("left-pad");',
      "const name = `left`;",
    ].join("\n");
    expect(() => buildBlock({ "sales.tsx": source })).toThrow(/sales\.tsx has a backtick/);
    // In a string or a comment it hides nothing.
    const quoted = 'const key = "`"; // Press ` here.\n';
    expect(() => buildBlock({ "sales.tsx": quoted })).not.toThrow();
  });

  it("reads a regular expression whole, and takes no division or end of a tag for one", () => {
    const source = [
      "const fence = /^`{3}|[/`'\"]/m;",
      "const isTick = (text: string) => /`/.test(text);",
      "const half = (a + b) / 2; // `",
      'const Line = () => <a href="/">/ <br /></a>;',
      // biome-ignore lint/suspicious/noTemplateCurlyInString: it is source code
      'const end = `${"`".repeat(3)} of ${half > 1 ? `${half} lines` : "one"}`;',
      'import pad from "left-pad";',
      "const ratio = a / b;",
    ].join("\n");
    const built = buildBlock({ "sales.tsx": source }, { "left-pad": "^1.3.0" });
    expect(built.dependencies).toEqual(["left-pad@^1.3.0"]);
  });

  it("takes no // or /* in a block's strings for a comment", () => {
    for (const string of [
      '"https://x.test"',
      '"image/*"',
      "'image/*'",
      "`image/*`",
      "`\nimage/*`",
    ]) {
      const source = `const from = ${string}; const pad = import("left-pad"); /* The end. */\n`;
      expect(() => buildBlock({ "sales.tsx": source })).toThrow(/left-pad/);
    }
  });

  it("builds the theme item from the tokens", () => {
    const built = buildItem(
      { name: "theme", type: "registry:theme", title: "Theme", description: "Tokens.", files: [] },
      {
        baseUrl: "https://x.test",
        tokens,
        pkgDeps: {},
        barrel: new Map(),
        read: (path) =>
          path === "packages/ui/src/styles/theme-only.css"
            ? "@theme inline { --color-card: var(--card); --radius-sm: calc(var(--radius) * 0.75); --radius-lg: var(--radius); }"
            : "",
      },
    );
    expect(built.files).toEqual([]);
    expect(built.cssVars?.light).toMatchObject(tokens.light);
    expect(built.cssVars?.dark).toMatchObject(tokens.dark);
    // The corner steps go in the project's own @theme block, where shadcn's give other corners.
    expect(built.cssVars?.theme).toEqual({
      "radius-sm": "calc(var(--radius) * 0.75)",
      "radius-lg": "var(--radius)",
    });
    expect(built.cssVars?.light.radius).toBe("1rem");
  });

  // shadcn's own Sidebar reads eight tokens that ours doesn't have, and stays grey without them.
  it("colours shadcn's Sidebar with the theme, and with no other item", () => {
    const names = [...Object.keys(tokens.light), "ring", "accent", "accent-foreground"];
    const mode = (prefix: string) =>
      Object.fromEntries(
        [...names, "card", "card-foreground", "primary", "primary-foreground", "border"].map(
          (name) => [name, `${prefix} ${name}`],
        ),
      );
    const build = (type: string) =>
      buildItem(
        { name: "theme", type, title: "X", description: "X.", files: [] },
        {
          baseUrl: "https://x.test",
          tokens: { light: mode("light"), dark: mode("dark") },
          pkgDeps: {},
          barrel: new Map(),
          read: () => "--radius-lg: var(--radius);",
        },
      );
    const sidebar = (map: Record<string, string> = {}) =>
      Object.fromEntries(Object.entries(map).filter(([name]) => name.startsWith("sidebar")));
    const { cssVars } = build("registry:theme");
    for (const prefix of ["light", "dark"] as const) {
      expect(sidebar(cssVars?.[prefix])).toEqual({
        sidebar: `${prefix} card`,
        "sidebar-foreground": `${prefix} card-foreground`,
        "sidebar-primary": `${prefix} primary`,
        "sidebar-primary-foreground": `${prefix} primary-foreground`,
        "sidebar-accent": `${prefix} accent`,
        "sidebar-accent-foreground": `${prefix} accent-foreground`,
        "sidebar-border": `${prefix} border`,
        "sidebar-ring": `${prefix} ring`,
      });
    }
    expect(build("registry:ui").cssVars).toBeUndefined();
  });

  it("builds another theme from its own file, over what it leaves to the default", () => {
    const files: Record<string, string> = {
      "packages/ui/src/styles/theme-only.css": "--radius-lg: var(--radius);",
      "packages/ui/src/themes/moss.css":
        "/* Moss. */ @layer theme { :host, :root { --background: ivory; --success: green; } :host(.dark), .dark { --background: black; } }",
    };
    const read = (path: string) => files[path] ?? "";
    const moss = { ...theme, name: "moss" };
    const { cssVars } = buildItem(moss, { ...context, read });
    expect(cssVars?.light).toMatchObject({
      ...tokens.light,
      background: "ivory",
      success: "green",
    });
    expect(cssVars?.dark).toMatchObject({ ...tokens.dark, background: "black" });
    expect(() => buildItem({ ...theme, name: "fern" }, { ...context, read })).toThrow(
      new Error("packages/ui/src/themes/fern.css has no `:root {` block with tokens"),
    );
  });

  it("brings the wireframe mode with every theme, shadcn's Sidebar included", () => {
    const wireframe = { light: { card: "white", radius: "0rem" }, dark: { card: "gray" } };
    const { css } = buildItem(theme, { ...context, wireframe });
    expect(css).toMatchObject({
      ".wireframe.wireframe": { "--card": "white", "--radius": "0rem", "--sidebar": "white" },
      ".wireframe.dark, .wireframe .dark, .dark .wireframe": {
        "--card": "gray",
        "--sidebar": "gray",
      },
    });
    const button = packageItem("button", "components/ui/button.tsx");
    expect(buildItem(button, { ...context, wireframe }).css).toBeUndefined();
  });

  it("takes a theme's own hover back in the wireframe mode", () => {
    const sheet = `--radius-lg: var(--radius); @layer theme {
      :root { --primary: red; --primary-hover: maroon; } .dark { --primary: pink; --primary-hover: ivory; } }`;
    const wireframe = { light: { primary: "gray" }, dark: { primary: "silver" } };
    const moss = { ...theme, name: "moss" };
    const painted = ["primary-hover"];
    const { css } = buildItem(moss, { ...context, wireframe, painted, read: () => sheet });
    expect(css).toMatchObject({
      ".wireframe.wireframe": { "--primary": "gray", "--primary-hover": "initial" },
      ".wireframe.dark, .wireframe .dark, .dark .wireframe": {
        "--primary": "silver",
        "--primary-hover": "initial",
      },
    });
  });

  it("takes the hover of the theme before back with the default theme", () => {
    const { cssVars } = buildItem(theme, { ...context, painted: ["primary-hover"] });
    expect(cssVars?.light).toMatchObject({ ...tokens.light, "primary-hover": "initial" });
    expect(cssVars?.dark).toMatchObject({ ...tokens.dark, "primary-hover": "initial" });
  });

  it("passes a font on as the CLI takes it", () => {
    const font = {
      family: "'Inter Variable', sans-serif",
      provider: "google",
      import: "Inter",
      variable: "--font-sans",
      subsets: ["latin"],
      dependency: "@fontsource-variable/inter",
    } as const;
    const item = { name: "inter", type: "registry:font", title: "Inter", description: "Text." };
    const built = buildItem({ ...item, files: [], font }, context);
    expect(built).toMatchObject({ type: "registry:font", files: [], font });
    expect([built.dependencies, built.css]).toEqual([[], undefined]);
  });

  // From the package alone the CLI imports a font's regular weight and nothing else.
  it("brings every weight of a font that isn't variable", () => {
    const font = {
      family: "'Lora', serif",
      provider: "google",
      import: "Lora",
      variable: "--font-serif",
      weight: ["400", "700"],
      dependency: "@fontsource/lora",
    } as const;
    const item = { name: "lora", type: "registry:font", title: "Lora", description: "Text." };
    const built = buildItem({ ...item, files: [], font }, context);
    expect(built.dependencies).toEqual(["@fontsource/lora"]);
    expect(built.css).toEqual({ '@import "@fontsource/lora/700.css"': {} });
  });

  it("refuses a theme without corner steps", () => {
    expect(() => parseCorners("@theme inline { --color-card: var(--card); }")).toThrow(
      new Error("theme-only.css has no --radius-<step> variables"),
    );
  });

  // cssVars holds only variables. The CLI merges `css` into the project's stylesheet, where the
  // layer leaves a color-scheme of the project's own in force.
  it("sets color-scheme with the theme, and with no other item", () => {
    const build = (type: string) =>
      buildItem(
        { name: "theme", type, title: "X", description: "X.", files: [] },
        {
          baseUrl: "https://x.test",
          tokens,
          pkgDeps: {},
          barrel: new Map(),
          read: () => "--radius-lg: var(--radius);",
        },
      );
    expect(build("registry:theme").css).toEqual({
      "@layer theme": { ":root": { "color-scheme": "light" } },
      ".dark": { "color-scheme": "dark" },
    });
    expect(build("registry:ui").css).toBeUndefined();
  });

  it("serves classes that give the page other colours or corners in no layer, and others in theirs", () => {
    const read = (path: string) => readFileSync(join(import.meta.dirname, "../..", path), "utf8");
    const layer = /^@layer theme \{\n([\s\S]*?)^\}$/gm;
    const layered = (css: string) =>
      Array.from(css.matchAll(layer), ([, rules = ""]) => rules).join("");
    const plain = (css: string) => css.replace(/\s+/g, "");
    const sheets = (name: string) => {
      const item = packageItem(name, `themes/${name}.css`);
      const ctx = { baseUrl: "https://x.test", tokens, pkgDeps: {}, barrel, read };
      return [
        read(item.files[0]?.path ?? ""),
        buildItem(item, ctx).files[0]?.content ?? "",
      ] as const;
    };
    const colours = ["preset-brand", "preset-gray", "preset-night", "mode-signals"];
    for (const name of [...colours, "preset-radius"]) {
      const [ours, copied] = sheets(name);
      expect(plain(copied), name).toContain(plain(layered(ours)));
      // What is still in one are the switches between day and night, which no project sets.
      const set = layered(copied).replace(/--glowyx-if-(?:light|dark):/g, "");
      expect(set, name).not.toMatch(/--[\w-]+:/);
    }
    // The mode for more contrast works without a class, so a project's own colours have to win over it.
    for (const name of ["preset-density", "mode-contrast"]) {
      const [ours, copied] = sheets(name);
      expect(layered(copied), name).toContain(layered(ours));
      expect(copied.split("@layer theme").length, name).toBeGreaterThanOrEqual(
        ours.split("@layer theme").length,
      );
    }
  });
});

// check.ts uses this to hold lib files free of the directive, so it must see one that comes after
// a comment, and must not take a comment that names the directive for the directive itself.
describe("startsWithUseClient", () => {
  it("finds the directive at the start of the file", () => {
    expect(startsWithUseClient('"use client";\nimport { cn } from "cn";\n')).toBe(true);
    expect(startsWithUseClient('\n\n  "use client";\n')).toBe(true);
  });

  it("finds the directive after a line comment", () => {
    expect(startsWithUseClient('// note\n"use client";\nimport { cn } from "cn";\n')).toBe(true);
    expect(startsWithUseClient('// one\n// two\n\n"use client";\n')).toBe(true);
  });

  it("finds the directive after a block or JSDoc comment", () => {
    expect(startsWithUseClient('/* note */ "use client";\n')).toBe(true);
    expect(startsWithUseClient('/**\n * Joins classes.\n */\n"use client";\n')).toBe(true);
    expect(startsWithUseClient('/* one */\n// two\n"use client";\n')).toBe(true);
  });

  it("finds the directive in single quotes", () => {
    expect(startsWithUseClient("'use client';\nimport { cn } from \"cn\";\n")).toBe(true);
  });

  it("is false for a file without the directive", () => {
    expect(startsWithUseClient('import { cn } from "cn";\n')).toBe(false);
    expect(startsWithUseClient("")).toBe(false);
    // A directive only counts before the first statement.
    expect(startsWithUseClient('import { cn } from "cn";\n"use client";\n')).toBe(false);
  });

  it("is false for a comment that only mentions the directive", () => {
    expect(
      startsWithUseClient(
        '/**\n * Kept free of "use client" so any module can import it.\n */\nimport { cn } from "cn";\n',
      ),
    ).toBe(false);
    expect(startsWithUseClient('// "use client" is not needed here\nexport const a = 1;\n')).toBe(
      false,
    );
  });
});

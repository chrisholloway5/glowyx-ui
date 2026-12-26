import { describe, expect, it } from "vitest";
import { barrelProblems, entryPointProblems, exportedNames, extraNames } from "./entry-points.ts";

const index =
  'export { Button } from "./components/ui/button.js";\nexport { Card, CardTitle, } from "./components/ui/card.js";\n';
const entry = (module: string) => ({
  types: `./dist/${module}.d.ts`,
  default: `./dist/${module}.js`,
});
const icons = { "./icons/a*": entry("icons/icons-a"), "./icons/b*": entry("icons/icons-b") };
const good = {
  ".": entry("index"),
  "./button": entry("components/ui/button"),
  "./card": entry("components/ui/card"),
  "./icons": entry("icons/index"),
  ...icons,
  "./styles.css": { types: "./dist/styles.css.d.ts", default: "./dist/styles.css" },
  "./theme.css": { types: "./dist/theme.css.d.ts", default: "./dist/theme.css" },
  "./tokens.json": "./dist/tokens.json",
  "./tokens.resolver.json": "./dist/tokens.resolver.json",
  "./package.json": "./package.json",
};
const files = new Set(
  Object.values(good).flatMap((each) => (typeof each === "string" ? [each] : Object.values(each))),
);

describe("entryPointProblems", () => {
  it("passes one entry for each module the barrel takes something from", () => {
    expect(entryPointProblems(good, index, files, icons)).toEqual([]);
  });

  it("names a module that has no entry", () => {
    const { "./card": _, ...exports } = good;
    expect(entryPointProblems(exports, index, files, icons)).toEqual([
      'package.json lacks the export "./card": {"types":"./dist/components/ui/card.d.ts","default":"./dist/components/ui/card.js"}',
    ]);
  });

  it("names an entry for something the barrel doesn't have", () => {
    const exports = { ...good, "./merge-class-name": entry("lib/merge-class-name") };
    const all = new Set([...files, ...Object.values(entry("lib/merge-class-name"))]);
    expect(entryPointProblems(exports, index, all, icons)).toEqual([
      'package.json exports "./merge-class-name", which dist/index.js doesn\'t',
    ]);
  });

  it("names an entry that leads to another module, lacks its types or has a pattern", () => {
    for (const wrong of [
      entry("components/ui/card"),
      "./dist/components/ui/button.js",
      { default: "./dist/components/ui/button.js" },
      { default: "./dist/components/ui/button.js", types: "./dist/components/ui/button.d.ts" },
    ]) {
      expect(entryPointProblems({ ...good, "./button": wrong }, index, files, icons)).toEqual([
        expect.stringMatching(/^package\.json lacks the export "\.\/button": /),
      ]);
    }
    expect(
      entryPointProblems({ ...good, "./*": entry("components/ui/*") }, index, files, icons),
    ).toEqual([
      'package.json exports "./*", which dist/index.js doesn\'t',
      "package.json exports ./dist/components/ui/*.d.ts, which the build didn't write",
      "package.json exports ./dist/components/ui/*.js, which the build didn't write",
    ]);
  });

  it("names the icons when their paths are missing, or lead to nothing", () => {
    const { "./icons/b*": _, ...exports } = good;
    expect(entryPointProblems(exports, index, files, icons)).toEqual([
      'package.json lacks the export "./icons/b*": {"types":"./dist/icons/icons-b.d.ts","default":"./dist/icons/icons-b.js"}',
    ]);
    const without = new Set([...files].filter((file) => !file.includes("icons/")));
    expect(entryPointProblems(good, index, without, icons)).toEqual([
      "package.json exports ./dist/icons/index.d.ts, which the build didn't write",
      "package.json exports ./dist/icons/index.js, which the build didn't write",
      "package.json exports ./dist/icons/icons-a.d.ts, which the build didn't write",
      "package.json exports ./dist/icons/icons-a.js, which the build didn't write",
      "package.json exports ./dist/icons/icons-b.d.ts, which the build didn't write",
      "package.json exports ./dist/icons/icons-b.js, which the build didn't write",
    ]);
  });

  // TypeScript 7 rejects `import "glowyx-ui/styles.css"` when nothing says what it is.
  it("names a stylesheet without types", () => {
    for (const wrong of ["./dist/styles.css", { default: "./dist/styles.css" }]) {
      expect(entryPointProblems({ ...good, "./styles.css": wrong }, index, files, icons)).toEqual([
        'package.json lacks the export "./styles.css": {"types":"./dist/styles.css.d.ts","default":"./dist/styles.css"}',
      ]);
    }
  });

  it("asks for a path to each theme and each colour scale that was built", () => {
    const css = (name: string) => ({ types: `./dist/${name}.d.ts`, default: `./dist/${name}` });
    const more = {
      "./theme-only.css": css("theme-only.css"),
      "./themes/ocean.css": css("themes/ocean.css"),
      "./colors.css": css("colors.css"),
      "./colors/teal.css": css("colors/teal.css"),
    };
    const all = new Set([...files, ...Object.values(more).flatMap((each) => Object.values(each))]);
    expect(entryPointProblems({ ...good, ...more }, index, all, icons)).toEqual([]);
    expect(entryPointProblems(good, index, all, icons)).toEqual([
      expect.stringContaining('package.json lacks the export "./theme-only.css": '),
      expect.stringContaining('package.json lacks the export "./themes/ocean.css": '),
      expect.stringContaining('package.json lacks the export "./colors.css": '),
      expect.stringContaining('package.json lacks the export "./colors/teal.css": '),
    ]);
    // tokens.css is a part of theme.css, not a stylesheet to import.
    expect(
      entryPointProblems(good, index, new Set([...files, "./dist/tokens.css"]), icons),
    ).toEqual([]);
  });

  // Each is a documented import that nothing else in the build looks up by its name.
  it("names a stylesheet, the barrel or package.json when it has no entry", () => {
    for (const path of [".", "./styles.css", "./theme.css", "./package.json"] as const) {
      const { [path]: _, ...exports } = good;
      expect(entryPointProblems(exports, index, files, icons)).toEqual([
        expect.stringContaining(`package.json lacks the export "${path}": `),
      ]);
    }
  });

  it("names a file that isn't there", () => {
    const some = new Set([...files].filter((file) => file !== "./dist/styles.css.d.ts"));
    expect(entryPointProblems(good, index, some, icons)).toEqual([
      "package.json exports ./dist/styles.css.d.ts, which the build didn't write",
    ]);
  });

  it("names two modules that would share a path", () => {
    const twice = `${index}export { button } from "./lib/button.js";\n`;
    expect(entryPointProblems(good, twice, files, icons)).toContain(
      'dist/index.js takes from two modules called "button"',
    );
  });
});

describe("barrelProblems", () => {
  const barrel =
    '// Written.\n\nexport { Button, type ButtonProps } from "./button.js";\nexport type { Side } from "./side.js";\n';

  it("passes types that name what the barrel names", () => {
    expect(barrelProblems(barrel, barrel)).toEqual([]);
  });

  it("names what only one of them has", () => {
    const types = 'export { Button, Card, type ButtonProps } from "./button.js";\n';
    expect(barrelProblems(barrel, types)).toEqual([
      "dist/index.d.ts lacks Side",
      "dist/index.d.ts has Card, and src/index.ts doesn't",
    ]);
  });
});

describe("exportedNames", () => {
  it("reads every way a .d.ts names an export", () => {
    const types = `import { type VariantProps } from "x";
export { Button, type ButtonProps, } from "./button.js";
export type { ToggleOwnProps };
export { a as b };
export declare const Menu: typeof Base.Root;
export declare function useInView(): boolean;
export interface MenuProps extends Base.Props {
    export?: string;
}
export type Side = "left" | "right";
declare const own: number;
export {};
`;
    expect(exportedNames(types)).toEqual([
      "Button",
      "ButtonProps",
      "ToggleOwnProps",
      "b",
      "Menu",
      "useInView",
      "MenuProps",
      "Side",
    ]);
  });

  it("takes an export that it can't read the names of for a name of its own", () => {
    expect(exportedNames('export * from "./a.js";\nexport default Button;\n')).toEqual([
      "*",
      "default",
    ]);
  });
});

describe("extraNames", () => {
  const barrel = 'export { Menu, type MenuProps } from "./components/ui/menu.js";\n';

  it("passes a path that gives nothing the barrel lacks", () => {
    const menu = "export declare const Menu: 1;\nexport type MenuProps = {};\n";
    expect(extraNames(new Map([["./menu", menu]]), barrel)).toEqual([]);
  });

  it("names what a path gives and the barrel doesn't", () => {
    const menu = "export declare const Menu: 1;\nexport declare const menuClasses: string;\n";
    expect(extraNames(new Map([["./menu", menu]]), barrel)).toEqual(["./menu menuClasses"]);
  });
});

/**
 * Tailwind says nothing of a class that it doesn't know, and the type check doesn't either: it draws
 * nothing, and only a picture at the right width shows it. `@2xl:max-@5xl:flex` is one, as that range is
 * written `@2xl:@max-5xl:flex`. A template's classes are copied as they are, so each has to be known.
 */
import { join } from "node:path";
import { __unstable__loadDesignSystem } from "@tailwindcss/node";
import { parseSync } from "vite";
import { describe, expect, it } from "vitest";
import { blockFiles, loadLibrary } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { type BarrelEntry, splitBarrelImports } from "./lib.ts";

interface Node {
  type: string;
  [key: string]: unknown;
}

/** These name an element for the classes of others, or a mode. */
const marks = /^((group|peer)(\/[\w-]+)?|glowyx|dark|light)$/;
/** With a variant before it, as `hover:underline` and `@max-2xl/section:hidden`. */
const varied =
  /^(?:[*@a-z][\w@/*-]*(?:\[\S*?\]|\(\S*?\))?(?:\/[\w-]+)?|\[\S+?\]):[!@a-z[-][^\s;{}]*$/;
const address = /^(https?|mailto|tel|sms|data|blob):/;
/** They take a selector, which may look like a class: `li:first-child`. */
const selects = /^(querySelector(All)?|closest|matches)$/;

const nameOf = (node: unknown) => String((node as Node | undefined)?.name);

/** The classes in a source: all in a `className` and in `cn(…)`, elsewhere those with a variant. */
function classesIn(path: string, source: string): string[] {
  const found = new Set<string>();
  const add = (text: string, sure: boolean) => {
    for (const word of text.split(/\s+/)) {
      if (word && (sure || (varied.test(word) && !address.test(word)))) found.add(word);
    }
  };
  const walk = (node: unknown, sure: boolean): void => {
    if (Array.isArray(node)) {
      for (const one of node) walk(one, sure);
      return;
    }
    if (typeof node !== "object" || node === null) return;
    const { type, ...parts } = node as Node;
    if (type === "ImportDeclaration" || type === "MemberExpression") return;
    // What is compared is no class: `look === "open"`.
    if (type === "BinaryExpression" && parts.operator !== "+") return;
    if (type === "Literal" && typeof parts.value === "string") add(parts.value, sure);
    if (type === "TemplateElement") add((parts.value as { cooked: string }).cooked, sure);
    let within = sure;
    if (type === "JSXAttribute") within = /^(className|.+ClassName)$/.test(nameOf(parts.name));
    if (type === "CallExpression") {
      const callee = parts.callee as Node;
      if (selects.test(nameOf(callee.property))) return;
      within = /^(cn|cva)$/.test(nameOf(callee));
    }
    for (const part of Object.values(parts)) walk(part, within);
  };
  walk(parseSync(path, source).program, false);
  return [...found].filter((word) => !marks.test(word));
}

const design = await __unstable__loadDesignSystem(
  '@import "tailwindcss"; @import "./theme-only.css"; @custom-variant dark (&:where(.dark, .dark *));',
  { base: join(repo, "packages/ui/src/styles") },
);
const unknown = (classes: string[]) => {
  const css = design.candidatesToCss(classes);
  return classes.filter((_, at) => css[at] === null);
};

describe("the classes of a template", () => {
  it("are found wherever they stand, and nothing else is taken for one", () => {
    const source = `
      const columns = { 2: "@2xl:grid-cols-2", 3: "@2xl:max-@5xl:flex", more: "https://a.example" };
      export const Page = ({ look, list }) => (
        <a title="Note: read it" className={cn("group/a flx", look === "open" && "mt-4")}>
          <Icon label="flex" iconClassName={"size-5 " + columns[2]} />
          <Icon className={list.current?.querySelector("li:first-child") ? "p-2" : \`p-3 \${look}\`} />
        </a>
      );`;
    const found = classesIn("page.tsx", source).sort();
    const right = ["@2xl:grid-cols-2", "mt-4", "p-2", "p-3", "size-5"];
    expect(found).toEqual(["@2xl:max-@5xl:flex", "flx", ...right].sort());
    expect(unknown(found)).toEqual(["@2xl:max-@5xl:flex", "flx"]);
  });

  it("are all known to Tailwind and to the theme", async () => {
    const library = await loadLibrary();
    const blocks = library.items.filter(({ kind }) => kind === "block");
    expect(blocks.length).toBeGreaterThan(0);
    const wrong = blocks.flatMap(({ id }) =>
      blockFiles(library, id).flatMap((path) =>
        unknown(classesIn(path, library.read(path))).map((name) => `${path}: ${name}`),
      ),
    );
    expect(wrong).toEqual([]);
  });
});

/** Knows every name, so that only the form of an import can be wrong. */
class AnyName extends Map<string, BarrelEntry> {
  override get(): BarrelEntry {
    return { from: "./copied" };
  }
}

it("take from the library only in a form that the copy registry can split", async () => {
  // One that can't be split stops the whole registry, and the build of the docs with it.
  const library = await loadLibrary();
  const split = (path: string) => splitBarrelImports(library.read(path), path, new AnyName());
  const wrong = library.items
    .filter(({ kind }) => kind === "block")
    .flatMap(({ id }) => blockFiles(library, id))
    .flatMap((path) => {
      try {
        split(path);
        return [];
      } catch (error) {
        return [String(error)];
      }
    });
  expect(wrong).toEqual([]);
});

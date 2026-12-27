import { existsSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext, Script } from "node:vm";
import type { Kind } from "../../apps/docs/src/content/item.ts";
import { kinds } from "../../apps/docs/src/content/kinds.ts";
import { type Library, sourcesOf } from "../items/library.ts";
import { lastRelease } from "../release/contents.ts";
import { versionAfter } from "../roadmap/plan.ts";
import { camel, pascal } from "../sync/docs-lists.ts";
import { formatted } from "../sync/files.ts";
import { aKind, idProblem, Problems } from "../sync/problems.ts";
import { loadGroups, startOfTheme } from "../theme/tokens.ts";
import { choices, skeletons } from "./skeletons.ts";

/**
 * "Date Picker" for `date-picker`, and "Forest" for `theme-forest`. A hook is called as it is in code, shared
 * code and a template as a sentence.
 */
export function titleOf(kind: Kind, id: string): string {
  if (kind === "hook") return id.replace(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase());
  const text = (kind === "theme" ? id.replace(/^theme-/, "") : id).replaceAll("-", " ");
  if (kind === "lib" || kind === "block") return text.charAt(0).toUpperCase() + text.slice(1);
  return text.replace(/(^| )[a-z]/g, (first) => first.toUpperCase());
}

/** What the piece is called in its own source. A theme and a font have none. */
function nameInCode(kind: Kind, id: string): string | undefined {
  if (kind === "theme" || kind === "font") return undefined;
  return kind === "hook" || kind === "lib" ? camel(id) : pascal(id);
}

/** Whether JavaScript has a name already: as a global, such as `Map`, or as a word, such as `delete`. */
function isOfTheLanguage(name: string): boolean {
  if (runInNewContext("Object.getOwnPropertyNames(globalThis)").includes(name)) return true;
  try {
    new Script(`"use strict"; async () => { const ${name} = 1; };`);
    return false;
  } catch {
    return true;
  }
}

/**
 * The files of a new piece, by path, as the linter wants them. Throws `Problems` when it can't be
 * called that, when it needs a category, or when one of its files is there already.
 */
export function newPiece(
  library: Library,
  kind: string,
  id: string,
  given: { title?: string | undefined; category?: string | undefined } = {},
): [string, string][] {
  if (!isKind(kind)) {
    throw new Problems(`no kind is called "${kind}". There are ${Object.keys(kinds).join(", ")}`);
  }
  const wrong = idProblem(id);
  if (wrong) throw new Problems(wrong);
  if (kind === "hook" && !id.startsWith("use-")) {
    throw new Problems(`the id of a hook starts with "use-": "use-${id}"`);
  }
  if (kind === "theme" && !id.startsWith("theme-")) {
    throw new Problems(`the id of a theme starts with "theme-": "theme-${id}"`);
  }
  const taken = library.byId.get(id);
  if (taken) throw new Problems(`"${id}" is taken: it is ${aKind(taken.kind)}, "${taken.title}"`);
  const near = library.items.find((item) => camel(item.id) === camel(id));
  if (near) {
    throw new Problems(`"${id}" is too near to "${near.id}": in code both are ${camel(id)}`);
  }
  const name = nameInCode(kind, id);
  if (name && isOfTheLanguage(name)) {
    throw new Problems(
      `"${id}" can't be the id of ${aKind(kind)}: in code it is ${name}, and JavaScript has that already`,
    );
  }
  const [source] = sourcesOf(library, id);
  if (source) throw new Problems(`"${id}" is taken: ${source}`);

  const known: readonly string[] | undefined =
    kind in choices ? choices[kind as keyof typeof choices] : undefined;
  if (known && !known.includes(given.category ?? "")) {
    throw new Problems(`${aKind(kind)} needs --category, one of ${known.join(", ")}`);
  }
  if (!known && given.category) throw new Problems(`${aKind(kind)} has one category: leave it out`);

  const title = given.title ?? titleOf(kind, id);
  if (/["\\`\n]/.test(title)) throw new Problems("a title has no quotes and no backslash");
  const piece = { id, title, category: given.category };
  const own = () => {
    if (kind === "theme") return { ...piece, values: startOfTheme(loadGroups(library.root)) };
    if (kind !== "template") return piece;
    return { ...piece, since: versionAfter(library, lastRelease(library).version) };
  };
  const files = skeletons[kind](own());
  const there = Object.keys(files).filter((path) => existsSync(join(library.root, path)));
  if (there.length > 0)
    throw new Problems(there.map((path) => `${path}: is there already`).join("\n"));

  const texts = Object.entries(files);
  const notes = texts.filter(([path]) => path.endsWith(".md"));
  return [...formatted(texts.filter(([path]) => !path.endsWith(".md"))), ...notes];
}

const isKind = (kind: string): kind is Kind => Object.hasOwn(kinds, kind);

/** What a person still has to write: "<path>:<line> <what>". */
export function toDos(files: readonly (readonly [string, string])[]): string[] {
  return files.flatMap(([path, text]) =>
    text.split("\n").flatMap((line, index) => {
      const [, what] = line.match(/TODO: (.+?)(?: \*\/\}?)?$/) ?? [];
      // In a text, what follows the last quote is code.
      return what ? [`${path}:${index + 1} ${what.replace(/"[\s,)}\]]*$/, "")}`] : [];
    }),
  );
}

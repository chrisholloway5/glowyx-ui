/** Reads what a source file exports and imports, without a build. */
import { parseSync } from "vite";

export interface Exported {
  name: string;
  /** Whether it is a type only, so that a build leaves nothing of it. */
  type: boolean;
}

export interface Imported {
  /** The module as the source names it. */
  from: string;
  /** The names it takes, by the names they have there. Empty for all of it, or for its effect alone. */
  names: readonly string[];
}

export interface ModuleFacts {
  /** Each name once: overloads are several declarations of one, and so are a value and its type. */
  exports: readonly Exported[];
  imports: readonly Imported[];
  /** What the source holds that nobody can make a list from. */
  problems: readonly string[];
}

export function readModule(path: string, source: string): ModuleFacts {
  const { errors, module } = parseSync(path, source);
  const [error] = errors;
  if (error) return { exports: [], imports: [], problems: [`can't be read: ${error.message}`] };
  const problems: string[] = [];
  // By name, with whether it is a type only.
  const exports = new Map<string, boolean>();
  const imports: Imported[] = module.staticImports.map(({ moduleRequest, entries }) => ({
    from: moduleRequest.value,
    names: entries.flatMap(({ importName }) => importName.name ?? []),
  }));
  for (const { entries } of module.staticExports) {
    for (const { exportName, importName, isType, moduleRequest } of entries) {
      if (moduleRequest) {
        const names = importName.name ? [importName.name] : [];
        imports.push({ from: moduleRequest.value, names });
      }
      const { name } = exportName;
      if (name) exports.set(name, isType && exports.get(name) !== false);
      else if (exportName.kind === "Default") problems.push("has a default export: give it a name");
      // `export {}` has no entry, so this is `export *`.
      else problems.push("exports all of another file: name what it passes on");
    }
  }
  // A lazy import is one all the same, when it names the file in so many words.
  for (const { moduleRequest } of module.dynamicImports) {
    const [, from] =
      source.slice(moduleRequest.start, moduleRequest.end).match(/^["'](.+)["']$/) ?? [];
    if (from) imports.push({ from, names: [] });
  }
  return { exports: Array.from(exports, ([name, type]) => ({ name, type })), imports, problems };
}

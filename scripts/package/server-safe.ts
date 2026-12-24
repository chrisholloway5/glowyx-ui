import { posix } from "node:path";
import { startsWithUseClient } from "../registry/lib.ts";

/**
 * What a server component can't call: createContext, and every hook but those that React has on the
 * server too and Base UI's useRender, which only merges props.
 */
const browserCall =
  /\b(?!(?:useRender|useId|useMemo|useCallback|useDebugValue)\b)(use[A-Z]\w*|createContext)\s*\(/g;

/** The code without its comments. */
const codeOf = (source: string) => source.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");

/** What a script takes from files of ours: the names of each import or re-export, and its file. */
const ourImports = /(?:\{([^{}]*)\}\s*)?\bfrom\s*["'](\.[^"']+)["']/g;

/** The names between an import's braces, as the other file has them. */
const namesIn = (braces: string) =>
  braces
    .split(",")
    .map((name) => name.trim().replace(/^type | as .+$/g, ""))
    .filter(Boolean);

/** Our own hooks are read where they are written, so only a call of somebody else's counts. */
function browserCalls(source: string): string[] {
  const code = codeOf(source);
  const ours = new Set([
    ...Array.from(code.matchAll(/\bfunction (use[A-Z]\w*)/g), ([, name]) => name),
    ...Array.from(code.matchAll(ourImports), ([, braces = ""]) => namesIn(braces)).flat(),
  ]);
  return Array.from(code.matchAll(browserCall), ([, name]) => name)
    .filter((name) => !ours.has(name))
    .map((name) => `${name}()`);
}

/**
 * Checks where the built files carry "use client". Those `listed` are plain markup a server
 * component can render, so they have no directive, and neither they nor what they import may need
 * one. They may draw a component of a file that has it, which is all a server can do with one. Every other component and hook starts with it. `sources` holds each built script by its path.
 */
export function serverSafeProblems(
  sources: ReadonlyMap<string, string>,
  listed: readonly string[],
): string[] {
  const problems: string[] = [];

  const checkImports = (path: string, from: string, seen: Set<string>) => {
    const imports = codeOf(sources.get(from) ?? "").matchAll(ourImports);
    for (const [, braces = "", specifier = ""] of imports) {
      const module = posix.join(posix.dirname(from), specifier);
      const source = sources.get(module) ?? "";
      if (startsWithUseClient(source)) {
        const names = namesIn(braces);
        if (names.length > 0 && names.every((name) => /^[A-Z][A-Za-z\d]*[a-z]/.test(name)))
          continue;
        problems.push(`${path} imports ${module}, which starts with "use client"`);
        continue;
      }
      if (seen.has(module)) continue;
      seen.add(module);
      for (const call of browserCalls(source)) {
        problems.push(`${path} imports ${module}, which calls ${call} and so needs "use client"`);
      }
      checkImports(path, module, seen);
    }
  };

  for (const path of listed) {
    const source = sources.get(path);
    if (source === undefined) {
      problems.push(`${path} is listed as server-safe but was not built`);
      continue;
    }
    if (startsWithUseClient(source)) {
      problems.push(`${path} is listed as server-safe but starts with "use client"`);
    }
    for (const call of browserCalls(source)) {
      problems.push(`${path} calls ${call}, which needs "use client"`);
    }
    checkImports(path, path, new Set([path]));
  }

  for (const [path, source] of sources) {
    if (!/^dist\/(components\/.+|hooks\/[^/]+)\.js$/.test(path) || listed.includes(path)) continue;
    if (!startsWithUseClient(source)) {
      problems.push(`${path} does not start with "use client", and is not listed as server-safe`);
    }
  }
  return [...new Set(problems)];
}

import { posix } from "node:path";
import { startsWithUseClient } from "../registry/lib.ts";

/**
 * The components and hooks with no state, no effects and no handlers: they have no "use client", so
 * a server component renders them and the page ships none of their code.
 */
export const serverSafe: readonly string[] = [
  "dist/components/ui/alert.js",
  "dist/components/ui/badge.js",
  "dist/components/ui/breadcrumbs.js",
  "dist/components/ui/card.js",
  "dist/components/ui/kbd.js",
  "dist/components/ui/label.js",
  "dist/components/ui/pagination.js",
  "dist/components/ui/skeleton.js",
  "dist/components/ui/spinner.js",
  "dist/hooks/use-part.js",
];

/** What a server component can't call: createContext, and every hook but the two that only merge props. */
const browserCall = /\b(?!usePart\b|useRender\b)(use[A-Z]\w*|createContext)\s*\(/g;

function browserCalls(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
  return Array.from(code.matchAll(browserCall), ([, name]) => `${name}()`);
}

/**
 * Checks where the built files carry "use client". Those `listed` are plain markup a server
 * component can render, so they have no directive, and neither they nor what they import may need
 * one. Every other component and hook starts with it. `sources` holds each built script by its path.
 */
export function serverSafeProblems(
  sources: ReadonlyMap<string, string>,
  listed: readonly string[],
): string[] {
  const problems: string[] = [];

  const checkImports = (path: string, from: string, seen: Set<string>) => {
    const imports = (sources.get(from) ?? "").matchAll(/\bfrom\s*["'](\.[^"']+)["']/g);
    for (const [, specifier = ""] of imports) {
      const module = posix.join(posix.dirname(from), specifier);
      if (seen.has(module)) continue;
      seen.add(module);
      const source = sources.get(module) ?? "";
      if (startsWithUseClient(source)) {
        problems.push(`${path} imports ${module}, which starts with "use client"`);
        continue;
      }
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
  return problems;
}

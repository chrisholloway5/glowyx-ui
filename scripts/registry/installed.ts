import { startsWithUseClient } from "./lib.ts";

/** `"dist/components/ui/alert.js"` → `"@/ui/alert"`, `"dist/hooks/use-part.js"` → `"@/hooks/use-part"`. */
function aliasOfBuilt(path: string): string {
  return path
    .replace(/^dist\/components\/[^/]+\//, "@/ui/")
    .replace(/^dist\//, "@/")
    .replace(/\.js$/, "");
}

/** `"src/ui/alert.tsx"` → `"@/ui/alert"`. */
function aliasOfInstalled(path: string): string {
  return path.replace(/^src\//, "@/").replace(/\.tsx?$/, "");
}

/**
 * Checks what the CLI wrote into an app, by one rule for every file: it is there, everything it
 * imports is there, and only what needs the browser starts with "use client". `files` holds the text
 * of each file the CLI should have written, by its path in the app, or `undefined` where there is
 * none. `serverSafe` lists the components and hooks without the directive, by their path in dist.
 */
export function installedProblems(
  files: ReadonlyMap<string, string | undefined>,
  serverSafe: readonly string[],
): string[] {
  const problems: string[] = [];
  const there = new Set<string>();
  for (const [path, text] of files) if (text !== undefined) there.add(aliasOfInstalled(path));
  const directiveFree = new Set(serverSafe.map(aliasOfBuilt));

  for (const [path, text] of files) {
    if (text === undefined) {
      problems.push(`${path} was not installed`);
      continue;
    }
    if (text.includes("@/registry/")) problems.push(`${path} still imports from @/registry/`);
    for (const [, name = ""] of text.matchAll(/\b(?:from|import)\s*["'](@\/[^"']+)["']/g)) {
      if (!name.startsWith("@/registry/") && !there.has(name)) {
        problems.push(`${path} imports ${name}, which was not installed`);
      }
    }
    const client = startsWithUseClient(text);
    if (path.startsWith("src/lib/") || directiveFree.has(aliasOfInstalled(path))) {
      if (client) problems.push(`${path} must not start with "use client"`);
    } else if (!client) problems.push(`${path} must start with "use client"`);
  }
  return problems;
}

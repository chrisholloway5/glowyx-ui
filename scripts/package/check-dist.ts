/**
 * Verifies packages/ui/dist after a build. It only reads; it never fixes.
 * Exits non-zero with one line per problem, or prints `dist ok (<n> files)`.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const dist = join(import.meta.dirname, "..", "..", "packages", "ui", "dist");
const problems: string[] = [];

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function rel(path: string): string {
  return `dist/${relative(dist, path).split(sep).join("/")}`;
}

for (const required of ["index.js", "index.d.ts", "styles.css", "theme.css", "tokens.css"]) {
  if (!existsSync(join(dist, required))) problems.push(`missing dist/${required}`);
}

const files = walk(dist);
const scripts = files.filter((file) => file.endsWith(".js"));

for (const file of scripts) {
  const source = readFileSync(file, "utf8");
  const path = rel(file);

  if (
    /^dist\/(components\/.+|hooks\/[^/]+)\.js$/.test(path) &&
    !source.startsWith('"use client";')
  ) {
    problems.push(`${path} does not start with "use client";`);
  }

  for (const [, specifier] of source.matchAll(/\bfrom\s*["']([^"']+)["']/g)) {
    if (!specifier) continue;
    if (specifier.startsWith("@/"))
      problems.push(`${path} imports the source alias "${specifier}"`);
    if (specifier.startsWith(".") && !specifier.endsWith(".js")) {
      problems.push(`${path} imports "${specifier}" without a .js extension`);
    }
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
console.log(`dist ok (${files.length} files)`);

/**
 * Verifies packages/ui/dist after a build. It only reads; it never fixes.
 * Exits non-zero with one line per problem, or prints `dist ok (<n> files)`.
 * check-package.ts checks the packed file.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative, sep } from "node:path";
import { drawingIds } from "../icons/drawing.ts";
import { iconPaths } from "../icons/files.ts";
import { loadLibrary } from "../items/library.ts";
import { startsWithUseClient } from "../registry/lib.ts";
import { apartExports } from "../sync/package-lists.ts";
import { barrelProblems, type Exports, entryPointProblems, extraNames } from "./entry-points.ts";
import { unscopedSelectors } from "./scope-css.ts";
import { serverSafeProblems } from "./server-safe.ts";
import { serverSafe } from "./server-safe-list.ts";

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
// Blocks import this package, so only the registry ships them.
if (existsSync(join(dist, "blocks"))) problems.push("dist/blocks must not exist");

const files = walk(dist);
const scripts = files.filter((file) => file.endsWith(".js"));

const sources = new Map(scripts.map((file) => [rel(file), readFileSync(file, "utf8")]));
problems.push(...serverSafeProblems(sources, serverSafe));

for (const [path, source] of sources) {
  // lib/ holds plain functions a server component may call, such as buttonVariants.
  if (path.startsWith("dist/lib/") && startsWithUseClient(source)) {
    problems.push(`${path} starts with "use client", so server components could not call it`);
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

// Prebuilt route: the utilities and both modes' tokens, and nothing that could match an element of
// the host page, such as a utility of its own name or Tailwind's preflight reset.
const styles = existsSync(join(dist, "styles.css"))
  ? readFileSync(join(dist, "styles.css"), "utf8")
  : "";
if (styles) {
  if (!styles.includes(".bg-primary:where(")) problems.push("dist/styles.css lacks .bg-primary");
  if (!/\.dark\s?\{/.test(styles)) problems.push("dist/styles.css lacks the .dark token block");
  // Classes that only tests use (className overrides) must not ship.
  if (styles.includes(".bg-red-500")) problems.push("dist/styles.css contains test-only classes");
  // A word in the source that Tailwind takes for a class: build.css leaves it out.
  if (/\.container[:{,]/.test(styles)) {
    problems.push("dist/styles.css has .container, which no component uses");
  }
  for (const selector of unscopedSelectors(styles)) {
    problems.push(`dist/styles.css could restyle the host page: ${selector} isn't limited to ours`);
  }
}

// Tailwind's own theme is written into the utilities. As variables on the root, its --spacing and
// --text-sm would change the page's own, or be changed by them. --radius is a token of ours, and
// reading a variable with a fallback, as Donut Chart does, needs no definition.
const tailwindTheme = new Set(
  readFileSync(createRequire(import.meta.url).resolve("tailwindcss/theme.css"), "utf8").match(
    /--[\w-]+(?=:)/g,
  ),
);
tailwindTheme.delete("--radius");
for (const [path, source] of [...sources, ["dist/styles.css", styles] as const]) {
  const used = new Set(
    Array.from(
      source.matchAll(/var\((--[\w-]+)\)|[{;](--[\w-]+):/g),
      ([, read, set]) => read ?? set,
    ),
  );
  for (const name of used) {
    if (name && tailwindTheme.has(name)) {
      problems.push(`${path} uses Tailwind's own variable ${name}`);
    }
  }
}

// A keyframe name belongs to the whole page, so ours start with "glowyx-".
for (const [rule] of styles.matchAll(/@keyframes [\w-]+|\banimation:[^;}]+/g)) {
  if (rule !== "animation:none" && !/\bglowyx-/.test(rule)) {
    problems.push(`dist/styles.css has "${rule}", a keyframe name the page may use too`);
  }
}

/**
 * Tailwind route: compile `@import "tailwindcss"; @import "glowyx-ui/theme.css";` as a
 * Tailwind v4 app would. `source(none)` turns off scanning the app itself, so any
 * component class in the output was found through theme.css's own `@source`.
 */
async function compileTailwindRoute(): Promise<string> {
  const { compile } = await import("@tailwindcss/node");
  const { Scanner } = await import("@tailwindcss/oxide");
  const input = `@import "tailwindcss" source(none);\n@import "glowyx-ui/theme.css";\n`;
  const compiler = await compile(input, { base: join(dist, ".."), onDependency: () => {} });
  const scanner = new Scanner({ sources: compiler.sources });
  return compiler.build(scanner.scan());
}

if (existsSync(join(dist, "theme.css"))) {
  const routed = await compileTailwindRoute();
  if (!routed.includes(".bg-primary")) {
    problems.push("theme.css route: Tailwind did not generate .bg-primary from dist");
  }
}

// The barrel names every export, so what it names and what the build declares are the same.
const indexTypes = existsSync(join(dist, "index.d.ts"))
  ? readFileSync(join(dist, "index.d.ts"), "utf8")
  : "";
const barrel = readFileSync(join(dist, "..", "src", "index.ts"), "utf8");
problems.push(...barrelProblems(barrel, indexTypes));

// buttonVariants must reach users from a directive-free module, or a Next.js server
// component that styles a link with it would get an uncallable client reference.
const indexJs = existsSync(join(dist, "index.js"))
  ? readFileSync(join(dist, "index.js"), "utf8")
  : "";
const variantsExport =
  /export\s*\{[^}]*\bbuttonVariants\b[^}]*\}\s*from\s*"\.\/lib\/button-variants\.js"/;
if (indexJs && !variantsExport.test(indexJs)) {
  problems.push("dist/index.js must export buttonVariants from ./lib/button-variants.js");
}

const manifest: { exports: Exports } = JSON.parse(
  readFileSync(join(dist, "..", "package.json"), "utf8"),
);
const written = new Set(["./package.json", ...files.map((file) => `./${rel(file)}`)]);
// A piece that stands on packages of its own has a path and isn't in the index.
const apart = apartExports(await loadLibrary());
const named = `${indexJs}\n${apart}`;
problems.push(...entryPointProblems(manifest.exports, named, written, iconPaths(drawingIds())));

// A path gives everything its file exports, so a helper in a component's file would be public API. The
// files in src/lib are such helpers: the index has what their entries name, and the rest is for the pieces.
// The icons stay out of the index on purpose: they are thousands of names.
const pathTypes = new Map(
  Object.entries(manifest.exports).flatMap(([path, entry]) => {
    const types = typeof entry === "string" ? undefined : entry.types;
    if (!types || !written.has(types) || /^\.\/dist\/(icons|lib)\//.test(types)) {
      return [];
    }
    return [[path, readFileSync(join(dist, "..", types), "utf8")] as const];
  }),
);
for (const extra of extraNames(pathTypes, `${indexTypes}\n${apart}`)) {
  const [path, name] = extra.split(" ");
  problems.push(
    `package.json's "${path}" makes ${name} public: export it from the index, or move it to src/lib`,
  );
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
console.log(`dist ok (${files.length} files)`);

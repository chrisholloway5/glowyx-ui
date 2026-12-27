import { posix } from "node:path";

/** What package.json says under "exports": a file, or a file for each condition. */
export type Exports = Record<string, string | Record<string, string>>;

/**
 * Compares the package's entry points with its barrel. Each module that dist/index.js takes
 * something from has a path of its own, named like its file: `glowyx-ui/button`. In Next.js with
 * webpack, a server component that takes a Button from the barrel ships every component, and one
 * such import undoes the rest, so none may be missing. A module that gives the barrel only types needs
 * none: types add nothing to a page. Each stylesheet that is for an app to import has a path too, with
 * types beside it, because TypeScript 7 rejects an import it knows nothing about: the first two always,
 * the theme without the scan, the other themes, the colour scales and the sheets for type, fonts and
 * languages when they were built. The icons have an index of their own and paths of their own, so that
 * none of them is in the barrel: `icons` has those paths, as scripts/icons/files.ts gives them. The two
 * files of tokens are for design tools. `files` holds the package's files, each starting with "./".
 */
export function entryPointProblems(
  exports: Exports,
  index: string,
  files: ReadonlySet<string>,
  icons: Exports,
): string[] {
  const problems: string[] = [];
  const expected = new Map([
    [".", JSON.stringify({ types: "./dist/index.d.ts", default: "./dist/index.js" })],
    ["./package.json", JSON.stringify("./package.json")],
    ["./tokens.json", JSON.stringify("./dist/tokens.json")],
    ["./tokens.resolver.json", JSON.stringify("./dist/tokens.resolver.json")],
  ]);
  const themes = Array.from(
    files,
    (file) =>
      file.match(
        /^\.\/dist\/(theme-only|colors|language-styles|system-fonts|type-scale|(?:themes\/(?:plain\/)?|colors\/)[^/]+)\.css$/,
      )?.[1],
  )
    .filter((name) => name !== undefined)
    .map((name) => `${name}.css`);
  for (const name of ["styles.css", "theme.css", ...themes]) {
    const entry = { types: `./dist/${name}.d.ts`, default: `./dist/${name}` };
    expected.set(`./${name}`, JSON.stringify(entry));
  }
  const iconIndex = { types: "./dist/icons/index.d.ts", default: "./dist/icons/index.js" };
  for (const [path, entry] of Object.entries({ "./icons": iconIndex, ...icons })) {
    expected.set(path, JSON.stringify(entry));
  }
  for (const [, module = ""] of index.matchAll(/\bfrom\s*["']\.\/([^"']+)\.js["']/g)) {
    const name = posix.basename(module);
    if (expected.has(`./${name}`)) {
      problems.push(`dist/index.js takes from two modules called "${name}"`);
    }
    // In this order: TypeScript takes the first condition that matches.
    const entry = { types: `./dist/${module}.d.ts`, default: `./dist/${module}.js` };
    expected.set(`./${name}`, JSON.stringify(entry));
  }

  for (const [path, entry] of expected) {
    if (JSON.stringify(exports[path]) !== entry) {
      problems.push(`package.json lacks the export "${path}": ${entry}`);
    }
  }
  for (const [path, entry] of Object.entries(exports)) {
    if (!expected.has(path)) {
      problems.push(`package.json exports "${path}", which dist/index.js doesn't`);
    }
    for (const file of typeof entry === "string" ? [entry] : Object.values(entry)) {
      if (!files.has(file)) {
        problems.push(`package.json exports ${file}, which the build didn't write`);
      }
    }
  }
  return problems;
}

/** Whether a file is there, or for a path with a star, any that fits it. */
export function holds(files: Iterable<string>, path: string): boolean {
  const [start = "", end] = path.split("*");
  for (const file of files) {
    if (end === undefined ? file === path : file.startsWith(start) && file.endsWith(end))
      return true;
  }
  return false;
}

/** Where the names of the barrel, src/index.ts, and those of the types built from it differ. */
export function barrelProblems(barrel: string, types: string): string[] {
  const named = new Set(exportedNames(barrel));
  const built = new Set(exportedNames(types));
  return [
    ...[...named].filter((name) => !built.has(name)).map((name) => `lacks ${name}`),
    ...[...built]
      .filter((name) => !named.has(name))
      .map((name) => `has ${name}, and src/index.ts doesn't`),
  ].map((problem) => `dist/index.d.ts ${problem}`);
}

/** The names a .d.ts file exports, as tsc writes it, or the barrel, which has the same form. */
export function exportedNames(types: string): string[] {
  const statement =
    /^export (?:(?:type )?\{([^}]*)\}|(\*|default\b)|(?:declare )?(?:abstract )?[a-z]+ ([\w$]+))/gm;
  return Array.from(types.matchAll(statement), ([, list, whole, name]) =>
    list === undefined
      ? [whole ?? name ?? ""]
      : list.split(",").map((each) => each.replace(/^\s*type\s|^.*\sas\s/g, "").trim()),
  )
    .flat()
    .filter((name) => name !== "");
}

/**
 * What a path gives and the barrel doesn't, as "./menu menuClasses". Whatever a path gives is public,
 * so a helper that two components share belongs in a file of its own in lib/, which has no path.
 * `entries` holds the types of each path.
 */
export function extraNames(entries: ReadonlyMap<string, string>, index: string): string[] {
  const barrel = new Set(exportedNames(index));
  return Array.from(entries, ([path, types]) =>
    exportedNames(types)
      .filter((name) => !barrel.has(name))
      .map((name) => `${path} ${name}`),
  ).flat();
}

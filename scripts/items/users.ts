/** Which files use a file, all the way up: what a change to it can break. */
import { posix } from "node:path";
import { BLOCKS, type Library, publicNames, SOURCES, sourcesOf, stemOf } from "./library.ts";
import { ENTRIES } from "./load.ts";

const DOCS = "apps/docs/src";
const BARREL = `${SOURCES}/index.ts`;

/** Where the files of pieces are, and what their tests are made of. */
const FOLDERS: readonly string[] = [
  SOURCES,
  "packages/ui/e2e",
  "packages/ui/test",
  BLOCKS,
  ENTRIES,
  `${DOCS}/content/shared`,
  `${DOCS}/examples`,
  `${DOCS}/variants`,
];

/** Stands for every file of the library, where somebody takes all of it or a name that nobody exports. */
const ANY = "*";

type Users = (paths: Iterable<string>) => Set<string>;

/** What was read before: it takes a second for each library. */
const read = new WeakMap<Library, Users>();

/** A test, or what a browser test is made of. */
const isOfTests = (path: string) => /\.test\.tsx?$/.test(path) || path.includes("/e2e/");

/**
 * Gives a function that names these files and every file that uses one of them: imports it, takes a
 * name of its from glowyx-ui, or opens it in a test, through however many files between. A file that
 * is gone may be among them. An import that leads nowhere counts as one of the file that was there.
 */
export function usersIn(library: Library): Users {
  const users = read.get(library) ?? readUsers(library);
  read.set(library, users);
  return users;
}

function readUsers(library: Library): Users {
  const files = FOLDERS.flatMap((folder) => library.files(folder)).filter((path) =>
    /\.tsx?$/.test(path),
  );
  const known = new Set(files);
  const homes = new Map(publicNames(library).map(({ name, path }) => [name, path]));
  const homeOf = (name: string) => stemOf(homes.get(name) ?? "");
  const named = new Map<string, string[]>();
  for (const path of library.sources) {
    const name = posix.basename(path);
    named.set(name, [...(named.get(name) ?? []), path]);
  }

  function imported(path: string, from: string, names: readonly string[]): readonly string[] {
    if (from.startsWith(".")) {
      const target = posix.join(posix.dirname(path), from);
      const plain = target.replace(/\.js$/, "");
      const wanted = [
        target,
        ...[".tsx", ".ts", "/index.ts", "/index.tsx"].map((end) => plain + end),
      ];
      const found = wanted.find((file) => known.has(file));
      if (found === BARREL) return [ANY];
      return found ? [found] : wanted;
    }
    // A piece that stands on packages of its own has a path instead of a place in the main entry.
    if (from === "glowyx-ui" || names.some((name) => from === `glowyx-ui/${homeOf(name)}`)) {
      return names.length === 0 ? [ANY] : names.map((name) => homes.get(name) ?? ANY);
    }
    return from.startsWith("glowyx-ui/") && !from.endsWith(".css") ? [ANY] : [];
  }

  /** What a test opens without an import: its fixture by name, and a file to read or to bundle. */
  function opened(path: string): string[] {
    const text = library.read(path);
    const fixtures = Array.from(
      text.matchAll(/\b(?:fixture|\w+Page)\(\s*["'`](?:\.\.\/items\/)?([\w-]+)/g),
      ([, name]) => `packages/ui/e2e/items/${name}.fixture.tsx`,
    );
    const sources = Array.from(text.matchAll(/["'`/]([\w.-]+\.tsx?)["'`]/g), ([, name = ""]) => [
      ...(named.get(name) ?? []),
      posix.join(posix.dirname(path), name),
    ]);
    const own = path.endsWith(".spec.ts") ? [path.replace(/\.spec\.ts$/, ".fixture.tsx")] : [];
    return [...own, ...fixtures, ...sources.flat()].filter((file) => known.has(file));
  }

  const users = new Map<string, Set<string>>();
  const uses = (path: string, other: string) => {
    const those = users.get(other) ?? new Set();
    users.set(other, those.add(path));
  };
  for (const path of files) {
    // It takes something of every piece, and `ANY` stands for that.
    if (path === BARREL) continue;
    const { imports, problems } = library.facts(path);
    if (problems.some((problem) => problem.startsWith("can't be read"))) uses(path, ANY);
    for (const { from, names } of imports) {
      for (const other of imported(path, from, names)) uses(path, other);
    }
    if (isOfTests(path)) for (const other of opened(path)) uses(path, other);
  }
  // What an entry says a piece needs beside it, though no file of its imports it.
  for (const { id, needs = [] } of library.items) {
    const own = [`${ENTRIES}/${id}.ts`, ...sourcesOf(library, id)];
    for (const other of needs.flatMap((id) => sourcesOf(library, id))) {
      for (const path of own) uses(path, other);
    }
  }

  return (paths) => {
    const reached = new Set(paths);
    // A unit test that looks at all runs each time (only.ts), so it needn't bring the rest of its piece.
    if (reached.size > 0) {
      for (const path of users.get(ANY) ?? []) if (!/\.test\.tsx?$/.test(path)) reached.add(path);
    }
    for (const path of reached) for (const user of users.get(path) ?? []) reached.add(user);
    return reached;
  };
}

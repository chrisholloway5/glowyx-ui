/**
 * Renders every example, block and table of variants on a server and lets React take the HTML over, on
 * React 18 and on 19: neither may say a word. The browser is in another time zone than the server,
 * speaks another language and comes a day later, as visitors of a static site do. It is of another year,
 * too, and writes dates, numbers and lists in other words (other-words.ts): what holds such a text has
 * `suppressHydrationWarning`. React then says nothing of another day either, so each page is also drawn
 * once more in that zone and a day later, and has to be the same to the letter.
 *
 *   node packages/ui/e2e/pieces/server.ts [<id>…]
 *
 * Needs npm run build. Prints a line "<id> <example> (React 18, on the server): <problem>" for each problem.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { type Alias, build } from "vite";
import { blockFiles, type Library, loadLibrary } from "../../../../scripts/items/library.ts";
import { appDir, shared } from "./build.ts";
import { exceptionFor, loadPieces, type Shown } from "./list.ts";
import type { Job, Page } from "./server-run.ts";

const here = import.meta.dirname;
const versions = [18, 19] as const;
/** From noon on it is tomorrow there for a server, whose clock is UTC. */
const elsewhere = "Pacific/Auckland";
const react18: { version: string } = createRequire(import.meta.url)("react-18");
// An update of the packages behind these names would leave React 18 untested, and nothing else would say so.
if (!react18.version.startsWith("18.")) {
  throw new Error(`react-18 is React ${react18.version}: package.json has to keep it at 18`);
}

async function buildFor(react: (typeof versions)[number], outDir: string): Promise<void> {
  const base = shared();
  const old: Alias[] = [
    { find: /^react(?=\/|$)/, replacement: "react-18" },
    { find: /^react-dom(?=\/|$)/, replacement: "react-dom-18" },
  ];
  await build({
    ...base,
    root: join(here, "app"),
    resolve: {
      ...base.resolve,
      alias: [...((base.resolve?.alias as Alias[]) ?? []), ...(react === 18 ? old : [])],
    },
    // The package and all it uses, so that all of it has the same React.
    ssr: { noExternal: true },
    build: {
      ssr: true,
      outDir,
      emptyOutDir: true,
      minify: false,
      rolldownOptions: {
        input: { render: join(here, "app", "render.ts"), hydrate: join(here, "app", "hydrate.ts") },
        output: { entryFileNames: "[name].mjs", chunkFileNames: "[name]-[hash].mjs" },
        checks: { moduleLevelDirective: false },
      },
    },
  });
}

/**
 * Whether a page's own files import something from React that React 18 doesn't have, such as
 * useActionState. Only the files of examples and blocks may: the library itself works on both.
 */
function needsReact19(library: Library, { id, show, kind }: Shown): boolean {
  const files =
    kind === "block"
      ? blockFiles(library, id)
      : [`apps/docs/src/${show === "variants" ? `variants/${id}` : `examples/${show}`}.tsx`];
  return files
    .filter((path) => existsSync(join(library.root, path)))
    .flatMap((path) => library.facts(path).imports)
    .some(({ from, names }) => from === "react" && names.some((name) => !(name in react18)));
}

/** Runs one part in a process with a time zone of its own, and gives the pages back with what it found. */
function run(job: Job, folder: string, zone: string): Promise<Page[]> {
  const file = join(folder, `${job.phase}.json`);
  writeFileSync(file, JSON.stringify(job));
  // Playwright sets FORCE_COLOR. Beside a NO_COLOR of one's own Node warns of the two, and a warning counts.
  const { NO_COLOR: _, ...env } = process.env;
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [join(here, "server-run.ts"), file], {
      env: { ...env, TZ: zone },
      stdio: ["ignore", "inherit", "inherit"],
    });
    child.once("error", fail);
    child.once("exit", (code) => {
      if (code !== 0) fail(new Error(`server-run.ts ended with ${code} (${job.phase})`));
      else done((JSON.parse(readFileSync(file, "utf8")) as Job).pages);
    });
  });
}

/** What React 18 and 19 say about these pages: a line for each problem. */
export async function serverProblems(shown: readonly Shown[]): Promise<string[]> {
  const library = await loadLibrary();
  const found = await Promise.all(
    versions.map(async (react) => {
      const folder = mkdtempSync(`${appDir}-server-${react}-`);
      try {
        await buildFor(react, folder);
        const line = ({ id, show }: Page, where: string) => {
          return (problem: string) => `${id} ${show} (React ${react}, ${where}): ${problem}`;
        };
        const fresh = (
          react === 18 ? shown.filter((page) => !needsReact19(library, page)) : shown
        ).map((page) => ({ ...page, problems: [] }));
        const module = (name: string) => join(folder, `${name}.mjs`);
        const sent = await run(
          { phase: "render", module: module("render"), pages: fresh },
          folder,
          "UTC",
        );
        const pages = sent.map((page) => ({ ...page, problems: [] }));
        const [taken, compared] = await Promise.all([
          run({ phase: "hydrate", module: module("hydrate"), pages }, folder, elsewhere),
          // One React is enough: which day it is doesn't depend on it.
          react === 19
            ? run({ phase: "compare", module: module("render"), pages }, folder, elsewhere)
            : [],
        ]);
        return [
          ...sent.flatMap((page) => page.problems.map(line(page, "on the server"))),
          ...taken.flatMap((page) => page.problems.map(line(page, "hydrating"))),
          ...compared.flatMap((page) => page.problems.map(line(page, "elsewhere, a day later"))),
        ];
      } finally {
        rmSync(folder, { recursive: true, force: true });
      }
    }),
  );
  return found.flat();
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const ids = process.argv.slice(2);
  const pages = (await loadPieces())
    .filter(({ item }) => ids.length === 0 || ids.includes(item.id))
    .flatMap(({ item, pages }) =>
      pages.filter(({ show }) => exceptionFor(item, show, "server") === undefined),
    );
  const problems = await serverProblems(pages);
  for (const problem of problems) console.log(problem);
  if (problems.length > 0) process.exit(1);
  console.error(`server ok (${pages.length} pages on React ${versions.join(" and ")})`);
}

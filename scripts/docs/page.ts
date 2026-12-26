/**
 * Checks the docs pages of some pieces without building the whole site:
 *   node scripts/docs/page.ts <id>… [--port <n>]
 * It starts the docs in development, on a free port unless told which, opens each page and prints a
 * line `<address>: <problem>` for each problem. Everything else goes to stderr. Exit 1 with problems.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { createServer, type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";
import type { PageItem } from "../../apps/docs/src/content/item.ts";
import { hasPage } from "../../apps/docs/src/content/kinds.ts";
import { loadItems, repo } from "../items/load.ts";
import { pageProblems, pagesOf } from "./check-page.ts";
import { writeAssets } from "./write-assets.ts";
import { writeLooks } from "./write-looks.ts";
import { writePages } from "./write-pages.ts";

/** The part of Next.js that is used here. */
type StartNext = (options: { dev: boolean; dir: string }) => {
  prepare(): Promise<void>;
  getRequestHandler(): RequestListener;
};

// Only problems go to stdout, and Next.js writes to it by itself.
const printProblem = process.stdout.write.bind(process.stdout);
process.stdout.write = process.stderr.write.bind(process.stderr);
const say = (text: string) => process.stderr.write(`${text}\n`);

function fail(text: string): never {
  say(text);
  process.exit(1);
}

/** When a file in a folder last changed. */
function newest(folder: string): number {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .reduce(
      (time, entry) => Math.max(time, statSync(join(entry.parentPath, entry.name)).mtimeMs),
      0,
    );
}

function run(command: string, args: string[]) {
  const result = spawnSync(command, args, {
    cwd: repo,
    encoding: "utf8",
    // npm is a .cmd shim on Windows, which only starts through a shell.
    shell: process.platform === "win32" && command === "npm",
  });
  if (result.status !== 0) fail(`${command} ${args.join(" ")}\n${result.stdout}${result.stderr}`);
}

/** What the pages read: the built package, the registry's files, and what these pages fetch. */
async function prepare(items: Awaited<ReturnType<typeof loadItems>>, only: ReadonlySet<string>) {
  const ui = join(repo, "packages", "ui");
  const built = join(ui, "dist", "index.js");
  if (!existsSync(built) || statSync(built).mtimeMs < newest(join(ui, "src"))) {
    say("building the package");
    run("npm", ["run", "build", "-w", "glowyx-ui"]);
  }
  run(process.execPath, ["scripts/registry/build.ts", "--out", "apps/docs/public"]);
  writePages(items);
  await writeLooks();
  await writeAssets(items, { only });
}

const { positionals: ids, values } = parseArgs({
  allowPositionals: true,
  options: { port: { type: "string" } },
});
if (ids.length === 0) fail("Usage: node scripts/docs/page.ts <id>… [--port <n>]");

const items = await loadItems();
const pieces: PageItem[] = [];
for (const id of ids) {
  const item = items.find((known) => known.id === id);
  if (!item) fail(`No piece is called "${id}".`);
  if (hasPage(item)) pieces.push(item);
  else say(`${id} is shared code, which has no page`);
}
if (pieces.length === 0) process.exit(0);

await prepare(items, new Set(pieces.map(({ id }) => id)));

// The site reads its files from where it runs.
process.chdir(join(repo, "apps", "docs"));
// Its types would change what process.env is for every script, so they stay out.
const name: string = "next";
const { default: next }: { default: StartNext } = await import(name);
const app = next({ dev: true, dir: process.cwd() });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise<void>((done, stop) => {
  server.once("error", stop);
  server.listen(Number(values.port ?? 0), "localhost", done);
});
const { port } = server.address() as AddressInfo;

const browser = await chromium.launch();
let found = 0;
for (const expected of pieces.flatMap(pagesOf)) {
  const page = await browser.newPage({ baseURL: `http://localhost:${port}` });
  // The first visit to a page compiles it.
  page.setDefaultTimeout(90_000);
  const problems = await pageProblems(page, expected).catch((error: Error) => [error.message]);
  for (const problem of problems) {
    printProblem(`${expected.path}: ${problem.replaceAll(/\s*\n\s*/g, " ")}\n`);
  }
  found += problems.length;
  say(`${expected.path} ${problems.length === 0 ? "ok" : "has problems"}`);
  await page.close();
}
await browser.close();
process.exit(found > 0 ? 1 : 0);

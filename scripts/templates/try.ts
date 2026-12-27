/**
 * Does with whole templates what somebody does who downloads one: unpacks the archive in an empty folder
 * outside the repository, installs, checks the types, builds, starts it and opens each of its pages.
 *   npm run build && node scripts/templates/try.ts [id…] [--keep]
 * Only one thing differs: `glowyx-ui` is the package of this checkout, which npm has after its release.
 * `--keep` leaves the folders.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import type { TemplateItem } from "../../apps/docs/src/content/item.ts";
import { packPackage, type } from "../docs/local-package.ts";
import { loadLibrary } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { filesOf, zipOf } from "./archive.ts";
import { templatesIn } from "./files.ts";

/** The machine's own program for archives, not ours. Git for Windows brings a `tar` that opens none. */
const OPEN =
  {
    linux: "unzip -q",
    win32: String.raw`%SystemRoot%\System32\tar.exe -xf`,
  }[process.platform as string] ?? "tar -xf";

/** One that nobody has: the system gives it, and gets it back at once. */
const freePort = () =>
  new Promise<number>((done, fail) => {
    const server = createServer();
    server.once("error", fail);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => done(typeof address === "object" && address ? address.port : 0));
    });
  });

/** What is wrong with the answers of the site at an address, as somebody gets them who opens its pages. */
export async function answerProblems(
  base: string,
  pages: readonly { path: string }[],
): Promise<string[]> {
  const expected = [
    // The page for a wrong address says that it is one.
    ...pages.map(({ path }) => ({ path, status: path === "/404" ? 404 : 200, holds: "<h1" })),
    { path: "/sitemap.xml", status: 200, holds: "<loc>" },
    { path: "/robots.txt", status: 200, holds: "Sitemap:" },
    { path: "/no-such-page", status: 404, holds: "<h1" },
  ];
  const problems: string[] = [];
  for (const { path, status, holds } of expected) {
    const response = await fetch(new URL(path, base));
    const text = await response.text();
    if (response.status !== status) problems.push(`${path} answers ${response.status}`);
    else if (!text.includes(holds)) problems.push(`${path} has no ${holds}`);
    // Another site could lay its own buttons over ours, and catch the clicks.
    else if (!response.headers.get("content-security-policy")?.includes("frame-ancestors")) {
      problems.push(`${path} may stand in a frame of another site`);
    }
  }
  return problems;
}

/** Starts the built site, and asks for its pages as soon as it answers. */
async function open(folder: string, item: TemplateItem): Promise<string[]> {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  // Next itself and not `npm start`, which on Windows would leave the server behind.
  const server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", `${port}`],
    { cwd: folder, stdio: ["ignore", "inherit", "inherit"] },
  );
  const gone = new Promise<void>((done) => server.once("close", () => done()));
  try {
    for (let tries = 0; ; tries += 1) {
      if (
        await fetch(base).then(
          ({ ok }) => ok,
          () => false,
        )
      )
        break;
      if (tries === 120 || server.exitCode !== null) return ["the built site doesn't start"];
      await new Promise((done) => setTimeout(done, 500));
    }
    return await answerProblems(base, item.pages);
  } finally {
    server.kill();
    await gone;
  }
}

async function tryOut(item: TemplateItem, work: string, tarball: string): Promise<string[]> {
  writeFileSync(join(work, `${item.id}.zip`), zipOf(item.id, filesOf(item.id)));
  await type(`${OPEN} ${item.id}.zip`, work);
  const folder = join(work, item.id);
  await type(`npm install "glowyx-ui@file:${tarball}"`, folder);
  await type("npm run typecheck", folder);
  await type("npm run build", folder);
  return open(folder, item);
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { keep: { type: "boolean" } },
  });
  if (!existsSync(join(repo, "packages/ui/dist/styles.css")))
    throw new Error("Build the package first: npm run build");
  const all = templatesIn(await loadLibrary());
  const unknown = positionals.filter((id) => !all.some((item) => item.id === id));
  if (unknown.length > 0) throw new Error(`no template is called ${unknown.join(" or ")}`);
  const work = mkdtempSync(join(tmpdir(), "glowyx-templates-"));
  const problems: string[] = [];
  try {
    const tarball = await packPackage(work);
    for (const item of positionals.length > 0
      ? all.filter(({ id }) => positionals.includes(id))
      : all) {
      const found = await tryOut(item, work, tarball).catch((error: Error) => [error.message]);
      problems.push(...found.map((problem) => `${item.id}: ${problem}`));
      if (found.length === 0) console.log(`\n${item.id}: unpacked, installed, built and opened`);
    }
  } finally {
    if (values.keep) console.log(`\nThe folders are in ${work}`);
    else rmSync(work, { recursive: true, force: true, maxRetries: 5 });
  }
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exitCode = 1;
}

if (import.meta.main) await main();

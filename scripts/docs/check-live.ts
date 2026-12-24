/**
 * Looks whether the live site is the one just built. A build notes what it made, and the job after the
 * deploy, which has no export of its own, asks for the same:
 *   node scripts/docs/check-live.ts --note     prints the fingerprints of apps/docs/out, on one line
 *   EXPECTED='{…}' node scripts/docs/check-live.ts     asks the site for up to five minutes, else exit 1
 * It uses nothing but Node, so it needs no npm ci.
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { SITE_URL } from "../../apps/docs/src/content/site.ts";

/** One of each sort that a site is made of: pages, a list for search, the sitemap, the registry. */
export const watched: readonly string[] = [
  "index.html",
  "docs/components/dialog/index.html",
  "search/components.json",
  "sitemap.xml",
  "r/button.json",
];

const PAUSE = 10_000;

const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

/** The SHA-256 of each watched file. Throws when the export lacks one. */
export async function fingerprints(out: string): Promise<Record<string, string>> {
  const all = watched.map(async (path) => [path, hash(await readFile(join(out, path)))] as const);
  return Object.fromEntries(await Promise.all(all));
}

interface How {
  fetch?: typeof fetch;
  wait?: (ms: number) => Promise<unknown>;
  minutes?: number;
}

/** Asks for each file until it is the one expected. Gives a line for each that isn't by the end. */
export async function liveProblems(
  site: string,
  expected: Readonly<Record<string, string>>,
  { fetch: ask = fetch, wait = sleep, minutes = 5 }: How = {},
): Promise<string[]> {
  const within = `after ${minutes} minutes`;
  /** What is wrong with a file now, or `undefined` when it is the new one. */
  const look = async (path: string, print: string): Promise<string | undefined> => {
    const address = path.replace(/index\.html$/, "");
    const name = address || "The front page";
    try {
      // Its own address each time, or a cache on the way answers with yesterday's page.
      const response = await ask(`${site}/${address}?deployed=${print.slice(0, 8)}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) return `${name} answers ${response.status} ${within}`;
      const same = hash(new Uint8Array(await response.arrayBuffer())) === print;
      return same ? undefined : `${name} is still the old one ${within}`;
    } catch (error) {
      return `${name} can't be reached: ${(error as Error).message}`;
    }
  };

  let left = Object.entries(expected);
  for (let round = Math.ceil((minutes * 60_000) / PAUSE); ; round--) {
    const answers = await Promise.all(left.map(([path, print]) => look(path, print)));
    const problems = answers.filter((answer) => answer !== undefined);
    if (problems.length === 0 || round === 0) return problems;
    left = left.filter((_, at) => answers[at] !== undefined);
    await wait(PAUSE);
  }
}

/** Reads what the build noted. */
export function readExpected(text: string | undefined): Record<string, string> {
  try {
    const expected = JSON.parse(text ?? "");
    if (watched.every((path) => typeof expected[path] === "string")) return expected;
  } catch {
    // The words below say it.
  }
  throw new Error("EXPECTED has no fingerprints");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    if (process.argv.includes("--note")) {
      const out = join(import.meta.dirname, "..", "..", "apps", "docs", "out");
      console.log(JSON.stringify(await fingerprints(out)));
    } else {
      const problems = await liveProblems(SITE_URL, readExpected(process.env.EXPECTED));
      for (const problem of problems) console.error(problem);
      if (problems.length > 0) process.exitCode = 1;
      else console.log(`${SITE_URL} is the site that was just built`);
    }
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}

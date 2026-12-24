/**
 * How many jobs CI splits the shared checks and the other tests into, as outputs of a step: `shards=2` and `parts=[1,2]`.
 * All the checks of a page take about twelve seconds of one browser. ci.yml runs two browsers in a job, as
 * many as Playwright starts by itself on a runner with four cores, so 60 pages take six minutes.
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { loadPieces } from "./list.ts";

/** Browsers at once in one job: `--workers` in ci.yml. */
export const browsers = 2;
export const secondsForPage = 12;

/** GitHub runs twenty jobs at a time for a free account. More wait their turn, and each stays short. */
export const shardsFor = (pages: number): number =>
  Math.min(60, Math.max(2, Math.ceil(pages / 60)));

/** What the pieces prove by themselves, in three engines: 450 files take three quarters of an hour. */
export const browserShardsFor = (files: number): number =>
  Math.min(20, Math.max(2, Math.ceil(files / 90)));

/** The unit tests of 400 pieces take seven minutes, and those of a long job run into their time limits. */
export const testShardsFor = (pieces: number): number => Math.max(1, Math.ceil(pieces / 300));

const parts = (shards: number) => JSON.stringify(Array.from({ length: shards }, (_, at) => at + 1));

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const pieces = await loadPieces();
  const files = readdirSync(join(import.meta.dirname, "..", "items"));
  const shards = shardsFor(pieces.flatMap(({ pages }) => pages).length);
  const browser = browserShardsFor(files.length);
  const test = testShardsFor(pieces.length);
  console.log(`shards=${shards}\nparts=${parts(shards)}`);
  console.log(`browser_shards=${browser}\nbrowser_parts=${parts(browser)}`);
  console.log(`test_shards=${test}\ntest_parts=${parts(test)}`);
}

/**
 * How many jobs CI splits the shared checks into, as outputs of a step: `shards=2` and `parts=[1,2]`.
 * All the checks of a page take about twelve seconds of one browser. ci.yml runs two browsers in a job, as
 * many as Playwright starts by itself on a runner with four cores, so 60 pages take six minutes.
 */
import { pathToFileURL } from "node:url";
import { loadPieces } from "./list.ts";

/** Browsers at once in one job: `--workers` in ci.yml. */
export const browsers = 2;
export const secondsForPage = 12;

/** GitHub runs twenty jobs at a time for a free account, so more would only wait for each other. */
export const shardsFor = (pages: number): number =>
  Math.min(20, Math.max(2, Math.ceil(pages / 60)));

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const shards = shardsFor((await loadPieces()).flatMap(({ pages }) => pages).length);
  console.log(`shards=${shards}`);
  console.log(`parts=${JSON.stringify(Array.from({ length: shards }, (_, at) => at + 1))}`);
}

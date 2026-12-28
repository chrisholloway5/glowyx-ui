/**
 * How many jobs CI splits the shared checks and the other tests into. scripts/repo/jobs.ts asks for the
 * pieces that a pull request touches, or for all of them.
 */

/** Browsers at once in one job: `--workers` in ci.yml. */
export const browsers = 2;

/** What all the checks of a page take of one browser. */
export const secondsForPage = 12;

/**
 * ci.yml runs two browsers in a job, as many as Playwright starts by itself on a runner with four cores,
 * so 60 pages take six minutes. GitHub runs twenty jobs at a time for a free account. More wait their
 * turn, and each stays short.
 */
export const shardsFor = (pages: number): number =>
  Math.min(60, Math.max(1, Math.ceil(pages / 60)));

/**
 * What the pieces prove by themselves in e2e/items, in three engines: 50 files take seven and a half
 * minutes. The tests of the whole package, which always run beside them, take as long as 70 of them.
 */
export const browserShardsFor = (specs: number): number =>
  Math.min(20, Math.ceil((specs + 70) / 52));

/**
 * The unit tests of 400 pieces take seven minutes, and those of a long job run into their time limits. The tests of
 * the docs and the scripts always run beside them: with one piece all of it took thirty minutes, the most a job has.
 */
export const testShardsFor = (pieces: number): number => Math.max(2, Math.ceil(pieces / 300));

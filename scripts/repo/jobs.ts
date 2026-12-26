/**
 * Which jobs of ci.yml a run needs, as outputs of its first job:
 *   node scripts/repo/jobs.ts HEAD^1     for what the commit that is checked out changes against that one
 *   node scripts/repo/jobs.ts            everything: on main, by hand and before a release
 *
 *   jobs=["detect","lint",…]     the ids of the jobs to run. "CI passed" (passed.ts) holds the run to it
 *   only=button dialog           the pieces to check one by one, "all" or "none": ONLY_PIECES of the tests
 *   shards=2, parts=[1,2]        in how many jobs the pieces' pages are checked, and so on for the others
 *   templates=["portfolio"]      the whole templates to build and check, a job for each
 */
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { pagesOf } from "../../packages/ui/e2e/pieces/list.ts";
import { browserShardsFor, shardsFor, testShardsFor } from "../../packages/ui/e2e/pieces/shards.ts";
import { type Library, loadLibrary } from "../items/library.ts";
import { specsOf } from "../items/only.ts";
import { changesSince, type Touched, touched } from "./touched.ts";

/** The jobs that look at the whole library, or at the site, and those that take the pieces one by one. */
const JOBS = {
  always: ["detect", "lint", "test"],
  library: ["icons", "package", "registry"],
  pieces: ["react18", "server", "browser"],
  pages: ["pieces"],
  site: ["docs", "docs-browser"],
  templates: ["templates"],
} as const;

/** Every job of ci.yml but the last one. */
export const everyJob: readonly string[] = Object.values(JOBS).flat();

export interface Plan {
  jobs: readonly string[];
  only: string;
  /** How many jobs each of these is split into. */
  shards: number;
  browserShards: number;
  testShards: number;
  /** The whole templates to check. */
  templates: readonly string[];
  /** The same in words, for whoever opens the run. */
  words: string;
}

const some = (names: readonly string[], most: number) =>
  names.length > most
    ? `${names.slice(0, most).join(", ")} and ${names.length - most} more`
    : names.join(", ");

export function planFor(
  library: Library,
  { pieces, site, only, templates, because }: Touched,
): Plan {
  const all = library.items.length;
  const items =
    only === "all" ? library.items : library.items.filter(({ id }) => only.includes(id));
  const ids = new Set(items.map(({ id }) => id));
  const drawn = items.filter((item) => pagesOf(item).length > 0);
  const pages = drawn.flatMap(pagesOf).length;
  const jobs = [
    ...JOBS.always,
    ...(pieces ? JOBS.library : []),
    ...(items.length > 0 ? JOBS.pieces : []),
    ...(pages > 0 ? JOBS.pages : []),
    ...(site ? JOBS.site : []),
    ...(templates.length > 0 ? JOBS.templates : []),
  ];
  const words =
    only === "all"
      ? `All ${all} pieces are checked${because.length > 0 ? `, because of ${some(because, 5)}` : ""}.`
      : items.length > 0
        ? `${items.length} of ${all} pieces are checked one by one: ${some([...ids], 100)}. All are, once this is on main.`
        : "No piece is checked one by one: nothing here can change one.";
  return {
    jobs,
    only: only === "all" ? "all" : [...ids].join(" ") || "none",
    shards: shardsFor(pages),
    browserShards: browserShardsFor(specsOf(ids).length),
    testShards: testShardsFor(drawn.length),
    templates,
    words,
  };
}

/** The lines that GitHub reads. */
export function outputsOf(plan: Plan): string {
  const { jobs, only, shards, browserShards, testShards, templates } = plan;
  const split = (name: string, count: number) => {
    const parts = Array.from({ length: count }, (_, at) => at + 1);
    return [`${name}shards=${count}`, `${name}parts=${JSON.stringify(parts)}`];
  };
  return [
    `jobs=${JSON.stringify(jobs)}`,
    `only=${only}`,
    ...split("", shards),
    ...split("browser_", browserShards),
    ...split("test_", testShards),
    `templates=${JSON.stringify(templates)}`,
  ].join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [before] = process.argv.slice(2);
  const { paths, written, fonts } = before
    ? changesSince(before)
    : { paths: [], written: undefined, fonts: undefined };
  const library = await loadLibrary();
  const plan = planFor(library, touched(paths, library, written, fonts));
  console.log(outputsOf(plan));
  console.error(plan.words);
  const { GITHUB_STEP_SUMMARY: summary } = process.env;
  if (summary) appendFileSync(summary, `${plan.words}\n`);
}

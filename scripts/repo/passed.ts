/**
 * The last job of ci.yml, the one that a merge asks for: whether every job that had to run did, and went
 * well. GitHub counts a job that was left out as a success, so this has to know which may be.
 *   NEEDS='${{ toJSON(needs) }}' EVENT=pull_request node scripts/repo/passed.ts
 */
import { pathToFileURL } from "node:url";

/** The other jobs by their ids, as GitHub's `needs` has them. */
export type Needs = Readonly<
  Record<string, { result: string; outputs?: Readonly<Record<string, string>> }>
>;

/** What is wrong with a run: a line for each job. `event` is what started it. */
export function problemsOf(needs: Needs, event: string): string[] {
  const { detect } = needs;
  if (detect?.result !== "success") {
    return [`detect: ${detect?.result ?? "isn't there"}, so nobody knows what had to run`];
  }
  const { jobs = "", only = "" } = detect.outputs ?? {};
  let planned: ReadonlySet<string>;
  try {
    planned = new Set(JSON.parse(jobs) as string[]);
  } catch {
    return ["detect: said nothing of the jobs to run"];
  }
  const problems = [...planned]
    .filter((id) => !Object.hasOwn(needs, id))
    .map((id) => `${id}: had to run, and isn't there`);
  for (const [id, { result }] of Object.entries(needs)) {
    const wanted = planned.has(id) ? "success" : "skipped";
    if (result !== wanted) problems.push(`${id}: ${result}, and not ${wanted}`);
  }
  // Only a pull request may leave something out: a release goes through here too.
  if (event !== "pull_request") {
    if (only !== "all")
      problems.push(`detect: chose some pieces, in a run for ${event || "nobody"}`);
    for (const id of Object.keys(needs)) {
      if (!planned.has(id)) problems.push(`${id}: was left out, in a run for ${event || "nobody"}`);
    }
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { NEEDS = "{}", EVENT = "" } = process.env;
  const needs = JSON.parse(NEEDS) as Needs;
  for (const [id, { result }] of Object.entries(needs)) console.log(`${id}: ${result}`);
  const problems = problemsOf(needs, EVENT);
  for (const problem of problems) console.log(`::error::${problem}`);
  if (problems.length > 0) {
    if (EVENT !== "pull_request") {
      console.log(
        "A pull request checks only the pieces that it touches. So what fails here may have come with an earlier one than the last.",
      );
    }
    process.exitCode = 1;
  }
}

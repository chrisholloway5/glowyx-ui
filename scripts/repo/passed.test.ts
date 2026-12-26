import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { everyJob } from "./jobs.ts";
import { type Needs, problemsOf } from "./passed.ts";

/** What GitHub knows of a run: these jobs were asked for and went well, and the others were left out. */
function run(jobs: readonly string[], only: string, results: Record<string, string> = {}): Needs {
  return Object.fromEntries(
    everyJob.map((id) => {
      const result = results[id] ?? (jobs.includes(id) ? "success" : "skipped");
      return [
        id,
        id === "detect" ? { result, outputs: { jobs: JSON.stringify(jobs), only } } : { result },
      ];
    }),
  );
}

const pull = "pull_request";
const words = ["detect", "lint", "test"];
const site = [...words, "docs", "docs-browser"];

describe("CI passed", () => {
  it("when every job that had to run went well, and the others were left out", () => {
    expect(problemsOf(run(everyJob, "all"), pull)).toEqual([]);
    expect(problemsOf(run(everyJob, "button dialog"), pull)).toEqual([]);
    expect(problemsOf(run(words, "none"), pull)).toEqual([]);
    expect(problemsOf(run(site, "none"), pull)).toEqual([]);
  });

  it.each(["failure", "cancelled", "skipped"])(
    "not when a job that had to run ended in %s",
    (how) => {
      for (const id of everyJob.filter((id) => id !== "detect")) {
        expect(problemsOf(run(everyJob, "button", { [id]: how }), pull), id).toEqual([
          `${id}: ${how}, and not success`,
        ]);
      }
    },
  );

  it("not when a job that was to be left out ran and failed, or ran at all", () => {
    expect(problemsOf(run(site, "none", { pieces: "failure" }), pull)).toEqual([
      "pieces: failure, and not skipped",
    ]);
    expect(problemsOf(run(site, "none", { pieces: "success" }), pull)).toHaveLength(1);
  });

  // Then all others were left out, which GitHub counts as well done.
  it.each(["failure", "cancelled", "skipped"])("not when choosing the jobs ended in %s", (how) => {
    const needs = Object.fromEntries(everyJob.map((id) => [id, { result: "skipped" }]));
    expect(problemsOf({ ...needs, detect: { result: how } }, pull)).toEqual([
      `detect: ${how}, so nobody knows what had to run`,
    ]);
    expect(problemsOf({}, pull)).toHaveLength(1);
  });

  it("not when nobody said which jobs had to run", () => {
    const needs = run(everyJob, "all");
    const silent = { ...needs, detect: { result: "success", outputs: {} } };
    expect(problemsOf(silent, pull)).toEqual(["detect: said nothing of the jobs to run"]);
  });

  it("not when a job that had to run isn't there any more", () => {
    const { pieces: _, ...needs } = run(everyJob, "all");
    expect(problemsOf(needs, pull)).toEqual(["pieces: had to run, and isn't there"]);
  });

  // release.yml runs all of ci.yml, and its event is the release.
  it.each(["push", "release", "workflow_dispatch", "schedule", ""])(
    "not when anything was left out for the event %j",
    (event) => {
      expect(problemsOf(run(everyJob, "all"), event)).toEqual([]);
      expect(problemsOf(run(everyJob, "button"), event)).toHaveLength(1);
      expect(problemsOf(run(site, "none"), event)).toHaveLength(1 + everyJob.length - site.length);
    },
  );

  it("fails the job, and says why where the run shows it", () => {
    const start = (needs: Needs, event: string) =>
      spawnSync(process.execPath, [join(import.meta.dirname, "passed.ts")], {
        env: { ...process.env, NEEDS: JSON.stringify(needs), EVENT: event },
        encoding: "utf8",
      });
    expect(start(run(everyJob, "all"), "push")).toMatchObject({ status: 0 });
    const failed = start(run(everyJob, "all", { pieces: "failure" }), "push");
    expect(failed.status).toBe(1);
    expect(failed.stdout).toContain("::error::pieces: failure, and not success\n");
    expect(failed.stdout).toContain("may have come with an earlier one");
    expect(start({}, "").status).toBe(1);
  });
});

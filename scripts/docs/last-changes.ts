/** When each file of the repository last changed, as Git knows it. */
import { spawnSync } from "node:child_process";
import { repo } from "../items/load.ts";

function git(args: readonly string[], cwd: string): string | undefined {
  const { status, stdout } = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 1024 ** 3,
  });
  return status === 0 ? stdout : undefined;
}

/**
 * The day of the last commit of each file in these folders, by its path from the root: "2026-12-24".
 * Empty where the history isn't there, as in a checkout of one commit alone: no date is better than a
 * wrong one.
 */
export function lastChanges(folders: readonly string[], cwd = repo): ReadonlyMap<string, string> {
  const days = new Map<string, string>();
  if (git(["rev-parse", "--is-shallow-repository"], cwd)?.trim() !== "false") return days;
  const log = git(
    ["-c", "core.quotePath=false", "log", "--format=%x00%cs", "--name-only", "--", ...folders],
    cwd,
  );
  // The newest commit comes first.
  for (const commit of (log ?? "").split("\0").slice(1)) {
    const [day = "", ...paths] = commit.split("\n").filter(Boolean);
    for (const path of paths) if (!days.has(path)) days.set(path, day);
  }
  return days;
}

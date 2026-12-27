/**
 * Puts a folder that other-addresses.ts wrote into the repository that GitHub Pages serves it from:
 *   node scripts/docs/put-online.ts apps/docs/out-live <clone>
 * `clone` is a checkout of that repository which may push. What is in it goes, and the folder becomes its one
 * commit, without a history: built files say nothing by their past, and a repository that kept each build would
 * soon weigh more than GitHub likes. Where the repository has the same files already, nothing is pushed.
 *   node scripts/docs/put-online.ts --wait apps/docs/out-live https://live.glowyx-ui.com
 * waits until the address has them, for up to fifteen minutes, and looks whether a page of ours may use them.
 * The docs go online after that, so no page ever leads to something that isn't there yet.
 * It uses nothing but Node and git, so it needs no npm ci.
 */
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { STAMP } from "./other-addresses.ts";

/** Whose commits they are. */
const AUTHOR = {
  name: "chrisholloway5",
  email: "43516439+chrisholloway5@users.noreply.github.com",
};

/** What a new repository on GitHub may have in it before the first push, besides the subdomain's file. */
const NEW = ["README.md", "LICENSE", ".gitignore", "CNAME"];

/**
 * Makes the folder the only commit of the clone's branch, here and where it was cloned from. `false`: it was.
 * Throws for a repository with something else in it, which would be lost.
 */
export function replaceAll(folder: string, clone: string, message: string): boolean {
  const git = (...args: string[]) =>
    execFileSync(
      "git",
      [
        `--git-dir=${join(resolve(clone), ".git")}`,
        `--work-tree=${resolve(folder)}`,
        // The files as they are: no other ends of lines, and none left out by somebody's own list.
        ...["-c", "core.autocrlf=false", "-c", "core.excludesFile=", "-c", "core.safecrlf=false"],
        ...["-c", `user.name=${AUTHOR.name}`, "-c", `user.email=${AUTHOR.email}`],
        ...args,
      ],
      { cwd: resolve(folder), encoding: "utf8", maxBuffer: 1 << 28 },
    ).trim();
  const branch = git("symbolic-ref", "--short", "HEAD");
  const there = git("ls-tree", "--name-only", "HEAD").split("\n").filter(Boolean);
  const strange = there.find((name) => !NEW.includes(name));
  if (strange && !there.includes(STAMP))
    throw new Error(
      `${clone} isn't a repository of built files: it has ${strange}. Nothing was pushed`,
    );
  git("add", "--all", "--force", ".");
  const tree = git("write-tree");
  if (tree === git("rev-parse", "HEAD^{tree}")) return false;
  const commit = git("commit-tree", tree, "-m", message);
  git("push", "--force", "origin", `${commit}:refs/heads/${branch}`);
  git("update-ref", `refs/heads/${branch}`, commit);
  return true;
}

interface How {
  fetch?: typeof fetch;
  wait?: (ms: number) => Promise<unknown>;
  minutes?: number;
}

const PAUSE = 10_000;

/**
 * What is wrong with an address, or nothing once it has the files with this stamp. Pages of ours at another
 * host fetch fonts and lists from it, which a browser allows only where the answer says so. GitHub Pages does.
 */
export async function waitFor(
  url: string,
  stamp: string,
  { fetch: ask = fetch, wait = sleep, minutes = 15 }: How = {},
): Promise<string | undefined> {
  let last = "";
  for (let round = Math.ceil((minutes * 60_000) / PAUSE); round >= 0; round--) {
    try {
      // An address of its own each time, or a cache on the way answers with yesterday's.
      const answer = await ask(`${url}/${STAMP}?at=${stamp.slice(0, 8)}-${round}`, {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(20_000),
      });
      if (!answer.ok) last = `answers ${answer.status}`;
      else if ((await answer.text()).trim() !== stamp.trim()) last = "still has the old files";
      else if (answer.headers.get("access-control-allow-origin") !== "*")
        return `${url} doesn't let pages of another address read its files`;
      else return undefined;
    } catch (error) {
      last = `can't be reached: ${(error as Error).message}`;
    }
    if (round > 0) await wait(PAUSE);
  }
  return `${url} ${last} after ${minutes} minutes`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const waits = process.argv[2] === "--wait";
  const [folder, place] = process.argv.slice(waits ? 3 : 2);
  if (!folder || !place) {
    console.error("It needs a folder, and a clone or, after --wait, an address");
    process.exit(1);
  }
  const stamp = await readFile(join(folder, STAMP), "utf8");
  if (waits) {
    const problem = await waitFor(place, stamp);
    if (problem) {
      console.error(problem);
      process.exitCode = 1;
    } else console.log(`${place} has the files that were just built`);
  } else {
    const pushed = replaceAll(folder, place, `Built files ${stamp.slice(0, 12)}`);
    console.log(pushed ? "pushed" : "The repository has these files already");
  }
}

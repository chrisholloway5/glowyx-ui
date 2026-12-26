/** A whole template as one file to download: a ZIP archive with a folder in it. */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pack, zip } from "../docs/zip.ts";
import { repo } from "../items/load.ts";
import { filesIn, folderOf } from "./files.ts";

function git(...args: string[]): Buffer {
  const { status, stdout, stderr } = spawnSync("git", args, {
    cwd: repo,
    maxBuffer: 256 * 1024 * 1024,
  });
  if (status !== 0) throw new Error(`git ${args.join(" ")}: ${stderr}`);
  return stdout;
}

/** The files of a template, by their path in it: as this checkout has them, or as a commit does. */
export function filesOf(id: string, commit?: string): Map<string, Buffer> {
  const folder = `${folderOf(id)}/`;
  const paths = commit
    ? git("ls-tree", "-r", "-z", "--name-only", commit, folder)
        .toString()
        .split("\0")
        .filter(Boolean)
    : filesIn(repo, folderOf(id));
  if (paths.length === 0) throw new Error(`${commit ?? "This checkout"} has no ${folder}`);
  return new Map(
    paths.map((path) => [
      path.slice(folder.length),
      commit ? git("show", `${commit}:${path}`) : readFileSync(join(repo, path)),
    ]),
  );
}

/** The archive of a template: one folder with its name, as the command makes one. */
export const zipOf = (id: string, files: ReadonlyMap<string, Uint8Array>): Buffer =>
  zip([...files].map(([path, content]) => pack(`${id}/${path}`, content)));

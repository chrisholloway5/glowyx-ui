import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { repo } from "../items/load.ts";

/** Writes each text at its path under `root`, with the folders it needs. */
export function writeFiles(files: Iterable<readonly [string, string]>, root = repo): void {
  for (const [path, text] of files) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
}

/** The files as the linter wants them, all in one run of it: in a folder of their own, by its rules. */
export function formatted(files: readonly (readonly [string, string])[]): [string, string][] {
  const folder = mkdtempSync(join(tmpdir(), "glowyx-sync-"));
  try {
    writeFiles(files, folder);
    const { vcs: _, ...rules } = JSON.parse(readFileSync(join(repo, "biome.json"), "utf8"));
    writeFileSync(join(folder, "biome.json"), JSON.stringify(rules));
    const biome = join(repo, "node_modules/@biomejs/biome/bin/biome");
    const paths = files.map(([path]) => path);
    const run = spawnSync(process.execPath, [biome, "check", "--write", ...paths], {
      cwd: folder,
      encoding: "utf8",
    });
    if (run.status !== 0) throw new Error(`Biome won't have these files:\n${run.stderr}`);
    return paths.map((path) => [path, readFileSync(join(folder, path), "utf8")]);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

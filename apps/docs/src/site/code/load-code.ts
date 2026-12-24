import { withBasePath } from "../base-path";
import type { CodeFile } from "./code-file";
import { type PackedRuns, type Runs, unpack } from "./runs";

const kept = new Map<CodeFile, Promise<Runs>>();

async function load(file: CodeFile): Promise<Runs> {
  const answer = await fetch(withBasePath(file));
  if (!answer.ok) throw new Error(`${file} answers ${answer.status}`);
  return unpack((await answer.json()) as PackedRuns);
}

/** The coloured text of a file. It is fetched once in a visit, and again only after it failed. */
export function loadCode(file: CodeFile): Promise<Runs> {
  let runs = kept.get(file);
  if (!runs) {
    runs = load(file);
    kept.set(file, runs);
    runs.catch(() => kept.delete(file));
  }
  return runs;
}

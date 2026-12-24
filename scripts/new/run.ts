/**
 * `npm run new -- <kind> <id> [--title "Date Picker"] [--category dates]` writes the files of a new
 * piece, as a skeleton that passes every check but the to-dos it names. docs/adding-a-piece.md says
 * what comes next.
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { loadLibrary } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { writeFiles } from "../sync/files.ts";
import { Problems } from "../sync/problems.ts";
import { newPiece, toDos } from "./create.ts";

async function run(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { title: { type: "string" }, category: { type: "string" } },
  });
  const [kind, id, ...more] = positionals;
  if (!kind || !id || more.length > 0) {
    console.log('npm run new -- <kind> <id> [--title "Date Picker"] [--category dates]');
    return 1;
  }
  const files = newPiece(await loadLibrary(), kind, id, values);
  writeFiles(files);
  for (const [path] of files) console.log(`wrote ${path}`);
  const sync = spawnSync(process.execPath, [join(repo, "scripts/sync/run.ts")], {
    stdio: "inherit",
  });
  for (const line of toDos(files)) console.log(`to do: ${line}`);
  return sync.status ?? 1;
}

try {
  process.exitCode = await run();
} catch (error) {
  // parseArgs says in words what it doesn't know.
  const known =
    error instanceof Problems || (error as { code?: string }).code?.startsWith("ERR_PARSE_ARGS");
  if (!known) throw error;
  console.log((error as Error).message);
  process.exitCode = 1;
}

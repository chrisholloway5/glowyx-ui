/**
 * `npm run release:version` runs this once Changesets has set the version. It records what the version
 * holds: in ROADMAP.md its section moves to the versions that are out, with its numbers as plain text, and
 * released.json gets its pieces, for the next version to count from. Sync then counts the rest anew.
 */
import { loadLibrary } from "../items/library.ts";
import { writeFiles } from "../sync/files.ts";
import { Problems } from "../sync/problems.ts";
import { recordRelease } from "../sync/roadmap.ts";

try {
  const library = await loadLibrary();
  const { version } = JSON.parse(library.read("packages/ui/package.json")) as { version: string };
  const files = recordRelease(library, version);
  writeFiles(files);
  for (const [path] of files) console.log(`wrote ${path}`);
  if (files.length === 0) console.log(`nothing to record: ${version} is the last version already`);
} catch (error) {
  if (!(error instanceof Problems)) throw error;
  console.log(error.message);
  process.exitCode = 1;
}

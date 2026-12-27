/**
 * `npm run release:version` runs this once Changesets has set the version. It records what the version
 * holds: in ROADMAP.md its section moves to the versions that are out, with its numbers as plain text, and
 * released.json gets its pieces, for the next version to count from. days.json gets the day, for the
 * changelog on the site. Sync then counts the rest anew.
 */
import { loadLibrary } from "../items/library.ts";
import { writeFiles } from "../sync/files.ts";
import { Problems } from "../sync/problems.ts";
import { recordRelease } from "../sync/roadmap.ts";
import { DAYS, withDay } from "./days.ts";

try {
  const library = await loadLibrary();
  const { version } = JSON.parse(library.read("packages/ui/package.json")) as { version: string };
  const days = library.read(DAYS);
  // The day comes first. The site's pages are counted along with the rest, and they include one for every
  // version in the changelog, which can't be made without its day.
  writeFiles([[DAYS, withDay(days, version, new Date())]]);
  let files: [string, string][];
  try {
    files = recordRelease(library, version);
  } catch (error) {
    // Nothing was recorded, so the version gets its day the next time.
    writeFiles([[DAYS, days]]);
    throw error;
  }
  writeFiles(files);
  if (files.length === 0) console.log(`nothing to record: ${version} is the last version already`);
  else for (const path of [DAYS, ...files.map(([path]) => path)]) console.log(`wrote ${path}`);
} catch (error) {
  if (!(error instanceof Problems)) throw error;
  console.log(error.message);
  process.exitCode = 1;
}

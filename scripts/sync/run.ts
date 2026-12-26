/**
 * `npm run sync` writes every list of the library from the pieces' own files. With `-- --check` it
 * writes nothing and fails when one is out of date. `-- --list` names the files it writes, for
 * `git add $(npm run -s sync -- --list)`. docs/adding-a-piece.md says who runs it and when.
 */
import { parseArgs } from "node:util";
import { writeFiles } from "./files.ts";
import { lists, written } from "./lists.ts";
import { Problems } from "./problems.ts";

const { values } = parseArgs({
  options: {
    check: { type: "boolean", default: false },
    list: { type: "boolean", default: false },
  },
});

async function run(): Promise<number> {
  if (values.list) {
    console.log(written().join("\n"));
    return 0;
  }
  const { pieces, looks, outOfDate } = await lists();
  if (values.check) {
    if (outOfDate.size === 0) {
      console.log(`sync ok (${pieces} pieces)`);
      return 0;
    }
    for (const path of outOfDate.keys()) console.log(`out of date: ${path}`);
    console.log("Run npm run sync.");
    return 1;
  }
  console.log(`sync: ${pieces} pieces, ${looks.toLocaleString("en-US")} components and variants`);
  writeFiles(outOfDate);
  for (const path of outOfDate.keys()) console.log(`wrote ${path}`);
  if (outOfDate.size === 0) console.log("nothing to write");
  return 0;
}

try {
  process.exitCode = await run();
} catch (error) {
  if (!(error instanceof Problems)) throw error;
  console.log(error.message);
  process.exitCode = 1;
}

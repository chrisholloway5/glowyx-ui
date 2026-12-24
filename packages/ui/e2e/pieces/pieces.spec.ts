/**
 * What holds for every piece, checked on every example, every block and every table of variants. A new
 * piece needs no line here. An entry's `exceptions` are the only way out of a check.
 */
import { test } from "@playwright/test";
import type { CheckName } from "../../../../apps/docs/src/content/item.ts";
import { hasWireframe } from "./build.ts";
import { checks } from "./checks.ts";
import { exceptionFor, loadPieces } from "./list.ts";

const wireframe = hasWireframe();

for (const { item, pages } of await loadPieces()) {
  for (const shown of pages) {
    for (const [name, check] of Object.entries(checks)) {
      const why = exceptionFor(item, shown.show, name as CheckName);
      test(`${shown.id} ${shown.show}: ${name}`, async ({ page }) => {
        test.skip(why !== undefined, why);
        test.skip(name === "wireframe" && !wireframe, "tokens.css has no .wireframe yet");
        // Two pictures of each kind of thing that takes the focus: a large table has a hundred kinds.
        if (name === "focus") test.slow();
        const problems = await check(page, shown);
        if (problems.length > 0) throw new Error(problems.join("\n"));
      });
    }
  }
}

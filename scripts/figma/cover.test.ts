import { expect, it } from "vitest";
import { isDrawn } from "../../apps/docs/src/content/kinds.ts";
import { loadItems } from "../items/load.ts";
import { COLUMNS } from "./cover.ts";
import { recipeFor } from "./recipes.ts";

it("the cover shows components that the kit has", async () => {
  const items = (await loadItems()).filter(isDrawn);
  const sets = new Set(items.flatMap((item) => recipeFor(item).takes.map(({ id }) => id)));
  const wanted = COLUMNS.flatMap(({ sets }) => sets);
  expect(wanted.filter((id) => !sets.has(id))).toEqual([]);
});

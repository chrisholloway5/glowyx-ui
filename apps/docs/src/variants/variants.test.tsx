import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { Item } from "../content/item.ts";
import { type Combination, combinationName, combinations } from "../content/variants.ts";

const entries = import.meta.glob<Item>("../content/items/*.ts", { import: "default", eager: true });
// Each is loaded by its own test, so that `-t "^button draws"` doesn't load the whole library.
const drawings = import.meta.glob<ComponentType<Combination>>(["./*.tsx", "!./*.test.tsx"], {
  import: "default",
});
const drawn = Object.values(entries).flatMap((item) =>
  "variants" in item && item.variants ? [{ id: item.id, variants: item.variants }] : [],
);

it("every piece with variants has a file that draws them, and no other piece has", () => {
  expect(drawn.length).toBeGreaterThan(0);
  const files = readdirSync(join(import.meta.dirname)).filter((name) => !name.includes(".test."));
  expect(files.sort()).toEqual(drawn.map(({ id }) => `${id}.tsx`).sort());
});

it.each(drawn)(
  "$id draws each of its combinations",
  // The first one loads the whole library, which takes a while on a busy machine.
  { timeout: 90_000 },
  async ({ id, variants }) => {
    const Drawing = await drawings[`./${id}.tsx`]?.();
    if (!Drawing) throw new Error(`src/variants/${id}.tsx has no default export`);
    const looks = new Map<string, string>();
    for (const combination of combinations(variants)) {
      // Ids that React makes up differ with each rendering, and nothing else may.
      const html = renderToStaticMarkup(<Drawing {...combination} />).replaceAll(/_R_\w*_/g, "");
      const name = combinationName(combination);
      expect(html, name).not.toBe("");
      // An axis that changes nothing isn't one.
      expect(looks.get(html), `${name} looks the same as`).toBeUndefined();
      looks.set(html, name);
    }
  },
);

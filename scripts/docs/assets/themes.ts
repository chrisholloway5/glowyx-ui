import { readFileSync } from "node:fs";
import { join } from "node:path";
import { themeSort } from "../../../apps/docs/src/content/kinds.ts";
import { readThemeCss } from "../../../apps/docs/src/content/theme-css.ts";
import { titled, wornFile } from "../../../apps/docs/src/theme/wear.ts";
import { repo, sourceOf } from "../../items/load.ts";
import type { AssetWriter } from "../pages/types.ts";

/**
 * themes/<id>.css: the colour themes as this site puts them on. themes/<id>.json: their values, for the
 * theme maker to start from. Our own theme is what the site has anyway. They are small, and every page
 * may ask for any of them, so all are written also when only some pieces are wanted.
 */
export const themeFiles: AssetWriter = async (all) =>
  new Map(
    all.flatMap((item): [string, string][] => {
      if (item.kind !== "theme" || item.id === "theme" || themeSort(item.id) !== "theme") return [];
      const file = sourceOf(item) ?? "";
      const css = readFileSync(join(repo, file), "utf8");
      return [
        [`themes/${item.id}.css`, titled(item.title, wornFile(css, item.id))],
        [`themes/${item.id}.json`, JSON.stringify(readThemeCss(css, file))],
      ];
    }),
  );

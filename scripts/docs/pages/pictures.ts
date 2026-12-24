import { existsSync, readdirSync } from "node:fs";
import type { Item } from "../../../apps/docs/src/content/item.ts";
import type { Width } from "../../../apps/docs/src/site/picture-src.ts";
import { modes, PICTURES, pictureFile, picturesOf } from "../pictures/shots.ts";
import { HEAD } from "./route.ts";
import type { PageWriter } from "./types.ts";

/** Which pictures lie in a folder in both modes, by piece: a template's widths, or `null` for the one of another. */
export function picturesIn(
  all: readonly Item[],
  folder = PICTURES,
): Readonly<Record<string, readonly (Width | null)[]>> {
  const files = new Set(existsSync(folder) ? readdirSync(folder) : []);
  return Object.fromEntries(
    all.flatMap((item) => {
      const there = picturesOf(item)
        .filter((shot) => modes.every((mode) => files.has(pictureFile(shot, mode))))
        .map(({ width }) => width ?? null);
      return there.length > 0 ? [[item.id, there] as const] : [];
    }),
  );
}

/** generated/pictures.ts, for site/picture.tsx. The pictures are taken before (scripts/docs/pictures.ts). */
export const pictureList: PageWriter = (all) =>
  new Map([
    [
      "generated/pictures.ts",
      `${HEAD}import type { Width } from "../site/picture-src";

export const pictures: Readonly<Record<string, readonly (Width | null)[]>> = ${JSON.stringify(picturesIn(all))};
`,
    ],
  ]);

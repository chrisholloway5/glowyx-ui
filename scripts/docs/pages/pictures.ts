import { HEAD } from "./route.ts";
import type { PageWriter } from "./types.ts";

/** generated/pictures.ts: which pictures lie in public/pictures, for site/picture.tsx. */
export const pictureList: PageWriter = () =>
  new Map([
    [
      "generated/pictures.ts",
      `${HEAD}import type { Width } from "../site/picture-src";

export const pictures: Readonly<Record<string, readonly (Width | null)[]>> = {};
`,
    ],
  ]);

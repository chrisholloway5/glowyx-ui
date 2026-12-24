import { isDrawn } from "../../../apps/docs/src/content/kinds.ts";
import { withExamples } from "./route.ts";
import type { PageWriter } from "./types.ts";

/** The pages of components, charts, effects and animated icons. */
export const drawnPages: PageWriter = (all) =>
  new Map(
    all
      .filter(isDrawn)
      .flatMap((item) => withExamples(item, { name: "DrawnPage", file: "drawn-page" })),
  );

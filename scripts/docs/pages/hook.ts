import { withExamples } from "./route.ts";
import type { PageWriter } from "./types.ts";

/** The pages of hooks. */
export const hookPages: PageWriter = (all) =>
  new Map(
    all
      .flatMap((item) => (item.kind === "hook" ? [item] : []))
      .flatMap((item) => withExamples(item, { name: "HookPage", file: "hook-page" })),
  );

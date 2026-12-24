import { hasPage } from "../../../apps/docs/src/content/kinds.ts";
import { overviewOf } from "./route.ts";
import type { PageWriter } from "./types.ts";

/** The lists of all components and of all hooks, and a page for each category of drawn pieces. */
export const overviewPages: PageWriter = (all) => {
  const items = all.filter(hasPage);
  return new Map([...overviewOf("components", items), ...overviewOf("hooks", items)]);
};

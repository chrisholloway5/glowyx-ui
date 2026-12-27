import type { PlanActions } from "./settings-plans";

/*
 * The section has something to fall back on while nobody passes it a function. Here the page always does, so nothing
 * of this is ever called.
 */
export const pretend: PlanActions = {
  quote: () => Promise.reject(new Error("Nothing is connected here.")),
  change: async () => ({ ok: false }),
};

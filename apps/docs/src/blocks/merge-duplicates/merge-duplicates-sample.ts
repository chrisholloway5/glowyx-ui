import type { MergeActions } from "./merge-duplicates-data";

const later = () => new Promise<undefined>((resolve) => setTimeout(resolve, 400, undefined));

/** Stands in for your server while the section has no `actions`. Delete this file once yours is there. */
export const sampleActions: MergeActions = { merge: later, notSame: later, undo: later };

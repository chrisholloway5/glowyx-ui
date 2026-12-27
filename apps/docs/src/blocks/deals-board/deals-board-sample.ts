import type { DealActions } from "./deals-board-data";

const later = () => new Promise<undefined>((resolve) => setTimeout(resolve, 400, undefined));

/** Stands in for your server while the section has no `actions`. Delete this file once yours is there. */
export const sampleActions: DealActions = { move: later, close: later };

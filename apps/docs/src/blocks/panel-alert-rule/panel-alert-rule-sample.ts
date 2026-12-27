import type { RuleActions } from "./panel-alert-rule-data";

const later = () => new Promise<undefined>((resolve) => setTimeout(resolve, 400, undefined));

/** Stands in for your server while the section has no `actions`. Delete this file once yours is there. */
export const sampleActions: RuleActions = { save: later, remove: later };

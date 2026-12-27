import type { ApprovalActions } from "./approval-queue-data";

/** Stands in for your server while the section has no `actions`. Delete this file once yours is there. */
export const sampleActions: ApprovalActions = {
  decide: () => new Promise((resolve) => setTimeout(resolve, 400, undefined)),
};

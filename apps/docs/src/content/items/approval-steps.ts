import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "approval-steps",
  title: "Approval steps",
  description: "The steps of an approval, their words, where each one is and its days.",
  exports: [
    "ApprovalChainLabels",
    "ApprovalPerson",
    "ApprovalPersonState",
    "ApprovalStep",
    "ApprovalStepStatus",
    "approvalChainLabels",
  ],
} as const satisfies Item;

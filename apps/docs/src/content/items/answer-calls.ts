import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "answer-calls",
  title: "Answer Calls",
  description: "The worker's side of useWorker: takes a call, does the sum, sends the answer.",
  exports: ["answerCalls"],
} as const satisfies Item;

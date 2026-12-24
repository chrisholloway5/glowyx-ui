import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "commit-graph-lanes",
  title: "Commit Graph Lanes",
  description:
    "Which lane each change of a history stands in, and which lines run through its row.",
  exports: ["commitLanes", "CommitLane", "CommitLanesOptions", "CommitLink", "CommitNode"],
} as const satisfies Item;

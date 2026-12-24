import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "match-score",
  title: "Match Score",
  description:
    "Ranks commands and pages against what somebody typed, and says which letters matched.",
  exports: [
    "matchScore",
    "rankItems",
    "MatchText",
    "Match",
    "MatchRange",
    "MatchTextProps",
    "RankOptions",
  ],
} as const satisfies Item;

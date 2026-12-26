import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "activity-groups",
  title: "Activity Groups",
  description: "Sorts what people did by day, and merges what one of them did again and again.",
  exports: [
    "ActivityActor",
    "ActivityTarget",
    "ActivityFieldChange",
    "ActivityEntry",
    "GroupActivitiesOptions",
    "ActivityRun",
    "ActivityDay",
    "groupActivities",
  ],
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "gantt-scale",
  title: "Gantt Scale",
  description: "The arithmetic of a plan: days to places, links, spans and what moves with what.",
  exports: [
    "GanttChange",
    "GanttDaysOff",
    "GanttLink",
    "GanttPlan",
    "GanttScale",
    "GanttScaleOptions",
    "GanttShiftOptions",
    "GanttSpan",
    "GanttTaskData",
    "GanttTick",
    "ganttScale",
    "planSpans",
    "shiftDependents",
  ],
  size: {
    limit: 4_000,
    why: "Three things in one file, so that a copy has them together: the scale, the sums of a plan with its circles, and what moves with what. An app that takes one of them leaves out the others.",
  },
} as const satisfies Item;
